import { db } from "@repo/db";
import type { ObjektVersion } from "@repo/lib/reprint";
import { sql } from "drizzle-orm";

import { type ExactWants, exactWantsOf } from "../../lib/exact-wants";
import { unique } from "../../lib/unique";

/** The matching joins stay on slug, so this says which of their wants ask for one version. */
export async function fetchExactWants(
  listIds: readonly number[],
  slugs: readonly string[],
): Promise<ExactWants> {
  if (listIds.length === 0 || slugs.length === 0) return exactWantsOf([]);
  // joined, not `= ANY`, which took 0.4 s to find nothing among thirteen thousand; as bytes, or
  // Postgres sorts both sides by language; no DISTINCT, since `exactWantsOf` drops repeats
  const { rows } = await db.execute<{ list_id: number; slug: string; version: ObjektVersion }>(sql`
    SELECT e.list_id, e.collection_slug AS slug, e.version
    FROM list_entries e
    JOIN unnest(${sql.param(unique([...slugs]))}::text[]) AS asked(slug)
      ON asked.slug COLLATE "C" = e.collection_slug COLLATE "C"
    WHERE e.list_id = ANY(${sql.param([...listIds])}::int[]) AND e.version IS NOT NULL
  `);
  return exactWantsOf(
    rows.map(({ list_id, slug, version }) => ({ listId: list_id, slug, version })),
  );
}
