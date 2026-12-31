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

/** Not `reprintableSlugs()`: importing it stops the worker on start, through Redis and env.ts. */
export async function fetchReprintableSlugs(): Promise<string[]> {
  const rows = await indexer
    .select({ slug: collections.slug })
    .from(collections)
    .where(and(...getCollectionFilters(REPRINT_FACETS)));
  // none would record every listing as Original
  if (rows.length === 0) throw new Error("The indexer names no collection that can be a reprint");
  return rows.map((row) => row.slug);
}

type Executor = Pick<typeof db, "select">;

/** The copies of `slugs` listed since the sale opened: every older listing is an original. */
export async function recentlyListed(executor: Executor, slugs: string[]): Promise<string[]> {
  const rows = await executor
    .select({ objektId: listEntries.objektId })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(
      and(
        eq(lists.listType, "sale"),
        eq(lists.discoverable, true),
        isNotNull(listEntries.objektId),
        sql`${listEntries.collectionSlug} = ANY(${sql.param(slugs)}::text[])`,
        // an entry is no older than the copy it names, and neither `created_at` nor `objekt_id` is ever changed
        gte(listEntries.createdAt, REPRINT_2026.opensAt),
      ),
    );
  return rows.map((row) => row.objektId!);
}

/** A recent listing of `slugs` whose token is not returned was not read: unknown, never Original. */
export async function listingVersions(executor: Executor, slugs: string[], undecidedSince: number) {
  const tokenIds = await recentlyListed(executor, slugs);
  return listingMarks(tokenIds, await versionsOfCopies(tokenIds, undecidedSince));
}
