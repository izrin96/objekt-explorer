import { DAY_MS, MINUTE_MS } from "@repo/api/lib/time";
import { indexer } from "@repo/db/indexer";
import { Addresses } from "@repo/lib";
import { copyVersion, type ObjektVersion } from "@repo/lib/reprint";
import { SPIN_REWARD_WINDOW_MS } from "@repo/lib/spin-pairing";
import { sql } from "drizzle-orm";

import { chunks, unique } from "./array";
import { blockTime } from "./block-time";
import { askChain } from "./chain-rpc";
import { type ReceiptLog, withComo } from "./como-paid";
import { log } from "./log";
import {
  GRID_WINDOW_MS,
  gridKey,
  LATE_SPIN_MS,
  type Lock,
  REPRINT_SALES,
  REPRINT_SEASONS,
  type ReprintMint,
  type ReprintSpin,
  unexplained,
} from "./reprint-rule";
import { seenUntilOf } from "./seen-until";

/** Far enough back that an earlier mint has taken the spin or the lock that is its own. */
const CONTEXT_MS = 2 * SPIN_REWARD_WINDOW_MS;
/** `applied_at` is when the indexer wrote the lock: seconds late, or as late as the indexer was. */
const LOCK_WRITTEN_WITHIN_MS = DAY_MS;
const RPC_AT_ONCE = 5;
const RATE_LIMIT_WAITS_MS = [500, 1000, 2000, 4000, 8000];

export const CURSOR_KEY = `worker:reprints:cursor:${unique(REPRINT_SALES.map((sale) => sale.artist)).join("+")}`;
export const SPAN_MS = 30 * MINUTE_MS;
const SETTLED_MS = 15 * MINUTE_MS;

const reprintsLog = log("reprints");

const iso = (ms: number) => new Date(ms).toISOString();

type Fields = {
  token_id: string;
  artist: ReprintMint["artist"];
  season: string;
  member: string;
  class: ReprintMint["class"];
  collection_no: string;
  on_offline: ReprintMint["onOffline"];
};
type EventRow = Fields & { id: string; address: string; at: string; tx: string };

const mintOf = (row: EventRow): ReprintMint => ({
  id: row.id,
  address: row.address,
  at: Number(row.at),
  tx: row.tx,
  ...kindOf(row),
});

const kindOf = (row: Fields) => ({
  tokenId: row.token_id,
  artist: row.artist,
  season: row.season,
  member: row.member,
  class: row.class,
  collectionNo: row.collection_no,
  onOffline: row.on_offline,
});

const seasonsSql = sql`(c.artist, c.season) IN (SELECT * FROM unnest(
  ${sql.param(REPRINT_SEASONS.map((s) => s.artist))}::text[],
  ${sql.param(REPRINT_SEASONS.map((s) => s.season))}::text[]
))`;

const eventColumns = (address: "from" | "to") => sql`t.id, t.token_id,
  lower(t.${sql.identifier(address)}) AS address, extract(epoch FROM t.timestamp) * 1000 AS at,
  t.hash AS tx, c.artist, c.season, c.member, c.class, c.collection_no, c.on_offline`;

export async function versionsAskable(
  tokenIds: string[],
  undecidedSince: number,
): Promise<Map<string, ObjektVersion | null>> {
  if (tokenIds.length === 0) return new Map();
  const { rows } = await indexer.execute<{ id: string; minted_at: number; reprint: boolean }>(sql`
    SELECT o.id, (extract(epoch FROM o.minted_at) * 1000)::float8 AS minted_at,
      coalesce(v.variant = 'reprint', false) AS reprint
    FROM objekt o
    JOIN collection c ON c.id = o.collection_id
    LEFT JOIN objekt_variant v ON v.token_id = o.id
    WHERE o.id = ANY(${sql.param(tokenIds)}::varchar[])
      AND c.on_offline = 'online' AND ${seasonsSql}
  `);
  return new Map(
    rows.map((row) => [
      row.id,
      copyVersion({ reprint: row.reprint, mintedAt: row.minted_at }, undecidedSince),
    ]),
  );
}

export async function settledUntil() {
  const { rows } = await indexer.execute<{ height: number | null; held_from: number | null }>(sql`
    SELECT (SELECT max(height) FROM squid_processor.status) AS height,
      (SELECT extract(epoch FROM min(timestamp)) * 1000 FROM pending_transfer)::float8 AS held_from
  `);
  const height = rows[0]?.height;
  if (height == null) {
    reprintsLog.warn("No processor height; nothing decided");
    return null;
  }
  let finalAt: string;
  try {
    finalAt = await blockTime(height);
  } catch (error) {
    reprintsLog.warn(`Could not read the final block's time: ${String(error)}`);
    return null;
  }
  // an old-chain endpoint answers for this height too, with a time months back
  if (Date.parse(finalAt) < Date.now() - DAY_MS) {
    reprintsLog.warn(
      `Block ${height} is from ${finalAt}: the indexer or INDEXER_RPC_ENDPOINT is behind`,
    );
    return null;
  }
  const seenUntil = Date.parse(seenUntilOf(finalAt, rows[0]?.held_from ?? null));
  return Math.min(Date.now() - SETTLED_MS, seenUntil - 2 * GRID_WINDOW_MS);
}

export async function readSpan(from: number, to: number) {
  const { rows } = await indexer.execute<EventRow>(sql`
    SELECT ${eventColumns("to")}
    FROM transfer t JOIN collection c ON c.id = t.collection_id
    WHERE t."from" = ${Addresses.NULL} AND t.timestamp >= ${iso(from)} AND t.timestamp < ${iso(to)}
      AND c.on_offline = 'online' AND ${seasonsSql}
  `);
  const span = rows.map(mintOf);
  if (span.length === 0) return { mints: span, spins: [], locks: [], paid: new Map() };

  const events = await eventsOf(span, from - CONTEXT_MS, to);
  const asked = unexplained(events, from, to);
  const paid = await readPaid(asked);
  const late = new Set(asked.filter((mint) => !paid.get(mint.tokenId)).map((mint) => mint.address));
  if (late.size === 0) return { ...events, paid };

  const since = from - LATE_SPIN_MS;
  const longer = await eventsOf(
    span.filter((mint) => late.has(mint.address)),
    since - CONTEXT_MS,
    to,
  );
  // a result that came late earlier on has taken its spin already
  const askedToo = unexplained(longer, since, to).filter((mint) => !paid.has(mint.tokenId));
  return {
    mints: uniqueBy([...longer.mints, ...events.mints], (mint) => mint.id),
    spins: uniqueBy([...longer.spins, ...events.spins], (spin) => spin.id),
    locks: uniqueBy([...longer.locks, ...events.locks], (lock) => `${lock.tx}|${lock.tokenId}`),
    paid: new Map([...paid, ...(await readPaid(askedToo))]),
  };
}

const uniqueBy = <T>(rows: T[], keyOf: (row: T) => string) => [
  ...new Map(rows.map((row) => [keyOf(row), row])).values(),
];

async function eventsOf(span: ReprintMint[], from: number, to: number) {
  const spins = await spinsOf(unique(span.map((mint) => mint.address)), from, to);
  const specials = span.filter((mint) => mint.class === "Special");
  const spunOrGridded = unique([...spins, ...specials].map((event) => event.address));
  // a Special just after the span may be the one a lock inside it belongs to
  const context = await mintsTo(spunOrGridded, from, to + GRID_WINDOW_MS);
  const mints = uniqueBy([...span, ...context], (mint) => mint.id);
  return { mints, spins, locks: await locksFor(mints.filter((mint) => mint.class === "Special")) };
}

async function readPaid(mints: ReprintMint[]) {
  const paid = new Map<string, boolean>();
  for (const group of chunks([...Map.groupBy(mints, (mint) => mint.tx)], RPC_AT_ONCE)) {
    await Promise.all(
      group.map(async ([tx, together]) => {
        const receipt = await askChain<{ logs: ReceiptLog[] }>(
          "eth_getTransactionReceipt",
          [tx],
          RATE_LIMIT_WAITS_MS,
        );
        for (const { tokenId } of together) paid.set(tokenId, withComo(receipt.logs, tokenId));
      }),
    );
  }
  return paid;
}

async function spinsOf(addresses: string[], from: number, to: number): Promise<ReprintSpin[]> {
  const { rows } = await indexer.execute<EventRow>(sql`
    SELECT ${eventColumns("from")}
    FROM unnest(${sql.param(addresses)}::text[]) AS a(address)
    CROSS JOIN LATERAL (
      SELECT * FROM transfer
      WHERE "from" = a.address AND "to" = ${Addresses.SPIN}
        AND timestamp >= ${iso(from)} AND timestamp < ${iso(to)}
    ) t
    JOIN collection c ON c.id = t.collection_id
  `);
  return rows.map(mintOf);
}

async function mintsTo(addresses: string[], from: number, to: number) {
  if (addresses.length === 0) return [];
  const { rows } = await indexer.execute<EventRow>(sql`
    SELECT ${eventColumns("to")}
    FROM unnest(${sql.param(addresses)}::text[]) AS a(address)
    CROSS JOIN LATERAL (
      SELECT * FROM transfer
      WHERE "from" = ${Addresses.NULL} AND "to" = a.address
        AND timestamp >= ${iso(from)} AND timestamp < ${iso(to)}
    ) t
    JOIN collection c ON c.id = t.collection_id
  `);
  return rows.map(mintOf);
}

async function locksFor(specials: ReprintMint[]): Promise<Lock[]> {
  if (specials.length === 0) return [];
  const times = specials.map((mint) => mint.at);
  const { rows } = await indexer.execute<
    Fields & { block_number: number; tx: string; owner: string }
  >(sql`
    SELECT u.token_id, u.block_number, u.hash AS tx, lower(h.owner) AS owner,
      c.artist, c.season, c.member, c.class, c.collection_no, c.on_offline
    FROM transferability_update u
    JOIN objekt o ON o.id = u.token_id
    JOIN collection c ON c.id = o.collection_id
    -- not objekt.owner, which a late run reads after the objekt changed hands
    CROSS JOIN LATERAL (
      SELECT t."to" AS owner FROM transfer t
      WHERE t.objekt_id = u.token_id AND t.timestamp <= u.applied_at
      ORDER BY t.timestamp DESC, t.id DESC LIMIT 1
    ) h
    WHERE NOT u.transferable
      AND u.applied_at >= ${iso(Math.min(...times) - GRID_WINDOW_MS)}
      AND u.applied_at < ${iso(Math.max(...times) + LOCK_WRITTEN_WITHIN_MS)}
      AND c.class = 'First' AND ${seasonsSql}
      AND lower(h.owner) = ANY(${sql.param(unique(specials.map((mint) => mint.address)))}::text[])
    -- UUIDv7, given in the order the calls name the objekts
    ORDER BY u.id
  `);
  const wanted = new Set(specials.map((mint) => gridKey(mint, mint.address)));
  const found = rows.flatMap((row) => {
    const kind = kindOf(row);
    return wanted.has(gridKey(kind, row.owner)) ? [{ row, kind }] : [];
  });

  const timeOf = new Map<number, number>();
  for (const blocks of chunks(unique(found.map(({ row }) => row.block_number)), RPC_AT_ONCE)) {
    await Promise.all(
      blocks.map(async (block) =>
        timeOf.set(block, Date.parse(await blockTime(block, RATE_LIMIT_WAITS_MS))),
      ),
    );
  }
  return found.map(({ row, kind }) =>
    Object.assign(kind, { tx: row.tx, owner: row.owner, at: timeOf.get(row.block_number)! }),
  );
}
