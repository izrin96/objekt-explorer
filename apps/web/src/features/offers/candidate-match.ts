import type { CandidateItem } from "@repo/api/schemas/offer";
import type { GridObjekt } from "@repo/lib/types/objekt";

import { searchMatcher } from "@/features/filters/filter-utils";
import { mapObjektWithTag } from "@/features/objekt/objekt-utils";

import type { Collections } from "./pick";

export function candidateMatcher(search: string, collections: Collections) {
  const matches = searchMatcher(search);
  if (!matches) return null;
  const tagged = new Map<string, GridObjekt>();
  return (item: Pick<CandidateItem, "collectionSlug" | "serial">) => {
    const collection = collections[item.collectionSlug];
    if (!collection) return false;
    let objekt = tagged.get(item.collectionSlug);
    if (!objekt) {
      objekt = mapObjektWithTag(collection);
      tagged.set(item.collectionSlug, objekt);
    }
    return matches(item.serial === null ? objekt : { ...objekt, serial: item.serial });
  };
}
