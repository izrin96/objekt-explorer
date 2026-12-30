import { toIndexedArtist, validArtists } from "@repo/cosmo/types/common";
import { REPRINT_2026 } from "@repo/lib/reprint";

import type { CollectionFilters } from "../schemas/common/filters";

const reprintArtists: readonly string[] = REPRINT_2026.artists;

/** The collection filters that pick what `canBeReprint` takes. */
export const REPRINT_FACETS: CollectionFilters = {
  artist: validArtists.filter((artist) => reprintArtists.includes(toIndexedArtist(artist))),
  season: [...REPRINT_2026.seasons],
  on_offline: ["online"],
  member: [],
  class: [],
  collection: [],
};

/** A have or sale list on Trade and a collection it holds a reprint of. */
export type ReprintSide = [listId: number, slug: string];

/**
 * What an RS feed read asks of stage 1: the collections it can show, and the lists that hold a
 * reprint of one. `facetSlugs` is null with no collection filter.
 */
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
