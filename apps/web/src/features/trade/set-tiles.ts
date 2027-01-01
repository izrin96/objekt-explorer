import { FEED_SETS, type NearVerb, SET_TILE_SLUGS } from "@repo/api/schemas/trade";
import type { ListObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { splitSets, wholeSetsOnly } from "@/features/list/set-entries";
import { type SetListTerms, setLabel } from "@/features/list/set-label";
import { setName } from "@/features/list/set-name";
import { entrySetView, type SetTileView } from "@/features/list/set-tile-view";
import { asReprint } from "@/features/objekt/reprint";
import { buyLabel, type SalePrice } from "@/features/offers/buy-label";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { PostSideData } from "./post-types";

export type FeedSet = NonNullable<PostSideData["sets"]>[number];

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
    objekts: setCopies(set, collections),
    matched: set.matched,
    rest: set.size - set.slugs.length,
    ringed: set.ringed,
    near: set.near ? near : undefined,
  }));
}

function setCopies(
  { slugs, reprints = [] }: FeedSet,
  collections: Readonly<Record<string, ValidObjekt | undefined>>,
) {
  const left = [...reprints];
  return slugs.map((slug) => {
    const at = left.indexOf(slug);
    if (at !== -1) left.splice(at, 1);
    return { slug, objekt: asReprint(collections[slug], at !== -1) };
  });
}

export function entrySetViews(
  entries: readonly ListObjekt[],
  terms: SetListTerms,
): { sets: SetTileView[]; more: number } {
  const { sets } = splitSets(wholeSetsOnly(entries), () => true);
  return {
    sets: sets.slice(0, FEED_SETS).map(({ members }) => {
      const view = entrySetView(members, terms, { max: SET_TILE_SLUGS });
      // as on the feed, a have side's set tile shows no note
      return terms.kind === "sale" ? view : { ...view, notes: [] };
    }),
    more: Math.max(0, sets.length - FEED_SETS),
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
