import { ORPCError } from "@orpc/server";
import { db, type Tx } from "@repo/db";
import { listBundle, listEntries, lists } from "@repo/db/schema";
import type { List } from "@repo/db/schema";
import { findPgError } from "@repo/lib/pg-error";
import { and, eq, inArray, sql } from "drizzle-orm";

import { type SetRow, type SetState, settleSets } from "../../lib/list-sets";
import { refuse } from "../../lib/refuse";
import { untradeableKey } from "../../lib/trade-feed";
import { addressesByUser } from "../../lib/trade-rank";
import { unique } from "../../lib/unique";
import { LIST_SETS_MAX } from "../../schemas/list";
import { fetchAddresses } from "../trade/matches/holdings";
import { fetchUntradeable, type OwnedRef } from "../trade/untradeable";
import { lockList } from "./lock";

type SetsOf = { setIds: number[] } | { listIds: number[] };

export async function fetchSetRows(of: SetsOf): Promise<SetRow[]> {
  const [column, ids] =
    "setIds" in of ? [listBundle.id, of.setIds] : [listBundle.listId, of.listIds];
  if (ids.length === 0) return [];
  return db
    .select({
      id: listBundle.id,
      listId: listBundle.listId,
      size: listBundle.size,
      price: listBundle.price,
      asks: listBundle.asks,
    })
    .from(listBundle)
    .where(inArray(column, unique(ids)))
    .orderBy(listBundle.id);
}

/** Whether each of `members` is held by one of its owner's linked addresses and transferable. */
async function readTradeable<M extends OwnedRef>(members: M[]) {
  const untradeable = await fetchUntradeable(
    members,
    addressesByUser(await fetchAddresses(unique(members.map((member) => member.userId)))),
  );
  return (member: M) => !untradeable.has(untradeableKey(member.userId, member));
}

/** Settled over all of each set's members, however few of them the caller has read. */
export async function fetchListSets(of: SetsOf): Promise<Map<number, SetState>> {
  const rows = await fetchSetRows(of);
  if (rows.length === 0) return new Map();

  const members = await db
    .select({
      setId: listEntries.bundleId,
      userId: lists.userId,
      objektId: listEntries.objektId,
      slug: listEntries.collectionSlug,
    })
    .from(listEntries)
    .innerJoin(lists, eq(lists.id, listEntries.listId))
    .where(
      inArray(
        listEntries.bundleId,
        rows.map((row) => row.id),
      ),
    );
  const entries = members.map((member) => ({ ...member, slug: member.slug ?? "" }));
  return settleSets(rows, entries, await readTradeable(entries));
}

const holdsEntry = sql`EXISTS (SELECT 1 FROM ${listEntries} WHERE ${listEntries.bundleId} = ${listBundle.id})`;

/** How many of the list's sets still hold an entry: what `writeSets` counts against the limit. */
export function countHeldSets(listId: number) {
  return db.$count(listBundle, and(eq(listBundle.listId, listId), holdsEntry));
}

/** A set whose objekts all left the list is a row no read shows. */
async function sweepEmptySets(tx: Tx, listId: number) {
  await tx.delete(listBundle).where(and(eq(listBundle.listId, listId), sql`NOT ${holdsEntry}`));
}

export type NewSet = { entryIds: number[]; price: number | null; asks: number | null };

/**
 * The one writer of new sets, and the one holder of the limit: writes the groups that fit, in
 * order, and returns how many. The caller holds the list's lock or has just made the list.
 * Refuses when an entry is gone, on another list or already in a set.
 */
export async function writeSets(tx: Tx, listId: number, groups: NewSet[]) {
  await sweepEmptySets(tx, listId);
  const held = await tx.$count(listBundle, eq(listBundle.listId, listId));
  const fit = groups.slice(0, Math.max(LIST_SETS_MAX - held, 0));
  if (fit.length === 0) return 0;

  const taken = await tx.execute<{ id: number }>(sql`
    SELECT nextval(pg_get_serial_sequence('list_bundle', 'id'))::int AS id
    FROM generate_series(1, ${fit.length}::int)
  `);
  const ids = taken.rows.map((row) => row.id).toSorted((a, b) => a - b);
  await tx.insert(listBundle).values(
    fit.map(({ entryIds, price, asks }, i) => ({
      id: ids[i]!,
      listId,
      size: entryIds.length,
      price,
      asks,
    })),
  );

  const members = fit.flatMap(({ entryIds }, i) =>
    entryIds.map((entryId) => ({ entryId, setId: ids[i]! })),
  );
  const updated = await tx.execute<{ entry_id: number }>(sql`
    UPDATE ${listEntries} SET bundle_id = v.set_id
    FROM unnest(
      ${sql.param(members.map((member) => member.entryId))}::int[],
      ${sql.param(members.map((member) => member.setId))}::int[]
    ) AS v(entry_id, set_id)
    WHERE ${listEntries.id} = v.entry_id
      AND ${listEntries.listId} = ${listId}
      AND ${listEntries.bundleId} IS NULL
    RETURNING v.entry_id
  `);
  if (updated.rows.length !== members.length) {
    refuse("BAD_REQUEST", "list_set_entries", "Every objekt must be on the list and in no set yet");
  }
  return fit.length;
}

function refuseChanged(): never {
  refuse("CONFLICT", "list_set_changed", "This set changed; reload the list and try again");
}

/**
 * The transaction every set writer runs in, under the list's lock. The drain takes no such lock and
 * updates the same rows in no shared order, so a deadlock with it reads as a change to try again.
 */
async function underListLock<T>(listId: number, run: (tx: Tx) => Promise<T>): Promise<T> {
  try {
    return await db.transaction(async (tx) => {
      if (!(await lockList(tx, listId))) throw new ORPCError("NOT_FOUND");
      return run(tx);
    });
  } catch (error) {
    if (findPgError(error, (e) => e.code === "40P01")) refuseChanged();
    throw error;
  }
}

const inList = (listId: number, setId: number) =>
  and(eq(listBundle.id, setId), eq(listBundle.listId, listId));

export function makeSets(listId: number, groups: NewSet[]) {
  return underListLock(listId, async (tx) => {
    if ((await writeSets(tx, listId, groups)) < groups.length) {
      refuse("BAD_REQUEST", "list_set_many", `A list holds at most ${LIST_SETS_MAX} sets`);
    }
  });
}

export function editSet(
  listId: number,
  setId: number,
  terms: { price: number | null; asks: number | null },
) {
  return underListLock(listId, async (tx) => {
    const edited = await tx
      .update(listBundle)
      .set(terms)
      .where(inList(listId, setId))
      .returning({ id: listBundle.id });
    if (edited.length === 0) refuseChanged();
  });
}

export function ungroupSets(listId: number, setIds: number[]) {
  const ids = unique(setIds);
  return underListLock(listId, async (tx) => {
    const found = await tx.$count(
      listBundle,
      and(eq(listBundle.listId, listId), inArray(listBundle.id, ids)),
    );
    if (found !== ids.length) refuseChanged();
    await tx
      .update(listEntries)
      .set({ bundleId: null })
      .where(and(eq(listEntries.listId, listId), inArray(listEntries.bundleId, ids)));
    // deletes the rows just emptied, along with any left empty before
    await sweepEmptySets(tx, listId);
  });
}

const readMembers = (from: typeof db | Tx, listId: number, setId: number) =>
  from
    .select({
      id: listEntries.id,
      objektId: listEntries.objektId,
      slug: listEntries.collectionSlug,
    })
    .from(listEntries)
    .where(and(eq(listEntries.listId, listId), eq(listEntries.bundleId, setId)))
    .orderBy(listEntries.id);

/**
 * Shrinks a set to the `expected` objekts that can still be traded, and makes the others loose.
 * The indexer is read before the transaction, which would otherwise hold the list's lock across it.
 */
export async function keepSet(list: Pick<List, "id" | "userId">, setId: number, expected: number) {
  const seen = await readMembers(db, list.id, setId);
  const members = seen.map((member) => ({
    ...member,
    userId: list.userId,
    slug: member.slug ?? "",
  }));
  const tradeable = await readTradeable(members);
  const gone = members.filter((member) => !tradeable(member)).map((member) => member.id);
  const left = members.length - gone.length;

  await underListLock(list.id, async (tx) => {
    const now = await readMembers(tx, list.id, setId);
    const same = now.length === seen.length && now.every((member, i) => member.id === seen[i]!.id);
    if (!same || left !== expected) refuseChanged();
    if (gone.length > 0) {
      await tx.update(listEntries).set({ bundleId: null }).where(inArray(listEntries.id, gone));
    }
    await tx.update(listBundle).set({ size: left }).where(inList(list.id, setId));
  });
}
