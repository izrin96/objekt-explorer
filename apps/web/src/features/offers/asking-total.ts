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
  counted: number;
  count: number;
  currency: string;
};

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

export const askCaption = (ask: CollectionAsk, currency: string) =>
  stackPriceText(ask, (amount) => formatCurrency(amount, currency));

export function shownAsk(
  prices: ListPrices | undefined,
  pick: OfferPick,
  sendable: (pick: OfferPick) => boolean,
): CollectionAsk | null {
  return sendable(pick) ? askOf(prices, pick) : null;
}

function centsShown(amount: number, digits: number) {
  if (digits >= 2) return Math.round(amount * 100);
  return Math.round(amount * 10 ** digits) * 10 ** (2 - digits);
}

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

function oneAmount(ask: CollectionAsk): number | null {
  if (ask.qyop || ask.unpriced || !ask.price || ask.price.min !== ask.price.max) return null;
  return ask.price.min;
}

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
    cents += centsShown(amount, digits) * copies;
  }
  if (counted === 0) return null;
  return { amount: cents / 100, counted, count, currency: prices.currency };
}

export function totalTopupCode(currency: string, codes: readonly string[]): string | null {
  const code = normalizeCurrency(currency);
  return codes.includes(code) ? code : null;
}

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
