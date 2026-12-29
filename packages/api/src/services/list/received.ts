import { db } from "@repo/db";
import type { Tx } from "@repo/db";
import { listEntries, lists } from "@repo/db/schema";
import type { ObjektVersion } from "@repo/lib/reprint";
import { and, eq, inArray, isNull, type SQL, sql } from "drizzle-orm";
import type * as z from "zod";

import { receivedRows, stillWantedRows } from "../../lib/want-count";
import type { dropReceivedInputSchema } from "../../schemas/list";
import type { TradeView } from "../../schemas/offer";
import { versionsOfCopies } from "../objekt/reprint";
import { lockTradeRow } from "../offer/trade-row";

export type WantedOn = NonNullable<TradeView["legs"][number]["wantedOn"]>[number];

/** `tokenId` is the copy that arrived, which a trade that asked for another one still goes by. */
type Leg = { userId: string; slug: string; verifiedAt: number; tokenId: string };

const arrived = sql`coalesce(g.verified_objekt_id, g.objekt_id)`;

/** Whole microseconds, as Postgres keeps a time, so two times compare here as they do there. */
const micros = (column: SQL) => sql`(extract(epoch FROM ${column}) * 1000000)::float8`;

async function deliveredBy(tx: Tx, legs: SQL): Promise<Leg[]> {
  const { rows } = await tx.execute<{
    user_id: string;
    slug: string;
    verified_at: number;
    token_id: string;
  }>(sql`
    SELECT g.to_user_id AS user_id, g.collection_slug AS slug,
      ${micros(sql`g.verified_at`)} AS verified_at, ${arrived} AS token_id
    FROM trade_leg g
    WHERE ${legs} AND g.verified_at IS NOT NULL
  `);
  return rows.map((row) => ({
    userId: row.user_id,
    slug: row.slug,
    verifiedAt: row.verified_at,
    tokenId: row.token_id,
  }));
}

async function lowerCounts(tx: Tx, legs: Leg[], lockedListIds: number[]) {
  if (legs.length === 0 || lockedListIds.length === 0) return 0;
  const { rows } = await tx.execute<{
    id: number;
    user_id: string;
    list_id: number;
    slug: string;
    created_at: number;
    version: ObjektVersion | null;
  }>(sql`
    SELECT e.id, l.user_id, e.list_id, e.collection_slug AS slug, e.version,
      ${micros(sql`e.created_at`)} AS created_at
    FROM list_entries e
    JOIN lists l ON l.id = e.list_id
    WHERE e.list_id = ANY(${sql.param(lockedListIds)}::int[])
      AND e.collection_slug = ANY(${sql.param(legs.map((leg) => leg.slug))}::text[])
      AND e.rule_id IS NULL
  `);
  const exact = new Set(rows.flatMap((row) => (row.version ? [row.slug] : [])));
  // the indexer is read under the list lock only when a want there asks for one version
  const tokenIds = legs.flatMap((leg) => (exact.has(leg.slug) ? leg.tokenId : []));
  const versions = tokenIds.length > 0 ? await versionsOfCopies(tokenIds) : undefined;
  const ids = receivedRows(
    legs.map((leg) => ({ ...leg, version: versions?.get(leg.tokenId) })),
    rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      listId: row.list_id,
      slug: row.slug,
      createdAt: row.created_at,
      version: row.version,
    })),
  );
  if (ids.length > 0) {
    await tx.delete(listEntries).where(sql`${listEntries.id} = ANY(${sql.param(ids)}::int[])`);
  }
  return ids.length;
}

/**
 * Lowers what the receiver's want lists ask for by what these legs, verified just now, delivered:
 * one copy a leg, on the lists that ask for it (`remove_on_receive`), hand-added entries only: a
 * rule's are the rule's. Only the legs this settle verified, so a list switched on later, or an
 * entry added back, is never reached by an older leg. It leaves `updated_at` alone, since a trade
 * is not the owner's edit.
 *
 * The lists are locked first and read in a statement of its own: two trades that deliver one
 * collection at once would otherwise both take the same row, and the count would fall by one.
 */
export async function removeReceived(tx: Tx, legIds: number[]) {
  if (legIds.length === 0) return;
  const verified = sql`g.id = ANY(${sql.param(legIds)}::int[])`;
  const { rows: locked } = await tx.execute<{ id: number }>(sql`
    SELECT l.id
    FROM lists l
    WHERE l.list_type = 'want'
      AND l.remove_on_receive
      AND l.user_id IN (SELECT g.to_user_id FROM trade_leg g WHERE ${verified})
      AND EXISTS (
        SELECT 1
        FROM trade_leg g
        JOIN list_entries e ON e.collection_slug = g.collection_slug
        WHERE ${verified}
          AND g.verified_at IS NOT NULL
          AND g.to_user_id = l.user_id
          AND e.list_id = l.id
          AND e.rule_id IS NULL
      )
    ORDER BY l.id
    FOR NO KEY UPDATE OF l
  `);
  if (locked.length === 0) return;
  await lowerCounts(
    tx,
    await deliveredBy(tx, verified),
    locked.map((row) => row.id),
  );
}

/**
 * For the verified legs of a trade the user received: their want lists that still hold the
 * collection as a hand-added entry from before the leg verified, one the copy received fits, and
 * do not remove what a trade delivers. What the trade page offers to take off, by collection.
 * `count` is every hand-added row of that version, those added since the leg too, because Remove
 * deletes them all.
 */
export async function stillWantedOn(userId: string, tradeId: number) {
  const { rows } = await db.execute<{
    list_id: number;
    collection_slug: string;
    slug: string;
    name: string;
    entry_id: number;
    version: ObjektVersion | null;
    token_id: string;
    before: boolean;
  }>(sql`
    SELECT l.id AS list_id, g.collection_slug, l.slug, l.name, e.id AS entry_id, e.version,
      ${arrived} AS token_id, e.created_at < g.verified_at AS before
    FROM trade_leg g
    JOIN lists l ON l.user_id = g.to_user_id
    JOIN list_entries e ON e.list_id = l.id AND e.collection_slug = g.collection_slug
    WHERE g.trade_id = ${tradeId}
      AND g.to_user_id = ${userId}
      AND g.verified_at IS NOT NULL
      AND l.list_type = 'want'
      AND NOT l.remove_on_receive
      AND e.rule_id IS NULL
    ORDER BY l.id, e.version NULLS FIRST
  `);
  const exact = new Set(rows.flatMap((row) => (row.version ? [row.collection_slug] : [])));
  const versions =
    exact.size > 0
      ? await versionsOfCopies(
          rows.flatMap((row) => (exact.has(row.collection_slug) ? row.token_id : [])),
        )
      : undefined;
  const lines = stillWantedRows(
    rows.map((row) => ({
      listId: row.list_id,
      collectionSlug: row.collection_slug,
      entryId: row.entry_id,
      version: row.version,
      copy: versions?.get(row.token_id),
      before: row.before,
      slug: row.slug,
      name: row.name,
    })),
  );
  const found = new Map<string, WantedOn[]>();
  for (const { collectionSlug, slug, name, count, version } of lines) {
    const on = found.get(collectionSlug) ?? [];
    on.push({ slug, name, count, ...(version && { version }) });
    found.set(collectionSlug, on);
  }
  return found;
}

/**
 * Takes these collections' hand-added entries of `version`, Any without one, off one of the
 * owner's want lists. With `always` it turns the list's switch on in the same transaction, so the
 * two never disagree, and with a trade too it lowers each count by what that trade delivered
 * instead.
 *
 * Turning the switch on is what makes that last case safe to repeat: a second request finds it on
 * and lowers nothing. The trade row is locked first, as every verification does, so a leg verified
 * at this moment is either read here or finds the switch on.
 */
export async function dropReceived(
  userId: string,
  listId: number,
  {
    collectionSlugs,
    always,
    tradeId,
    version,
  }: Omit<z.infer<typeof dropReceivedInputSchema>, "slug">,
) {
  const held = and(
    eq(listEntries.listId, listId),
    inArray(listEntries.collectionSlug, collectionSlugs),
    isNull(listEntries.ruleId),
  );
  const wanted = version ? eq(listEntries.version, version) : isNull(listEntries.version);
  return db.transaction(async (tx) => {
    if (always && tradeId !== undefined) {
      await lockTradeRow(tx, tradeId);
      const turnedOn = await tx
        .update(lists)
        .set({ removeOnReceive: true })
        .where(and(eq(lists.id, listId), eq(lists.removeOnReceive, false)))
        .returning({ id: lists.id });
      const removed =
        turnedOn.length === 0
          ? 0
          : await lowerCounts(
              tx,
              await deliveredBy(
                tx,
                sql`g.trade_id = ${tradeId} AND g.to_user_id = ${userId}
                  AND g.collection_slug = ANY(${sql.param(collectionSlugs)}::text[])`,
              ),
              [listId],
            );
      const left = await tx
        .selectDistinct({ slug: listEntries.collectionSlug })
        .from(listEntries)
        .where(held);
      return { removed, left: left.flatMap(({ slug }) => slug ?? []) };
    }
    if (always) await tx.update(lists).set({ removeOnReceive: true }).where(eq(lists.id, listId));
    const rows = await tx
      .delete(listEntries)
      .where(and(held, wanted))
      .returning({ id: listEntries.id });
    return { removed: rows.length, left: [] };
  });
}
