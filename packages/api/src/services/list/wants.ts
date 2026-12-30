import type { db, Tx } from "@repo/db";
import type { ObjektVersion } from "@repo/lib/reprint";
import { sql } from "drizzle-orm";

/** The collections a list wants by hand (no rule, so no version of one) or through an Any rule. */
const decidedSql = (listId: number) => sql`
  SELECT e.collection_slug AS slug
  FROM list_entries e
  LEFT JOIN list_rule r ON r.id = e.rule_id
  WHERE e.list_id = ${listId} AND r.version IS NULL AND e.collection_slug IS NOT NULL
`;

/** What the list's rules with a version leave out. A writer reads it after `lockList`. */
export async function decidedSlugs(from: typeof db | Tx, listId: number): Promise<Set<string>> {
  const { rows } = await from.execute<{ slug: string }>(decidedSql(listId));
  return new Set(rows.map((row) => row.slug));
}

/**
 * Takes from the list's rules with a version what it wants by hand or through an Any rule. Every
 * write that adds such an entry to a want list calls it, under `lockList`. Materialized, or the
 * planner looks each of the rule's collections up on every list: 1 s for a rule of 9,876.
 */
export async function dropCovered(tx: Tx, listId: number) {
  await tx.execute(sql`
    WITH decided AS MATERIALIZED (${decidedSql(listId)})
    DELETE FROM list_entries c
    USING list_rule v, decided d
    WHERE v.list_id = ${listId}
      AND v.version IS NOT NULL
      AND c.rule_id = v.id
      AND c.collection_slug = d.slug
  `);
}

export async function writeVersions(
  tx: Tx,
  updates: readonly { id: number; version: ObjektVersion | null }[],
) {
  if (updates.length === 0) return;
  await tx.execute(sql`
    UPDATE list_entries e SET version = v.version
    FROM unnest(
      ${sql.param(updates.map((row) => row.id))}::int[],
      ${sql.param(updates.map((row) => row.version))}::text[]
    ) AS v(id, version)
    WHERE e.id = v.id
  `);
}
