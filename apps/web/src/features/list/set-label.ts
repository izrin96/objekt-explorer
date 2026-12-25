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

type Rated = Pick<ListObjekt, "ratio">;

/** The number a set of these entries wants, its own or its objekts' ratios added up. */
export function memberWants(
  members: readonly Rated[],
  set: Pick<SetTerms, "size" | "asks">,
  swaps: SetListTerms["swaps"],
): number | null {
  if (!swaps) return null;
  const ownRatioSum = ownRatioSumOf(
    members.map(({ ratio }) => ({ ratio: ratio ?? swaps.listRatio })),
  );
  return wantsOf({ ...set, ownRatioSum });
}

/** The label a set of exactly these entries has, or would have, with these terms. */
export const memberSetLabel = (
  members: readonly Rated[],
  set: SetTerms,
  { currency, swaps }: SetListTerms,
): string => setLabel({ ...set, asks: memberWants(members, set, swaps) }, currency);

/** The label of the set that holds exactly these entries of a list. */
export const entrySetLabel = (
  members: readonly Pick<ListObjekt, "set" | "ratio">[],
  terms: SetListTerms,
): string => memberSetLabel(members, members[0]!.set!, terms);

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
