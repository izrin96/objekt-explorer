import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { type ListEventOutbox, listEventOutbox, objekts } from "@repo/db/indexer/schema";
import { listEntries, lists, lockedObjekts, pins } from "@repo/db/schema";
import { chunk } from "@repo/lib";
import { touchListWith } from "@repo/lib/server/list-touch";
import { and, asc, eq, gt, inArray, isNull, lte, or, sql } from "drizzle-orm";

import { heartbeat, log } from "../lib/log";
import { redis } from "../lib/redis";

const BATCH_SIZE = 5000;
const IN_CHUNK_SIZE = 500;
const ADDRESS_CONCURRENCY = 10;

const drainLog = log("drain");
const drainBeat = heartbeat(drainLog);
const cleanupLog = log("cleanup");

const finalHeight = sql<number>`(select max(height) from squid_processor.status)`;

export async function drainOutbox() {
  drainBeat.count("runs");
  try {
    await drainBatch();
  } finally {
    drainBeat.flush();
  }
}

async function drainBatch() {
  let after = 0n;
  while (true) {
    // a row in a hot block waits: a reorg that undoes its transfer would not undo the cleanup.
    // NULL rows predate the column and are long final
    const batch = await indexer
      .select()
      .from(listEventOutbox)
      .where(
        and(
          gt(listEventOutbox.id, after),
          or(isNull(listEventOutbox.blockNumber), lte(listEventOutbox.blockNumber, finalHeight)),
        ),
      )
      .orderBy(asc(listEventOutbox.id))
      .limit(BATCH_SIZE);

    if (batch.length === 0) return;
    after = batch.at(-1)!.id;

    const failedAddresses = await processBatch(batch);

    // Keep events for failed addresses in the outbox so they retry next run
    const idsToDelete = batch
      .filter((row) => !failedAddresses.has(row.fromAddress.toLowerCase()))
      .map((row) => row.id);

    if (idsToDelete.length > 0) {
      await indexer.delete(listEventOutbox).where(inArray(listEventOutbox.id, idsToDelete));
    }

    drainBeat.count("events", idsToDelete.length);
    if (failedAddresses.size > 0) {
      drainLog.warn(`${failedAddresses.size} addresses failed; their events stay for the next run`);
    }

    // retained rows stay at the front of the outbox, so page past them or a full page of them
    // would stall every newer row
    if (batch.length < BATCH_SIZE || idsToDelete.length === batch.length) return;
  }
}

async function processBatch(events: ListEventOutbox[]): Promise<Set<string>> {
  // Group events by fromAddress for efficient batch processing
  const addressToTokenIds = new Map<string, Set<string>>();

  for (const event of events) {
    const from = event.fromAddress.toLowerCase();
    const tokenId = event.tokenId;

    if (!addressToTokenIds.has(from)) {
      addressToTokenIds.set(from, new Set());
    }
    addressToTokenIds.get(from)!.add(tokenId);
  }

  // an objekt sent away and back before this run is the sender's again, and its pin, lock and list
  // entry still apply. A token the indexer has no row for (a resync) is unknown, so nothing goes
  const owners = await fetchOwnerMap([...new Set(events.map((event) => event.tokenId))]);

  const failedAddresses = new Set<string>();

  // Process addresses with bounded concurrency to avoid exhausting the DB pool
  await chunk(Array.from(addressToTokenIds.entries()), ADDRESS_CONCURRENCY, async (entries) => {
    await Promise.all(
      entries.map(async ([address, tokenIdSet]) => {
        const gone = [...tokenIdSet].filter((tokenId) => {
          const owner = owners.get(tokenId);
          return owner !== undefined && owner !== address;
        });
        if (gone.length === 0) return;
        try {
          await cleanupAddress(address, gone);
        } catch (error) {
          drainLog.error(`Cleanup failed for ${address}:`, error);
          failedAddresses.add(address);
        }
      }),
    );
  });

  return failedAddresses;
}

async function cleanupAddress(fromAddress: string, tokenIds: string[]) {
  // 1. Clean up profile-bound list entries
  await cleanupProfileListEntries(fromAddress, tokenIds);

  // 2. Clean up pins
  await cleanupPins(fromAddress, tokenIds);

  // 3. Clean up locked objekts
  await cleanupLockedObjekts(fromAddress, tokenIds);
}

async function cleanupProfileListEntries(fromAddress: string, tokenIds: string[]) {
  // Find profile-bound lists for this address
  const profileLists = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.profileAddress, fromAddress), eq(lists.isProfileBind, true)));

  if (profileLists.length === 0) return;

  const listIds = profileLists.map((l) => l.id);

  // Remove matching list entries (objektId matches tokenIds)
  const removed = await db
    .delete(listEntries)
    .where(and(inArray(listEntries.listId, listIds), inArray(listEntries.objektId, tokenIds)))
    .returning({ id: listEntries.id, listId: listEntries.listId });

  if (removed.length > 0) {
    // the owner traded the objekt away, so this counts as their own activity
    await touchListWith(
      redis,
      removed.map((row) => row.listId),
    );
    drainBeat.count("list entries removed", removed.length);
    drainLog.debug(`Removed ${removed.length} list entries for ${fromAddress}`);
  }
}

// pins and lockedObjekts share the same (id, address, tokenId) shape
type TokenTable = typeof pins | typeof lockedObjekts;

async function cleanupTokenRows(
  table: TokenTable,
  label: string,
  fromAddress: string,
  tokenIds: string[],
) {
  // tokenIds are objekt IDs (strings), but the table's tokenId is integer
  const numericTokenIds = tokenIds.map((id) => Number(id)).filter((id) => !Number.isNaN(id));

  if (numericTokenIds.length === 0) return;

  const removed = await db
    .delete(table)
    .where(and(eq(table.address, fromAddress), inArray(table.tokenId, numericTokenIds)))
    .returning({ id: table.id });

  if (removed.length > 0) {
    drainBeat.count(`${label} removed`, removed.length);
    drainLog.debug(`Removed ${removed.length} ${label} for ${fromAddress}`);
  }
}

async function cleanupPins(fromAddress: string, tokenIds: string[]) {
  await cleanupTokenRows(pins, "pins", fromAddress, tokenIds);
}

async function cleanupLockedObjekts(fromAddress: string, tokenIds: string[]) {
  await cleanupTokenRows(lockedObjekts, "locked objekts", fromAddress, tokenIds);
}

/**
 * Fetch objekts owners from indexer, chunking IDs to keep IN clauses safe.
 */
async function fetchOwnerMap(tokenIds: string[]): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  for (let i = 0; i < tokenIds.length; i += IN_CHUNK_SIZE) {
    const idChunk = tokenIds.slice(i, i + IN_CHUNK_SIZE);
    const rows = await indexer
      .select({ id: objekts.id, owner: objekts.owner })
      .from(objekts)
      .where(inArray(objekts.id, idChunk));
    for (const row of rows) {
      map.set(row.id, row.owner.toLowerCase());
    }
  }
  return map;
}

async function cleanupStaleListEntries(): Promise<number> {
  const profileLists = await db.query.lists.findMany({
    where: {
      isProfileBind: true,
    },
    columns: { id: true, profileAddress: true },
    with: {
      entries: {
        columns: { id: true, objektId: true },
      },
    },
  });

  if (profileLists.length === 0) {
    return 0;
  }

  cleanupLog.debug(`Checking ${profileLists.length} profile lists`);

  const allObjektIds = new Set<string>();
  for (const list of profileLists) {
    for (const entry of list.entries) {
      if (entry.objektId) allObjektIds.add(entry.objektId);
    }
  }

  if (allObjektIds.size === 0) {
    return 0;
  }

  const ownerMap = await fetchOwnerMap(Array.from(allObjektIds));

  const staleIds: number[] = [];
  const staleListIds = new Set<number>();
  for (const list of profileLists) {
    if (!list.profileAddress) continue;

    const profileAddressLower = list.profileAddress.toLowerCase();

    for (const entry of list.entries) {
      if (!entry.objektId) continue;
      const owner = ownerMap.get(entry.objektId);
      // no owner row means the indexer has not reached the token (a resync), not that it moved
      if (owner !== undefined && owner !== profileAddressLower) {
        staleIds.push(entry.id);
        staleListIds.add(list.id);
      }
    }
  }

  let totalRemoved = 0;
  await chunk(staleIds, BATCH_SIZE, async (idChunk) => {
    await db.delete(listEntries).where(inArray(listEntries.id, idChunk));
    totalRemoved += idChunk.length;
  });
  await touchListWith(redis, [...staleListIds]);

  return totalRemoved;
}

async function cleanupStaleTokenRows(table: TokenTable): Promise<number> {
  const rows = await db
    .select({ id: table.id, address: table.address, tokenId: table.tokenId })
    .from(table);

  if (rows.length === 0) {
    return 0;
  }

  const tokenIds = [...new Set(rows.map((r) => String(r.tokenId)))];
  const ownerMap = await fetchOwnerMap(tokenIds);

  const staleIds: number[] = [];
  for (const row of rows) {
    const owner = ownerMap.get(String(row.tokenId));
    if (owner !== undefined && owner !== row.address.toLowerCase()) {
      staleIds.push(row.id);
    }
  }

  let totalRemoved = 0;
  await chunk(staleIds, BATCH_SIZE, async (idChunk) => {
    await db.delete(table).where(inArray(table.id, idChunk));
    totalRemoved += idChunk.length;
  });

  return totalRemoved;
}

/**
 * Safety net: periodic full scan to catch any stale entries that
 * the outbox drain may have missed (e.g. if worker was down).
 * Loads all data upfront, processes in batches to avoid massive IN clauses and N+1 deletes.
 */
export async function cleanupStaleEntries() {
  const started = Date.now();
  const listEntriesRemoved = await cleanupStaleListEntries();
  const pinsRemoved = await cleanupStaleTokenRows(pins);
  const locksRemoved = await cleanupStaleTokenRows(lockedObjekts);
  if (listEntriesRemoved + pinsRemoved + locksRemoved === 0) return;
  cleanupLog.info(
    `Full scan removed ${listEntriesRemoved} list entries, ${pinsRemoved} pins, ${locksRemoved} locks in ${Date.now() - started}ms`,
  );
}
