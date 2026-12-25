import { FEED_SETS, type NearVerb, SET_TILE_SLUGS } from "@repo/api/schemas/trade";
import type { ListObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { wholeSetsOnly } from "@/features/list/set-entries";
import { entrySetLabel, type SetListTerms, setLabel } from "@/features/list/set-label";
import { inNameOrder, setName, setNameOf } from "@/features/list/set-name";
import { buyLabel, type SalePrice } from "@/features/offers/buy-label";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { PostSideData } from "./post-types";

export type FeedSet = NonNullable<PostSideData["sets"]>[number];

export type SetTileView = {
  id: number;
  name: string;
  label: string;
  price?: number;
  objekts: readonly { slug: string; objekt: ValidObjekt | undefined }[];
  /** how many of the first `objekts` match, or are near when the set holds only those */
  matched: number;
  rest: number;
  ringed?: boolean;
  near?: NearVerb;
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
    name: setName(set.name, collections[set.name.first]),
    label: setLabel({ size: set.size, price: set.price ?? null, asks: set.asks ?? null }, currency),
    price: set.price,
    objekts: set.slugs.map((slug) => ({ slug, objekt: collections[slug] })),
    matched: set.matched,
    rest: set.size - set.slugs.length,
    ringed: set.ringed,
    near: set.near ? near : undefined,
  }));
}

export function entrySetViews(
  entries: readonly ListObjekt[],
  terms: SetListTerms,
): { sets: SetTileView[]; more: number } {
  const members = wholeSetsOnly(entries).filter((entry) => entry.set);
  const bySet = [...Map.groupBy(members, (entry) => entry.set!.id)].toSorted(([a], [b]) => b - a);
  return {
    sets: bySet.slice(0, FEED_SETS).map(([id, group]) => {
      const shown = inNameOrder(group, ({ slug }) => slug).slice(0, SET_TILE_SLUGS);
      return {
        id,
        name: setNameOf(group),
        label: entrySetLabel(group, terms),
        objekts: shown.map((entry) => ({ slug: entry.slug, objekt: entry })),
        matched: 0,
        rest: group.length - shown.length,
      };
    }),
    more: Math.max(0, bySet.length - FEED_SETS),
  };
}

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

export function hasMoreMatches(i: {
  hasNextPage: boolean;
  ringedItems: number;
  ringedSets: number;
  matched: number;
}) {
  return i.hasNextPage && i.ringedItems + i.ringedSets < i.matched;
}
