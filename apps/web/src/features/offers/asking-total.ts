import { type AskingTotal, type AskPart, askPart, sumAsks } from "@repo/api/schemas/asking-total";
import { type CollectionAsk, type SalePrices, TOPUP_MAX } from "@repo/api/schemas/offer";
import { normalizeCurrency } from "@repo/lib/currency";

import { stackPriceText } from "@/features/list/list-price";
import { formatCurrency } from "@/features/settings/currency-format";

import type { TopupState, TopupValue } from "./builder/draft";
import type { OfferPick } from "./pick";
import { countOf } from "./quantity";

export type ListPrices = SalePrices[string];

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

function askParts(
  picks: readonly OfferPick[],
  prices: ListPrices,
  sendable: (pick: OfferPick) => boolean,
): AskPart[] {
  return picks.flatMap((pick) => {
    const ask = shownAsk(prices, pick, sendable);
    return ask ? [askPart(ask, countOf(pick), prices.currency)] : [];
  });
}

export function askingTotal(
  picks: readonly OfferPick[],
  prices: ListPrices | undefined,
  sendable: (pick: OfferPick) => boolean,
): AskingTotal | null {
  if (!prices) return null;
  const total = sumAsks(askParts(picks, prices, sendable), prices.currency);
  return total.counted === 0 ? null : total;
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
