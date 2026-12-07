import { type CollectionAsk, type SalePrices, TOPUP_MAX } from "@repo/api/schemas/offer";
import { normalizeCurrency } from "@repo/lib/currency";

import { stackPriceText } from "@/features/list/list-price";
import { currencyDigits, formatCurrency } from "@/features/settings/currency-format";

import type { TopupState, TopupValue } from "./builder/draft";
import type { OfferPick } from "./pick";
import { countOf } from "./quantity";

export type ListPrices = SalePrices[string];

export type AskingTotal = {
  amount: number;
  /** copies added */
  counted: number;
  /** copies the list prices, QYOP and No price included */
  count: number;
  /** as the seller typed it */
  currency: string;
};

/**
 * What a pick or picker item asks on the list under Offer on: a copy by serial its own ask, an any
 * pick the fold of the copies it can take; null when that list does not list it.
 */
export function askOf(
  prices: ListPrices | undefined,
  pick: { collectionSlug: string; objektId: string | null },
): CollectionAsk | null {
  if (!prices) return null;
  if (pick.objektId === null) return prices.any[pick.collectionSlug] ?? null;
  const ask = prices.objekts[pick.objektId];
  if (ask === undefined) return null;
  if (ask === null) return { unpriced: true };
  if (ask === "qyop") return { qyop: true };
  return { price: { min: ask, max: ask } };
}

/** An ask's caption in the list's currency, as a post's "+N" sheet writes it; "No price" is muted. */
export const askCaption = (ask: CollectionAsk, currency: string) =>
  stackPriceText(ask, (amount) => formatCurrency(amount, currency));

/** The ask a You get card shows: a pick that can't be sent shows none, as the total leaves it out. */
export function shownAsk(
  prices: ListPrices | undefined,
  pick: OfferPick,
  sendable: (pick: OfferPick) => boolean,
): CollectionAsk | null {
  return sendable(pick) ? askOf(prices, pick) : null;
}

/**
 * An amount in whole cents, rounded first to the currency's own decimals, so a no-decimals total
 * fills the top-up with the figure `formatCurrency` shows.
 */
function centsShown(amount: number, digits: number) {
  if (digits >= 2) return Math.round(amount * 100);
  return Math.round(amount * 10 ** digits) * 10 ** (2 - digits);
}

/** A picker tile's ask: its items' asks folded, null when none is listed. */
export function groupAsk(asks: readonly (CollectionAsk | null)[]): CollectionAsk | null {
  let folded: CollectionAsk | null = null;
  for (const ask of asks) {
    if (!ask) continue;
    folded ??= {};
    if (ask.qyop) folded.qyop = true;
    if (ask.unpriced) folded.unpriced = true;
    if (ask.price) {
      folded.price = folded.price
        ? {
            min: Math.min(folded.price.min, ask.price.min),
            max: Math.max(folded.price.max, ask.price.max),
          }
        : { ...ask.price };
    }
  }
  return folded;
}

/** The one amount an ask names, or null for QYOP, No price or copies at different prices. */
function oneAmount(ask: CollectionAsk): number | null {
  if (ask.qyop || ask.unpriced || !ask.price || ask.price.min !== ask.price.max) return null;
  return ask.price.min;
}

/**
 * The sum of the sendable picks that ask one amount, each counted once per copy, each price taken
 * as shown in the list's currency; the counts are in copies. Null when nothing is added.
 */
export function askingTotal(
  picks: readonly OfferPick[],
  prices: ListPrices | undefined,
  sendable: (pick: OfferPick) => boolean,
): AskingTotal | null {
  if (!prices) return null;
  const digits = currencyDigits(prices.currency);
  let cents = 0;
  let counted = 0;
  let count = 0;
  for (const pick of picks) {
    const ask = shownAsk(prices, pick, sendable);
    if (!ask) continue;
    const copies = countOf(pick);
    count += copies;
    const amount = oneAmount(ask);
    if (amount === null) continue;
    counted += copies;
    // `real` holds 4.99 as 4.98999977, so add whole cents
    cents += centsShown(amount, digits) * copies;
  }
  if (counted === 0) return null;
  return { amount: cents / 100, counted, count, currency: prices.currency };
}

/** The top-up code for the list's currency, an alias mapped, or null when the top-up has no such option. */
export function totalTopupCode(currency: string, codes: readonly string[]): string | null {
  const code = normalizeCurrency(currency);
  return codes.includes(code) ? code : null;
}

/** Whether "Offer {total}" would change the top-up: a code it offers, within its limit, not already held. */
export function canOfferTotal(total: AskingTotal, topup: TopupValue, codes: readonly string[]) {
  const code = totalTopupCode(total.currency, codes);
  if (code === null || total.amount > TOPUP_MAX) return false;
  return !(
    topup.on &&
    topup.amount === total.amount &&
    topup.currency === code &&
    topup.payer === "from"
  );
}

/** The top-up "Offer {total}" sets: open, the total in `code`, paid by the sender. */
export function topupFromTotal(t: TopupState, total: AskingTotal, code: string): TopupState {
  return {
    ...t,
    on: true,
    amount: total.amount,
    chosenCurrency: code,
    payer: "from",
    touched: true,
    near: null,
  };
}
