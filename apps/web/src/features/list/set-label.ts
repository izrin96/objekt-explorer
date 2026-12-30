import { ownRatioSumOf, wantsOf } from "@repo/api/schemas/offer-ask";
import type { FollowedRatio } from "@repo/api/schemas/trade-ratio";
import type { ListObjekt } from "@repo/lib/types/objekt";

import { formatCurrency } from "@/features/settings/currency-format";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { RatioSide } from "./ratio-text";
import type { SetDeal } from "./set-terms";

export type SetTerms = {
  size: number;
  price: number | null;
  asks: number | null;
  missing?: number;
};

export type SetListTerms =
  | { kind: "sale"; currency: string | null }
  | { kind: "swap"; listRatio: number | null };

export const setListTerms = ({
  side,
  currency,
  follows,
}: {
  side: RatioSide | null;
  currency: string | null;
  follows: FollowedRatio;
}): SetListTerms =>
  side === "have"
    ? { kind: "swap", listRatio: typeof follows === "number" ? follows : null }
    : { kind: "sale", currency };

export const currencyOf = (terms: SetListTerms): string | null =>
  terms.kind === "sale" ? terms.currency : null;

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

export function memberWants(
  members: readonly Rated[],
  set: Pick<SetTerms, "size" | "asks">,
  terms: SetListTerms,
): number | null {
  if (terms.kind === "sale") return null;
  const ownRatioSum = ownRatioSumOf(
    members.map(({ ratio }) => ({ ratio: ratio ?? terms.listRatio })),
  );
  return wantsOf({ ...set, ownRatioSum });
}

export const setDeal = (members: readonly Rated[], size: number, terms: SetListTerms): SetDeal => ({
  size,
  blank: memberWants(members, { size, asks: null }, terms),
});

export const memberSetLabel = (
  members: readonly Rated[],
  set: SetTerms,
  terms: SetListTerms,
): string => setLabel({ ...set, asks: memberWants(members, set, terms) }, currencyOf(terms));

export const entrySetLabel = (
  members: readonly Pick<ListObjekt, "set" | "ratio">[],
  terms: SetListTerms,
): string => memberSetLabel(members, members[0]!.set!, terms);

export function missingSetsText(count: number): string {
  return count === 1
    ? m.list_set_missing_one()
    : m.list_set_missing_some({ count: formatCount(count) });
}
