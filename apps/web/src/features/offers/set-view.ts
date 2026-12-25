import type { CandidateItem, PartnerSet, SalePrices } from "@repo/api/schemas/offer";
import { wantsOf } from "@repo/api/schemas/offer-ask";
import { setNameParts } from "@repo/api/schemas/set-name";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { filterObjekts } from "@/features/filters/filter-utils";
import { pickerFacetCount, toFilterSearch } from "@/features/filters/picker-filters";
import { setLabel } from "@/features/list/set-label";
import { inNameOrder, setName } from "@/features/list/set-name";
import { mapObjektWithTag } from "@/features/objekt/objekt-utils";

import { candidateMatcher } from "./candidate-match";
import type { Collections } from "./pick";
import type { PickerFilters } from "./queries";

export function partnerSetLabel(set: PartnerSet, prices: SalePrices[string] | undefined) {
  const { size } = set;
  const price = prices ? set.price : null;
  return setLabel({ size, price, asks: wantsOf(set) }, prices?.currency ?? null);
}

export function partnerSetName({ items }: Pick<PartnerSet, "items">, collections: Collections) {
  const parts = setNameParts(items.map((item) => item.collectionSlug));
  return setName(parts, collections[parts.first]);
}

export const itemsInNameOrder = <T extends { collectionSlug: string }>(items: readonly T[]) =>
  inNameOrder(items, ({ collectionSlug }) => collectionSlug);

export function tileItems<T extends { collectionSlug: string }>(
  items: readonly T[],
  wanted: ReadonlySet<string> | undefined,
): T[] {
  const sorted = itemsInNameOrder(items);
  if (!wanted) return sorted;
  const rank = (item: T) => (wanted.has(item.collectionSlug) ? 0 : 1);
  return sorted.toSorted((a, b) => rank(a) - rank(b));
}

export function setObjekts(
  items: readonly Pick<CandidateItem, "collectionSlug" | "objektId" | "serial">[],
  collections: Collections,
): ValidObjekt[] {
  return items.flatMap((item, index) => {
    const collection = collections[item.collectionSlug];
    if (!collection) return [];
    const id = item.objektId ?? `${collection.id}:${index}`;
    return [
      item.serial === null ? { ...collection, id } : { ...collection, id, serial: item.serial },
    ];
  });
}

export function visibleSets(
  sets: readonly PartnerSet[],
  filters: PickerFilters & { search: string },
  { collections, wanted }: { collections: Collections; wanted: ReadonlySet<string> },
): PartnerSet[] {
  const matches = candidateMatcher(filters.search, collections);
  const inFacets = pickerFacetCount(filters) > 0 ? facetSlugs(sets, filters, collections) : null;
  return sets.filter((set) =>
    set.items.some(
      (item) =>
        (!filters.matchOnly || wanted.has(item.collectionSlug)) &&
        (inFacets === null || inFacets.has(item.collectionSlug)) &&
        (matches === null || matches(item)),
    ),
  );
}

function facetSlugs(sets: readonly PartnerSet[], filters: PickerFilters, collections: Collections) {
  const slugs = new Set(sets.flatMap((set) => set.items.map((item) => item.collectionSlug)));
  const objekts = [...slugs].flatMap((slug) => {
    const collection = collections[slug];
    return collection ? [mapObjektWithTag(collection)] : [];
  });
  return new Set(
    filterObjekts(toFilterSearch({ ...filters, search: "" }), objekts).map((objekt) => objekt.slug),
  );
}
