import { indexer } from "@repo/db/indexer";
import { sql } from "drizzle-orm";

import { untradeableKey } from "../../lib/trade-feed";
import { unique } from "../../lib/unique";

export type OwnedRef = { userId: string; objektId: string | null; slug: string };
type FailureRow = { u: number; key: string; token: boolean };

/**
 * The have and sale entries their owner can no longer trade, by the rule For you uses: a
 * token held by none of the owner's addresses or not transferable, or a collection with no
 * transferable copy at those addresses. Keys come from `untradeableKey`.
 */
export async function fetchUntradeable(
  refs: OwnedRef[],
  addressesOf: ReadonlyMap<string, ReadonlySet<string>>,
): Promise<Set<string>> {
  const failed = new Set<string>();
  if (refs.length === 0) return failed;

  const userIds = unique(refs.map((ref) => ref.userId));
  const indexOf = new Map(userIds.map((id, i) => [id, i]));
  const addressPairs = userIds.flatMap((id, i) =>
    Array.from(addressesOf.get(id) ?? [], (address) => [i, address] as const),
  );
  const pairsOf = (pick: (ref: OwnedRef) => string | null) => [
    ...new Map(
      refs.flatMap((ref) => {
        const value = pick(ref);
        const u = indexOf.get(ref.userId)!;
        return value === null ? [] : [[`${u}:${value}`, [u, value] as const]];
      }),
    ).values(),
  ];
  const tokens = pairsOf((ref) => ref.objektId).toSorted(([, a], [, b]) =>
    a < b ? -1 : a > b ? 1 : 0,
  );
  const slugs = pairsOf((ref) => (ref.objektId ? null : ref.slug));

  const result = await indexer.execute<FailureRow>(sql`
    WITH a AS (
      SELECT * FROM unnest(
        ${sql.param(addressPairs.map(([u]) => u))}::int[],
        ${sql.param(addressPairs.map(([, address]) => address))}::text[]
      ) AS a(u, address)
    ),
    t AS (
      SELECT * FROM unnest(
        ${sql.param(tokens.map(([u]) => u))}::int[],
        ${sql.param(tokens.map(([, id]) => id))}::varchar[]
      ) AS t(u, id)
    ),
    c AS (
      SELECT * FROM unnest(
        ${sql.param(slugs.map(([u]) => u))}::int[],
        ${sql.param(slugs.map(([, slug]) => slug))}::text[]
      ) AS c(u, slug)
    )
    SELECT t.u, t.id AS key, true AS token
    FROM t LEFT JOIN objekt o ON o.id = t.id
    WHERE o.id IS NULL
      OR NOT o.transferable
      OR NOT EXISTS (SELECT 1 FROM a WHERE a.u = t.u AND a.address = o.owner)
    UNION ALL
    SELECT c.u, c.slug, false
    FROM c
    WHERE NOT EXISTS (
      SELECT 1 FROM a
      JOIN collection col ON col.slug = c.slug
      JOIN objekt o ON o.collection_id = col.id AND o.owner = a.address
      WHERE a.u = c.u AND o.transferable
    )
  `);

  for (const row of result.rows) {
    const userId = userIds[row.u]!;
    failed.add(
      untradeableKey(
        userId,
        row.token ? { objektId: row.key, slug: "" } : { objektId: null, slug: row.key },
      ),
    );
  }
  return failed;
}
