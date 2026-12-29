import type { CandidateItem, PartnerSet, SalePrices } from "@repo/api/schemas/offer";
import { wantsOf } from "@repo/api/schemas/offer-ask";
import { setNameParts } from "@repo/api/schemas/set-name";
import { reprintField } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { filterObjekts } from "@/features/filters/filter-utils";
import { pickerFacetCount, toFilterSearch } from "@/features/filters/picker-filters";
import { setLabel } from "@/features/list/set-label";
import { inNameOrder, setName } from "@/features/list/set-name";
import { mapObjektWithTag } from "@/features/objekt/objekt-utils";

import { candidateMatcher } from "./candidate-match";
import type { Collections, OfferPick } from "./pick";
import { countOf } from "./quantity";
import type { PickerFilters } from "./queries";
import { setBroken } from "./set-picks";

export function partnerSetLabel(set: PartnerSet, prices: SalePrices[string] | undefined) {
  const { size } = set;
  const price = prices ? set.price : null;
  return setLabel({ size, price, asks: wantsOf(set) }, prices?.currency ?? null);
}

export function partnerSetName(
  { items }: { items: readonly Pick<CandidateItem, "collectionSlug">[] },
  collections: Collections,
) {
  const parts = setNameParts(items.map((item) => item.collectionSlug));
  return setName(parts, collections[parts.first]);
}

export const copiesOf = (picks: readonly OfferPick[]) =>
  picks.flatMap((pick) => Array.from({ length: countOf(pick) }, () => pick));

export function pickedSetView(
  set: PartnerSet,
  picks: readonly OfferPick[],
  collections: Collections,
  labelOf: (set: PartnerSet) => string,
) {
  const picked = copiesOf(picks);
  if (!setBroken(picks, set.id, set)) {
    return {
      name: partnerSetName(set, collections),
      label: labelOf(set),
      items: picked.length === set.items.length ? set.items : picked,
    };
  }
  return {
    name: partnerSetName({ items: picked }, collections),
    label: setLabel({ size: picked.length, price: null, asks: null }, null),
    items: picked,
  };
}

export const itemsInNameOrder = <T extends Pick<CandidateItem, "collectionSlug" | "wanted">>(
  items: readonly T[],
  wantedFirst = false,
) =>
  inNameOrder(
    items,
    ({ collectionSlug }) => collectionSlug,
    new Set(items.flatMap((item) => (wantedFirst && item.wanted ? [item.collectionSlug] : []))),
  );

export function setObjekts(
  items: readonly Pick<CandidateItem, "collectionSlug" | "objektId" | "serial" | "reprint">[],
  collections: Collections,
): ValidObjekt[] {
  return items.flatMap((item, index) => {
    const collection = collections[item.collectionSlug];
    if (!collection) return [];
    const id = item.objektId ?? `${collection.id}:${index}`;
    return [
      {
        ...collection,
        id,
        ...(item.serial !== null && { serial: item.serial }),
        ...reprintField(item.reprint),
      },
    ];
  });
}

export function visibleSets(
  sets: readonly PartnerSet[],
  filters: PickerFilters & { search: string },
  collections: Collections,
): PartnerSet[] {
  const matches = candidateMatcher(filters.search, collections);
  const inFacets = pickerFacetCount(filters) > 0 ? facetSlugs(sets, filters, collections) : null;
  return sets.filter((set) =>
    set.items.some(
      (item) =>
        (!filters.matchOnly || item.wanted) &&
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
