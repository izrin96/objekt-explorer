import { db } from "@repo/db";
import { listEntries, lists } from "@repo/db/schema";
import { REPRINT_2026 } from "@repo/lib/reprint";
import { and, eq, gte, isNotNull, sql } from "drizzle-orm";

import { REPRINT_FACETS, type ReprintSide } from "../../../lib/trade-reprint";
import { reprintsAmong } from "../../objekt/reprint";
import { getCache } from "../../redis";
import { askableOnTrade } from "../lists";
import { resolveFilterSlugs } from "./filter-slugs";

const SIDES_TTL_SECONDS = 60;

/** The collections that can be a reprint. */
export async function reprintableSlugs(): Promise<string[]> {
  return (await resolveFilterSlugs(REPRINT_FACETS)) ?? [];
}

/** Which lists on Trade hold a marked copy: stage 1's cut for RS, as the marks are in the indexer. */
export function reprintSides(): Promise<ReprintSide[]> {
  return getCache("trade:reprint-sides:1", SIDES_TTL_SECONDS, async () => {
    const slugs = await reprintableSlugs();
    const rows = await db
      .select({
        listId: listEntries.listId,
        slug: listEntries.collectionSlug,
        objektId: listEntries.objektId,
      })
      .from(listEntries)
      .innerJoin(lists, eq(lists.id, listEntries.listId))
      .where(
        and(
          askableOnTrade,
          isNotNull(listEntries.objektId),
          sql`${listEntries.collectionSlug} = ANY(${sql.param(slugs)}::text[])`,
          // an entry is no older than the copy it names, and neither column is ever changed
          gte(listEntries.createdAt, REPRINT_2026.opensAt),
        ),
      );
    const reprints = await reprintsAmong(rows.map((row) => row.objektId!));
    const held = new Map(
      rows.flatMap((row) =>
        reprints.has(row.objektId!)
          ? [[`${row.listId}:${row.slug}`, [row.listId, row.slug!] as ReprintSide]]
          : [],
      ),
    );
    return [...held.values()];
  });
}
