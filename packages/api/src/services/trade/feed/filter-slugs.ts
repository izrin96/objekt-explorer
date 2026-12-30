import { validArtists } from "@repo/cosmo/types/common";
import { indexer } from "@repo/db/indexer";
import { collections } from "@repo/db/indexer/schema";
import { and } from "drizzle-orm";

import type { CollectionFilters } from "../../../schemas/common/filters";
import { getCollectionFilters } from "../../activity/feed";
import { getCache } from "../../redis";

const FILTER_SLUGS_TTL_SECONDS = 300;

export async function resolveFilterSlugs(filters: CollectionFilters): Promise<string[] | null> {
  const coversEveryArtist = validArtists.every((artist) => filters.artist.includes(artist));
  const facets: CollectionFilters = {
    artist: coversEveryArtist ? [] : filters.artist,
    member: filters.member,
    season: filters.season,
    class: filters.class,
    on_offline: filters.on_offline,
    collection: filters.collection,
  };
  const predicates = getCollectionFilters(facets);
  if (predicates.length === 0) return null;
  const sorted = Object.values(facets).map((values) =>
    values.toSorted((a, b) => a.localeCompare(b)),
  );
  const key = new Bun.CryptoHasher("sha1").update(JSON.stringify(sorted)).digest("hex");
  return getCache(`trade:filter-slugs:1:${key}`, FILTER_SLUGS_TTL_SECONDS, async () => {
    const rows = await indexer
      .select({ slug: collections.slug })
      .from(collections)
      .where(and(...predicates));
    return rows.map((row) => row.slug);
  });
}
