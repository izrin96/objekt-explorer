import type { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections } from "@repo/db/indexer/schema";
import { listEntries, lists } from "@repo/db/schema";
import { REPRINT_2026 } from "@repo/lib/reprint";
import { and, eq, gte, isNotNull, sql } from "drizzle-orm";

import { listingMarks } from "../../lib/listing-versions";
import { REPRINT_FACETS } from "../../lib/trade-reprint";
import { getCollectionFilters } from "../activity/feed";
import { versionsOfCopies } from "../objekt/reprint";

/** `reprintableSlugs()` without its Redis cache, which the worker can't load. */
export async function fetchReprintableSlugs(): Promise<string[]> {
  const rows = await indexer
    .select({ slug: collections.slug })
    .from(collections)
    .where(and(...getCollectionFilters(REPRINT_FACETS)));
  return rows.map((row) => row.slug);
}

/**
 * Which listed copies of `slugs`, the collections that can be a reprint, are not Original. A listing
 * created from `since` on was not read here, so the statement joining these must not call it Original.
 */
export async function listingVersions(
  executor: Pick<typeof db, "select">,
  slugs: string[],
  slug?: string,
) {
  const since = new Date().toISOString();
  const rows = await executor
    .select({ objektId: listEntries.objektId })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(
      and(
        eq(lists.listType, "sale"),
        eq(lists.discoverable, true),
        isNotNull(listEntries.objektId),
        slug === undefined
          ? sql`${listEntries.collectionSlug} = ANY(${sql.param(slugs)}::text[])`
          : eq(listEntries.collectionSlug, slug),
        // an entry is no older than the copy it names, and neither column is ever changed
        gte(listEntries.createdAt, REPRINT_2026.opensAt),
      ),
    );
  const tokenIds = rows.map((row) => row.objektId!);
  return { since, ...listingMarks(tokenIds, await versionsOfCopies(tokenIds)) };
}
