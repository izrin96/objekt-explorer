import { toIndexedArtist, validArtists } from "@repo/cosmo/types/common";
import { hasReprints, REPRINT_2026 } from "@repo/lib/reprint";

import type { CollectionFilters } from "../schemas/common/filters";
import { unique } from "./unique";

export const REPRINT_FACETS: CollectionFilters = {
  artist: validArtists.filter((artist) => hasReprints(toIndexedArtist(artist))),
  season: [...REPRINT_2026.seasons],
  on_offline: ["online"],
  member: [],
  class: [],
  collection: [],
};

export type ReprintSide = [listId: number, slug: string];

export function reprintChoice(
  facetSlugs: readonly string[] | null,
  slug: string | null,
  reprintable: readonly string[],
  sides: readonly ReprintSide[],
) {
  const can = new Set(reprintable);
  const slugs = (facetSlugs ?? reprintable).filter(
    (found) => can.has(found) && (slug === null || found === slug),
  );
  const shown = new Set(slugs);
  return { slugs, reprints: sides.filter(([, held]) => shown.has(held)) };
}

export function listsHolding(reprints: readonly ReprintSide[], slugs: readonly string[]) {
  const asked = new Set(slugs);
  return unique(reprints.flatMap(([listId, slug]) => (asked.has(slug) ? [listId] : [])));
}
