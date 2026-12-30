import { indexer } from "@repo/db/indexer";
import { collections, objekts, transfers } from "@repo/db/indexer/schema";
import { Addresses } from "@repo/lib";
import { mapOwnedObjekt, mapTransfer } from "@repo/lib/server/objekt";
import {
  pairSpinsInWindows,
  SPIN_REWARD_WINDOW_MS,
  type SpinEvent,
  type SpinMint,
  spinNotes,
  spinWindows,
} from "@repo/lib/spin-pairing";
import { eq, inArray, sql } from "drizzle-orm";

import type { TransferItem } from "../../schemas/transfers";
import { getCollectionColumns } from "../objekt/collection-columns";
import { ownedObjektColumns } from "../objekt/reprint";

type PageRow = {
  transfer: { id: string; from: string; to: string; timestamp: string };
};

type SpinFields = Pick<TransferItem, "spin" | "rewardOf">;
type SpinReward = NonNullable<NonNullable<SpinFields["spin"]>["reward"]>;

type EventRow = {
  kind: "spin" | "mint";
  id: string;
  address: string;
  at: string | Date;
  tx: string;
  collectionId: string | null;
};

type ArtistAndSeason = Pick<SpinEvent, "artist" | "season">;

/**
 * Adds each spin row's outcome and each reward row's spin. Rows are never
 * dropped: whether a reward shows as its own row is the reader's choice.
 */
export async function withSpinRewards<T extends PageRow>(rows: T[]): Promise<(T & SpinFields)[]> {
  const windows = spinWindows(
    rows.map(({ transfer }) => ({
      from: transfer.from,
      to: transfer.to,
      at: Date.parse(transfer.timestamp),
    })),
  );
  if (windows.length === 0) return rows;

  const addresses = windows.map((w) => w.address);
  const starts = windows.map((w) => new Date(w.from).toISOString());
  const ends = windows.map((w) => new Date(w.to).toISOString());

  const windowsSql = sql`unnest(
    ${sql.param(addresses)}::text[], ${sql.param(starts)}::timestamptz[], ${sql.param(ends)}::timestamptz[]
  ) AS w(address, lo, hi)`;

  const [events, clock] = await Promise.all([
    // the planner cannot see how narrow each window is, so it costs every probe as a long scan
    // and JIT-compiles the plan, which took 50-120 ms on prod against about 15 ms of reading
    indexer.transaction(async (tx) => {
      await tx.execute(sql`SET LOCAL jit = off`);
      return tx.execute<EventRow>(sql`
        WITH spins AS MATERIALIZED (
          SELECT t.id, w.address, w.hi, t.timestamp, t.hash, t.collection_id
          FROM ${windowsSql}
          CROSS JOIN LATERAL (
            SELECT id, timestamp, collection_id, hash FROM transfer
            WHERE "from" = w.address AND "to" = ${Addresses.SPIN} AND timestamp BETWEEN w.lo AND w.hi
          ) t
        ), rewardable AS (
          SELECT address, min(timestamp) AS lo,
            least(hi, max(timestamp) + ${SPIN_REWARD_WINDOW_MS} * interval '1 millisecond') AS hi
          FROM spins
          GROUP BY address, spins.hi
        )
        SELECT 'spin' AS kind, t.id, t.address, t.timestamp AS at, t.hash AS tx,
          t.collection_id AS "collectionId"
        FROM spins t
        UNION ALL
        SELECT 'mint', t.id, r.address, t.timestamp, t.hash, t.collection_id
        FROM rewardable r
        CROSS JOIN LATERAL (
          SELECT id, timestamp, collection_id, hash FROM transfer
          WHERE "from" = ${Addresses.NULL} AND "to" = r.address AND timestamp BETWEEN r.lo AND r.hi
        ) t
      `);
    }),
    indexerClock(),
  ]);

  const collectionOf = await readArtistsAndSeasons(
    events.rows.flatMap((row) => row.collectionId ?? []),
  );
  const spins: SpinEvent[] = [];
  const mints: SpinMint[] = [];
  for (const row of events.rows) {
    const collection = row.collectionId ? collectionOf.get(row.collectionId) : undefined;
    if (!collection) continue;
    const event = {
      id: row.id,
      address: row.address,
      at: new Date(row.at).getTime(),
      artist: collection.artist,
      season: collection.season,
      tx: row.tx,
    };
    (row.kind === "spin" ? spins : mints).push(event);
  }

  const notes = spinNotes(
    rows.map(({ transfer }) => ({ ...transfer, at: Date.parse(transfer.timestamp) })),
    pairSpinsInWindows(windows, spins, mints),
    clock,
  );

  const rewardIds = [...notes.values()].flatMap((note) =>
    note.kind === "spin" && note.rewardId ? [note.rewardId] : [],
  );
  const rewards = await readRewards(rewardIds);

  return rows.map((row) => {
    const note = notes.get(row.transfer.id);
    if (!note) return row;
    if (note.kind === "reward") return { ...row, rewardOf: note.spinId };
    const reward = note.rewardId ? rewards.get(note.rewardId) : undefined;
    return { ...row, spin: { outcome: note.outcome, ...(reward && { reward }) } };
  });
}

const REMEMBER_COLLECTIONS_MS = 60 * 60 * 1000;
let remembered = { since: 0, byId: new Map<string, ArtistAndSeason>() };

/**
 * The indexer rewrites a collection when Cosmo corrects it, so nothing is kept longer than an hour.
 */
async function readArtistsAndSeasons(ids: string[]): Promise<Map<string, ArtistAndSeason>> {
  if (Date.now() - remembered.since > REMEMBER_COLLECTIONS_MS) {
    remembered = { since: Date.now(), byId: new Map() };
  }
  const { byId } = remembered;
  const missing = [...new Set(ids)].filter((id) => !byId.has(id));
  if (missing.length > 0) {
    const rows = await indexer
      .select({ id: collections.id, artist: collections.artist, season: collections.season })
      .from(collections)
      .where(inArray(collections.id, missing));
    for (const { id, artist, season } of rows) byId.set(id, { artist, season });
  }
  return byId;
}

async function indexerClock() {
  const result = await indexer.execute<{ at: string | Date | null }>(
    sql`SELECT max(timestamp) AS at FROM transfer`,
  );
  const at = result.rows[0]?.at;
  return at ? new Date(at).getTime() : Date.now();
}

async function readRewards(ids: string[]): Promise<Map<string, SpinReward>> {
  if (ids.length === 0) return new Map();
  const rows = await indexer
    .select({
      transfer: {
        id: transfers.id,
        from: transfers.from,
        to: transfers.to,
        timestamp: transfers.timestamp,
      },
      objekt: ownedObjektColumns,
      collection: getCollectionColumns(),
    })
    .from(transfers)
    .innerJoin(objekts, eq(transfers.objektId, objekts.id))
    .innerJoin(collections, eq(transfers.collectionId, collections.id))
    .where(inArray(transfers.id, ids));
  return new Map(
    rows.map((row) => [
      row.transfer.id,
      { transfer: mapTransfer(row.transfer), objekt: mapOwnedObjekt(row.objekt, row.collection) },
    ]),
  );
}
