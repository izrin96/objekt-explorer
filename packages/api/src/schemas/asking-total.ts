import { currencyDigits } from "@repo/lib/currency";

import type { CollectionAsk } from "./offer";

export type AskPart = { copies: number; totalCents: number | null };

export type AskingTotal = { amount: number; counted: number; count: number; currency: string };

export function centsShown(amount: number, currency: string): number {
  const digits = currencyDigits(currency);
  if (digits >= 2) return Math.round(amount * 100);
  return Math.round(amount * 10 ** digits) * 10 ** (2 - digits);
}

export function singlePrice({ price, qyop, unpriced }: CollectionAsk): number | null {
  return !qyop && !unpriced && price && price.min === price.max ? price.min : null;
}

export function askPart(ask: CollectionAsk, copies: number, currency: string): AskPart {
  const price = singlePrice(ask);
  return { copies, totalCents: price === null ? null : centsShown(price, currency) * copies };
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
