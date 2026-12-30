import { toIndexedArtist, validArtists } from "@repo/cosmo/types/common";
import { hasReprints, REPRINT_2026 } from "@repo/lib/reprint";

import type { CollectionFilters } from "../schemas/common/filters";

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
  const lists = new Set(sides.flatMap(([listId, held]) => (shown.has(held) ? [listId] : [])));
  return { slugs, reprintLists: [...lists] };
}
