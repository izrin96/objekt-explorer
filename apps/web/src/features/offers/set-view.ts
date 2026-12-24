import type { CandidateItem, PartnerSet, SalePrices } from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { filterObjekts } from "@/features/filters/filter-utils";
import { pickerFacetCount, toFilterSearch } from "@/features/filters/picker-filters";
import { setLabel } from "@/features/list/set-label";
import { mapObjektWithTag } from "@/features/objekt/objekt-utils";

import { candidateMatcher } from "./candidate-match";
import type { Collections } from "./pick";
import type { PickerFilters } from "./queries";

/** A price needs its list's currency, which the whole read brings: until then the label has none. */
export function partnerSetLabel(set: PartnerSet, prices: SalePrices[string] | undefined) {
  return setLabel(prices ? set : { ...set, price: null }, prices?.currency ?? null);
}

/** What `SetFace` draws. Two copies of one collection share its id, so each gets its own. */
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

/** The sets with an objekt that passes the picker's filters, as the server narrows loose ones. */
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
