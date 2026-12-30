import { SET_SIZE_MAX } from "@repo/api/schemas/list";

import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export type OwnTerms = { price: number | null; asks: number | null };

export const validAsks = (asks: number | null): boolean =>
  asks === null || (Number.isInteger(asks) && asks >= 1 && asks <= SET_SIZE_MAX);

export const keepTerms = (set: OwnTerms & { size: number }, left: number): OwnTerms => ({
  price: set.price,
  asks: set.asks === set.size ? left : set.asks,
});

/** `blank` is what the set wants with no number of its own; null is as many as it holds. */
export type SetDeal = { size: number; blank: number | null };

export const dealText = ({ size, blank }: SetDeal, asks: number | null) =>
  `${size}:${asks ?? blank ?? size}`;

export function asksHint(deals: readonly SetDeal[], asks: number | null): string {
  if (asks !== null || deals.length === 0) return m.list_set_asks_hint();
  if (deals.length !== 1) {
    return deals.every(({ blank }) => blank === null)
      ? m.list_set_asks_even_each()
      : m.list_set_asks_blank_each();
  }
  const { size, blank } = deals[0]!;
  return blank === null
    ? m.list_set_asks_even({ size: formatCount(size) })
    : m.list_set_asks_blank({ count: formatCount(blank) });
}
