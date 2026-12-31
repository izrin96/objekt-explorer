import { db } from "@repo/db";
import type { ObjektVersion } from "@repo/lib/reprint";
import { sql } from "drizzle-orm";

import { type ExactWants, exactWantsOf } from "../../lib/exact-wants";

/** The matching joins stay on slug, so this says which of their wants ask for one version. */
export async function fetchExactWants(
  listIds: readonly number[],
  slugs: readonly string[],
): Promise<ExactWants> {
  if (listIds.length === 0 || slugs.length === 0) return exactWantsOf([]);
  // joined, not `= ANY`, which is slow to find nothing among thousands; as bytes, or Postgres sorts
  // both sides by language; no DISTINCT, since `exactWantsOf` drops repeats
  const { rows } = await db.execute<{ list_id: number; slug: string; version: ObjektVersion }>(sql`
    SELECT e.list_id, e.collection_slug AS slug, e.version
    FROM list_entries e
    JOIN unnest(${sql.param([...slugs])}::text[]) AS asked(slug)
      ON asked.slug COLLATE "C" = e.collection_slug COLLATE "C"
    WHERE e.list_id = ANY(${sql.param([...listIds])}::int[]) AND e.version IS NOT NULL
  `);
  return exactWantsOf(
    rows.map(({ list_id, slug, version }) => ({ listId: list_id, slug, version })),
  );
}
