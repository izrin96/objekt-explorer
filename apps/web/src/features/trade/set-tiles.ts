import type { NearVerb } from "@repo/api/schemas/trade";
import type { ListObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { groupRatio } from "@/features/list/ratio-text";
import { wholeSetsOnly } from "@/features/list/set-entries";
import { setLabel } from "@/features/list/set-label";
import { buyLabel, type SalePrice } from "@/features/offers/buy-label";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { PostSideData } from "./post-types";

export type FeedSet = NonNullable<PostSideData["sets"]>[number];

/** As many as a feed post carries: the sets on a strip, and the objekts each one names. */
const SHOWN_SETS = 4;
const SHOWN_OBJEKTS = 24;

export type SetTileView = {
  id: number;
  label: string;
  objekts: readonly { slug: string; objekt: ValidObjekt | undefined }[];
  /** objekts past those in `objekts` */
  rest: number;
  ringed?: boolean;
  near?: NearVerb;
  ratio?: number;
};

export function feedSetViews(
  sets: readonly FeedSet[],
  {
    collections,
    currency,
    near,
  }: {
    collections: Readonly<Record<string, ValidObjekt | undefined>>;
    currency: string | null;
    near: NearVerb | undefined;
  },
): SetTileView[] {
  return sets.map((set) => ({
    id: set.id,
    label: setLabel({ size: set.size, price: set.price ?? null, asks: set.asks ?? null }, currency),
    objekts: set.slugs.map((slug) => ({ slug, objekt: collections[slug] })),
    rest: set.size - set.slugs.length,
    ringed: set.ringed,
    near: set.near ? near : undefined,
    ratio: set.ratio,
  }));
}

/**
 * The sets of a list's own entries as its post shows them: the newest few that are whole, and how
 * many come after.
 */
export function entrySetViews(
  entries: readonly ListObjekt[],
  currency: string | null,
  /** on a side that swaps, the list's own ratio */
  swaps: { listRatio: number | null } | null = null,
): { sets: SetTileView[]; more: number } {
  const members = wholeSetsOnly(entries).flatMap((entry) =>
    entry.set ? [{ entry, set: entry.set }] : [],
  );
  const bySet = [...Map.groupBy(members, ({ set }) => set.id).values()].toSorted(
    (a, b) => b[0]!.set.id - a[0]!.set.id,
  );
  return {
    sets: bySet.slice(0, SHOWN_SETS).map((group) => {
      const { set } = group[0]!;
      const shown = group
        .toSorted((a, b) => b.entry.entryId - a.entry.entryId)
        .slice(0, SHOWN_OBJEKTS);
      return {
        id: set.id,
        label: setLabel(set, currency),
        objekts: shown.map(({ entry }) => ({ slug: entry.slug, objekt: entry })),
        rest: group.length - shown.length,
        // a number wanted replaces the objekts' ratios, as on a post
        ratio:
          swaps && set.asks === null
            ? groupRatio(
                group.map(({ entry }) => entry),
                swaps.listRatio,
              )?.ratio
            : undefined,
      };
    }),
    more: Math.max(0, bySet.length - SHOWN_SETS),
  };
}

/** The button of a set on another person's post. */
export function setOfferLabel(
  role: "have" | "sale",
  { price }: { price?: number },
  currency: string | null,
): string {
  if (role === "have") return m.trade_set_offer();
  const sale: SalePrice = price !== undefined && currency ? { amount: price, currency } : null;
  return buyLabel(sale);
}

export const moreSetsText = (count: number): string =>
  count === 1 ? m.trade_sets_more_one() : m.trade_sets_more({ count: formatCount(count) });

/** A strip's loose copies: those its rules keep and those in a set show as tiles of their own. */
export function looseCopies({
  copyCount,
  setCopies = 0,
  rules,
}: {
  copyCount: number;
  setCopies?: number;
  rules: readonly { count: number }[];
}) {
  return copyCount - setCopies - rules.reduce((sum, tile) => sum + tile.count, 0);
}

/** `matched` counts ringed sets too, which no later page brings. */
export function hasMoreMatches(i: {
  hasNextPage: boolean;
  ringedItems: number;
  ringedSets: number;
  matched: number;
}) {
  return i.hasNextPage && i.ringedItems + i.ringedSets < i.matched;
}
