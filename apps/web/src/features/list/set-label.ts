import { ownRatioSumOf, wantsOf } from "@repo/api/schemas/offer-ask";
import type { ListObjekt } from "@repo/lib/types/objekt";

import { formatCurrency } from "@/features/settings/currency-format";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export type SetTerms = {
  size: number;
  price: number | null;
  /** the number it wants, from `wantsOf` */
  asks: number | null;
  missing?: number;
};

export type SetListTerms = {
  currency: string | null;
  /** null on a sale list */
  swaps: { listRatio: number | null } | null;
};

export function setLabel(
  { size, price, asks, missing = 0 }: SetTerms,
  currency: string | null,
): string {
  const count = formatCount(size);
  if (missing > 0) {
    return m.list_set_label_missing({ count, missing: formatCount(missing) });
  }
  if (price !== null) {
    return m.list_set_label_price({ count, price: formatCurrency(price, currency ?? "") });
  }
  if (asks !== null && asks !== size) {
    return m.list_set_label_asks({ count, asks: formatCount(asks) });
  }
  return m.list_set_label({ count });
}

/** The label of the set that holds exactly these entries of a list. */
export function entrySetLabel(
  members: readonly Pick<ListObjekt, "set" | "ratio">[],
  { currency, swaps }: SetListTerms,
): string {
  const set = members[0]!.set!;
  const ownRatioSum = ownRatioSumOf(
    members.map(({ ratio }) => ({ ratio: ratio ?? swaps?.listRatio })),
  );
  return setLabel({ ...set, asks: swaps && wantsOf({ ...set, ownRatioSum }) }, currency);
}

/** Each set's label by its id, from all of the list's entries. */
export function entrySetLabels(
  entries: readonly Pick<ListObjekt, "set" | "ratio">[],
  terms: SetListTerms,
): ReadonlyMap<number, string> {
  const inSets = entries.filter((entry) => entry.set);
  return new Map(
    Array.from(
      Map.groupBy(inSets, (entry) => entry.set!.id),
      ([id, members]) => [id, entrySetLabel(members, terms)],
    ),
  );
}

export function missingSetsText(count: number): string {
  return count === 1
    ? m.list_set_missing_one()
    : m.list_set_missing_some({ count: formatCount(count) });
}
