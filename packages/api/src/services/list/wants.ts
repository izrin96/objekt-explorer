import type { db, Tx } from "@repo/db";
import type { ObjektVersion } from "@repo/lib/reprint";
import { sql } from "drizzle-orm";

/** An entry by hand has no rule, so its `r.version` is null too. */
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
 * A write that adds a collection to an existing want list, by hand or by an Any rule, calls this
 * under `lockList`. Materialized, or the planner looks each of the rule's collections up on every
 * list: 1 s for a rule of 9,876.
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
  updates: readonly { id: number; version: ObjektVersion | null; note?: string | null }[],
) {
  if (updates.length === 0) return;
  await tx.execute(sql`
    UPDATE list_entries e
    SET version = v.version, note = CASE WHEN v.has_note THEN v.note ELSE e.note END
    FROM unnest(
      ${sql.param(updates.map((row) => row.id))}::int[],
      ${sql.param(updates.map((row) => row.version))}::text[],
      ${sql.param(updates.map((row) => row.note !== undefined))}::boolean[],
      ${sql.param(updates.map((row) => row.note ?? null))}::varchar[]
    ) AS v(id, version, has_note, note)
    WHERE e.id = v.id
  `);
}
