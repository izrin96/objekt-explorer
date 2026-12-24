import {
  type AskingTotal,
  type AskPart,
  askOf,
  askPart,
  type ListPrices,
  setPart,
  sumAsks,
} from "@repo/api/schemas/asking-total";
import type { CollectionAsk } from "@repo/api/schemas/offer";
import type { AskSets } from "@repo/api/schemas/offer-ask";
import { normalizeCurrency } from "@repo/lib/currency";

import { stackPriceText } from "@/features/list/list-price";
import { formatCurrency } from "@/features/settings/currency-format";

import type { OfferPick } from "./pick";
import { countOf } from "./quantity";
import { sendablePicks } from "./set-picks";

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
  sets: AskSets,
): AskPart[] {
  const counted = new Set<number>();
  return sendablePicks(picks, sendable).flatMap((pick) => {
    const set = pick.setId === undefined ? undefined : sets[pick.setId];
    if (pick.setId !== undefined && set) {
      if (counted.has(pick.setId)) return [];
      counted.add(pick.setId);
      return [setPart(set, prices.currency)];
    }
    const ask = askOf(prices, pick);
    return ask ? [askPart(ask, countOf(pick), prices.currency)] : [];
  });
}

export function askingTotal(
  picks: readonly OfferPick[],
  prices: ListPrices | undefined,
  sendable: (pick: OfferPick) => boolean,
  sets: AskSets = {},
): AskingTotal | null {
  if (!prices) return null;
  const total = sumAsks(askParts(picks, prices, sendable, sets), prices.currency);
  return total.counted === 0 ? null : total;
}

export function totalTopupCode(currency: string, codes: readonly string[]): string | null {
  const code = normalizeCurrency(currency);
  return codes.includes(code) ? code : null;
}
