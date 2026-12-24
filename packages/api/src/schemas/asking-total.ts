import { currencyDigits } from "@repo/lib/currency";

import type { CollectionAsk, SalePrices } from "./offer";

export type ListPrices = SalePrices[string];

export type AskPart = { copies: number; totalCents: number | null };

export type AskingTotal = { amount: number; counted: number; count: number; currency: string };

export function centsShown(amount: number, currency: string): number {
  const digits = currencyDigits(currency);
  if (digits >= 2) return Math.round(amount * 100);
  return Math.round(amount * 10 ** digits) * 10 ** (2 - digits);
}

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

export function singlePrice({ price, qyop, unpriced }: CollectionAsk): number | null {
  return !qyop && !unpriced && price && price.min === price.max ? price.min : null;
}

export function askPart(ask: CollectionAsk, copies: number, currency: string): AskPart {
  const price = singlePrice(ask);
  return { copies, totalCents: price === null ? null : centsShown(price, currency) * copies };
}

/** A set is one price for all its copies; with none, its objekts' own prices are not read. */
export function setPart(
  { size, price }: { size: number; price: number | null },
  currency: string,
): AskPart {
  return { copies: size, totalCents: price === null ? null : centsShown(price, currency) };
}

export function sumAsks(parts: readonly AskPart[], currency: string): AskingTotal {
  let cents = 0;
  let counted = 0;
  let count = 0;
  for (const part of parts) {
    count += part.copies;
    if (part.totalCents === null) continue;
    counted += part.copies;
    cents += part.totalCents;
  }
  return { amount: cents / 100, counted, count, currency };
}
