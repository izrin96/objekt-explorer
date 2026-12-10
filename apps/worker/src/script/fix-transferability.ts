/**
 * It pins one final block B (the indexer's `squid_processor.status` height) and reads every objekt
 * minted before B's timestamp at B, through Multicall3 `aggregate3`, skipping cosmo-spin's objekts
 * (false in the database, true on chain, by design) and burned ones. A failed read counts as
 * skipped, never as a value. It reports mismatches by class and direction, and the same for
 * objekts minted in the last RECENT_DAYS before B.
 *
 * A dry run by default, with plain reads only: it refuses to start unless the connection is
 * read-only. APPLY=1 sets each mismatched row to the chain's value, only while the row still
 * holds the value read and no `transferability_update` newer than B exists for the token. Each
 * page's write is SERIALIZABLE, as the indexer's batches are, so a change the indexer commits
 * during the write fails one of the two and that one runs again.
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/fix-transferability.ts
 *   APPLY=1 bun run --env-file=../../.env src/script/fix-transferability.ts
 *
 * OUT=<file> writes one line per mismatch (id, class, database value, chain value, outcome), so a
 * later run can pass it as IDS=<file> and read only those objekts again, at its own block, and so
 * an apply leaves the values it replaced. The file must not exist.
 *
 * LIMIT=<n> stops after n objekts (a sample), AFTER=<id> resumes after an objekt id, PER_CALL
 * (default 500) sets the tokens per aggregate3 call and RATE (default 8) the calls per second.
 */
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts, transferabilityUpdates } from "@repo/db/indexer/schema";
import { cosmoObjekt, cosmoTransferable } from "@repo/db/schema";
import { Addresses } from "@repo/lib";
import { and, asc, eq, gt, inArray, lt, ne, notExists, notInArray, sql } from "drizzle-orm";

import {
  type CheckedObjekt,
  type CosmoHold,
  type Mismatch,
  type Outcome,
  type Tally,
  HIGHEST_OLD_CHAIN_HEIGHT,
  MULTICALL3,
  OWNER_OF,
  addToTally,
  compareWithChain,
  cosmoHold,
  decodeAggregate3,
  decodeMinted,
  encodeAggregate3,
  idsToRecheck,
  isSerializationFailure,
  outcomeLine,
  settleMismatches,
} from "@/lib/transferability-check";

const APPLY = process.env.APPLY === "1";
const RPC = process.env.INDEXER_RPC_ENDPOINT;
const PER_CALL = Number(process.env.PER_CALL ?? 500);
const CALLS_PER_PAGE = 10;
const RATE = Number(process.env.RATE ?? 8);
const LIMIT = process.env.LIMIT ? Number(process.env.LIMIT) : Number.POSITIVE_INFINITY;
const OUT = process.env.OUT;
const IDS = process.env.IDS ? idsToRecheck(readFileSync(process.env.IDS, "utf8")) : null;
const RECENT_DAYS = 3;
const SAMPLE = 10;
const RETRIES = 4;
const WRITE_ATTEMPTS = 5;

function fail(message: string): never {
  console.error(`[fix-transferability] ${message}`);
  process.exit(1);
}

if (!RPC) fail("INDEXER_RPC_ENDPOINT is not set");
if (!Number.isInteger(PER_CALL) || PER_CALL < 1) fail("PER_CALL must be a positive integer");
if (!(RATE > 0)) fail("RATE must be positive");
if (OUT && existsSync(OUT)) fail(`${OUT} exists: pick a new OUT file`);

if (!APPLY) {
  const { rows } = await indexer.execute<{ transaction_read_only: string }>(
    sql`show transaction_read_only`,
  );
  if (rows[0]?.transaction_read_only !== "on") {
    fail(
      "a dry run needs a read-only connection: pass PGOPTIONS='-c default_transaction_read_only=on'",
    );
  }
}

let nextSlot = 0;
async function paced() {
  const now = Date.now();
  const wait = Math.max(0, nextSlot - now);
  nextSlot = Math.max(now, nextSlot) + 1000 / RATE;
  if (wait > 0) await Bun.sleep(wait);
}

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (attempt > 0) await Bun.sleep(1000 * 2 ** (attempt - 1));
    await paced();
    try {
      const response = await fetch(RPC!, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const body = (await response.json()) as { result?: T; error?: { message: string } };
      if (body.error) throw new Error(body.error.message);
      if (body.result === undefined) throw new Error("no result");
      return body.result;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

const [status] = (
  await indexer.execute<{ height: number | null }>(
    sql`select max(height)::int as height from squid_processor.status`,
  )
).rows;
const height = status?.height;
if (height === null || height === undefined) fail("squid_processor.status has no height");

const block = await rpc<{ hash: string; timestamp: string } | null>("eth_getBlockByNumber", [
  `0x${height.toString(16)}`,
  false,
]);
if (!block) fail(`block ${height} not found on ${RPC}`);
const blockTime = new Date(Number(BigInt(block.timestamp)) * 1000);
const recentFrom = new Date(blockTime.getTime() - RECENT_DAYS * 24 * 60 * 60 * 1000);

console.log(
  `[fix-transferability] ${APPLY ? "APPLY" : "dry run"}: block ${height} (${block.hash}, ` +
    `${blockTime.toISOString()}), ${IDS ? `${IDS.length} listed objekts` : "objekts"} minted ` +
    `before it, ${PER_CALL} per call at ${RATE}/s`,
);
if (OUT) {
  writeFileSync(
    OUT,
    `# block ${height} ${block.hash} ${blockTime.toISOString()}\n` +
      "# id\tclass\tdatabase\tchain\toutcome\n",
  );
}

function record(mismatches: readonly Mismatch[], outcome: (mismatch: Mismatch) => Outcome) {
  if (!OUT || mismatches.length === 0) return;
  appendFileSync(OUT, mismatches.map((m) => `${outcomeLine(m, outcome(m))}\n`).join(""));
}

type Row = CheckedObjekt & { mintedAt: string };

function loadPage(after: string, size: number) {
  return indexer
    .select({
      id: objekts.id,
      transferable: objekts.transferable,
      class: collections.class,
      mintedAt: objekts.mintedAt,
    })
    .from(objekts)
    .leftJoin(collections, eq(collections.id, objekts.collectionId))
    .where(
      and(
        gt(objekts.id, after),
        lt(objekts.mintedAt, blockTime.toISOString()),
        notInArray(objekts.owner, [Addresses.SPIN, Addresses.NULL]),
        IDS ? sql`${objekts.id} = ANY(${sql.param(IDS)}::varchar[])` : undefined,
      ),
    )
    .orderBy(asc(objekts.id))
    .limit(size);
}

async function readChain(rows: Row[]) {
  const data = encodeAggregate3(
    Addresses.OBJEKT,
    rows.map((row) => row.id),
  );
  try {
    const result = await rpc<string>("eth_call", [
      { to: MULTICALL3, data },
      { blockHash: block!.hash },
    ]);
    return { values: decodeAggregate3(result, rows.length), failed: false };
  } catch (error) {
    console.warn(`[fix-transferability] call for ${rows[0]!.id}…${rows.at(-1)!.id} failed:`, error);
    return { values: rows.map(() => null), failed: true };
  }
}

async function readMinted(ids: string[]) {
  try {
    const result = await rpc<string>("eth_call", [
      { to: MULTICALL3, data: encodeAggregate3(Addresses.OBJEKT, ids, OWNER_OF) },
      { blockHash: block!.hash },
    ]);
    const minted = decodeMinted(result, ids.length);
    return ids.filter((_, i) => minted[i]);
  } catch (error) {
    console.warn(`[fix-transferability] ownerOf call for ${ids[0]}…${ids.at(-1)} failed:`, error);
    return null;
  }
}

async function closedByLatestChange(ids: string[]) {
  if (ids.length === 0) return new Set<string>();
  const { rows } = await indexer.execute<{ token_id: string; transferable: boolean }>(sql`
    SELECT DISTINCT ON (token_id) token_id, transferable FROM transferability_update
    WHERE token_id = ANY(${sql.param(ids)}::text[])
      AND block_number > ${HIGHEST_OLD_CHAIN_HEIGHT} AND block_number <= ${height}
    ORDER BY token_id, block_number DESC, transaction_index DESC
  `);
  return new Set(rows.filter((row) => !row.transferable).map((row) => row.token_id));
}

type IndexerTx = Parameters<Parameters<typeof indexer.transaction>[0]>[0];

async function applyPage(mismatches: Mismatch[]) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await indexer.transaction(
        async (tx) => {
          const weighed = await weighCosmo(mismatches, tx);
          const writable = mismatches.filter((m) => weighed.get(m.id)?.hold !== "held");
          const updated = await writeChain(writable, tx);
          return { updated, weighed };
        },
        { isolationLevel: "serializable" },
      );
    } catch (error) {
      if (attempt >= WRITE_ATTEMPTS || !isSerializationFailure(error)) throw error;
    }
  }
}

async function writeChain(mismatches: Mismatch[], tx: IndexerTx) {
  const updated = new Set<string>();
  for (const chain of [true, false]) {
    const ids = mismatches.filter((m) => m.chain === chain).map((m) => m.id);
    if (ids.length === 0) continue;
    const rows = await tx
      .update(objekts)
      .set({ transferable: chain })
      .where(
        and(
          inArray(objekts.id, ids),
          eq(objekts.transferable, !chain),
          ne(objekts.owner, Addresses.SPIN),
          notExists(
            tx
              .select({ one: sql`1` })
              .from(transferabilityUpdates)
              .where(
                and(
                  eq(transferabilityUpdates.tokenId, objekts.id),
                  gt(transferabilityUpdates.blockNumber, height!),
                ),
              ),
          ),
        ),
      )
      .returning({ id: objekts.id });
    for (const row of rows) updated.add(row.id);
  }
  return updated;
}

type Weighed = { hold: CosmoHold; block: number | null; observedAt: string | null };

async function weighCosmo(mismatches: Mismatch[], reader: IndexerTx | typeof indexer = indexer) {
  const ids = mismatches.map((m) => m.id);
  const records = new Map(
    (
      await db
        .select({
          tokenId: cosmoTransferable.tokenId,
          transferable: cosmoTransferable.transferable,
          chainHeight: cosmoTransferable.chainHeight,
          supersededAt: cosmoTransferable.supersededAt,
          gridded: sql<boolean>`coalesce(${cosmoObjekt.usedForGrid}, false)`,
          observedAt: sql<string>`to_json(${cosmoTransferable.observedAt}) #>> '{}'`,
        })
        .from(cosmoTransferable)
        .leftJoin(cosmoObjekt, eq(cosmoObjekt.tokenId, cosmoTransferable.tokenId))
        .where(sql`${cosmoTransferable.tokenId} = ANY(${sql.param(ids)}::varchar[])`)
    ).map((r) => [r.tokenId, r] as const),
  );
  const newest = new Map<string, number>();
  const recorded = ids.filter((id) => records.has(id));
  if (recorded.length > 0) {
    const { rows } = await reader.execute<{ token_id: string; block: number }>(sql`
      SELECT token_id, max(block_number)::int AS block FROM transferability_update
      WHERE token_id = ANY(${sql.param(recorded)}::text[])
      GROUP BY token_id
    `);
    for (const row of rows) newest.set(row.token_id, row.block);
  }
  const weighed = new Map<string, Weighed>();
  for (const m of mismatches) {
    const record = records.get(m.id);
    const block = newest.get(m.id) ?? null;
    weighed.set(m.id, {
      hold: cosmoHold(m, record, block),
      block,
      observedAt: record?.observedAt ?? null,
    });
  }
  return weighed;
}

async function markSuperseded(marks: { id: string; block: number; observedAt: string }[]) {
  if (marks.length === 0) return 0;
  const { rows } = await db.execute<{ token_id: string }>(sql`
    UPDATE cosmo_transferable ct
    SET superseded_at = now(), superseded_block = u.block
    FROM unnest(
      ${sql.param(marks.map((m) => m.id))}::varchar[],
      ${sql.param(marks.map((m) => m.block))}::int[],
      ${sql.param(marks.map((m) => m.observedAt))}::timestamptz[]
    ) AS u(token_id, block, observed_at)
    WHERE ct.token_id = u.token_id AND ct.observed_at = u.observed_at AND ct.superseded_at IS NULL
    RETURNING ct.token_id
  `);
  return rows.length;
}

const all: Tally = new Map();
const recent: Tally = new Map();
const samples: Record<Mismatch["direction"], string[]> = { "true-in-db": [], "false-in-db": [] };
let checked = 0;
let skipped = 0;
let failedCalls = 0;
let updated = 0;
let notMinted = 0;
let keptClosed = 0;
let heldByCosmo = 0;
let refused = 0;
let cosmoSuperseded = 0;
let markedSuperseded = 0;
let after = process.env.AFTER ?? "";
const started = Date.now();
let lastReport = 0;

let pending = loadPage(after, Math.min(PER_CALL * CALLS_PER_PAGE, LIMIT));
while (true) {
  const page: Row[] = await pending;
  if (page.length === 0) break;
  after = page.at(-1)!.id;
  checked += page.length;
  const remaining = LIMIT - checked;
  if (remaining > 0) pending = loadPage(after, Math.min(PER_CALL * CALLS_PER_PAGE, remaining));

  const calls: Row[][] = [];
  for (let i = 0; i < page.length; i += PER_CALL) calls.push(page.slice(i, i + PER_CALL));
  const results = await Promise.all(calls.map(readChain));

  const answered: Row[] = [];
  const found: Mismatch<Row>[] = [];
  for (const [i, rows] of calls.entries()) {
    const { values, failed } = results[i]!;
    if (failed) failedCalls += 1;
    const { mismatches, skipped: none } = compareWithChain(rows, values);
    skipped += none.length;
    const noAnswer = new Set(none);
    answered.push(...rows.filter((row) => !noAnswer.has(row.id)));
    found.push(...mismatches);
  }

  const closedOnChain = found.filter((m) => !m.chain).map((m) => m.id);
  const mintedChunks: string[][] = [];
  for (let i = 0; i < closedOnChain.length; i += PER_CALL) {
    mintedChunks.push(closedOnChain.slice(i, i + PER_CALL));
  }
  const [mintedResults, closed] = await Promise.all([
    Promise.all(mintedChunks.map(readMinted)),
    closedByLatestChange(found.filter((m) => m.chain).map((m) => m.id)),
  ]);
  const minted = new Set<string>();
  const unread = new Set<string>();
  for (const [i, ids] of mintedResults.entries()) {
    if (ids) for (const id of ids) minted.add(id);
    else {
      failedCalls += 1;
      for (const id of mintedChunks[i]!) unread.add(id);
    }
  }
  skipped += unread.size;

  const settled = settleMismatches(
    found.filter((m) => !unread.has(m.id)),
    minted,
    closed,
  );
  notMinted += settled.notMinted.length;
  keptClosed += settled.keptClosed.length;
  record(settled.notMinted, () => "not-minted");
  record(settled.keptClosed, () => "kept-closed");
  const pageMismatches: Mismatch<Row>[] = settled.apply;
  const judged = answered.filter((row) => !unread.has(row.id));
  addToTally(all, judged, pageMismatches);
  const isRecent = (row: { mintedAt: string }) => new Date(row.mintedAt) >= recentFrom;
  addToTally(recent, judged.filter(isRecent), pageMismatches.filter(isRecent));
  for (const mismatch of pageMismatches) {
    const sample = samples[mismatch.direction];
    if (sample.length < SAMPLE) sample.push(mismatch.id);
  }

  if (pageMismatches.length > 0) {
    const { updated: landed, weighed } = APPLY
      ? await applyPage(pageMismatches)
      : { updated: new Set<string>(), weighed: await weighCosmo(pageMismatches) };
    const writable = pageMismatches.filter((m) => weighed.get(m.id)?.hold !== "held");
    heldByCosmo += pageMismatches.length - writable.length;
    record(pageMismatches, (m) => {
      if (weighed.get(m.id)?.hold === "held") return "held";
      if (!APPLY) return "apply";
      return landed.has(m.id) ? "updated" : "refused";
    });
    const superseded = writable.flatMap((m) => {
      const w = weighed.get(m.id);
      return w?.hold === "superseded" && w.block !== null && w.observedAt !== null
        ? [{ id: m.id, block: w.block, observedAt: w.observedAt }]
        : [];
    });
    cosmoSuperseded += superseded.length;
    if (APPLY) {
      updated += landed.size;
      refused += writable.length - landed.size;
      markedSuperseded += await markSuperseded(superseded.filter((s) => landed.has(s.id)));
    }
  }

  if (checked - lastReport >= 100_000) {
    lastReport = checked;
    const minutes = ((Date.now() - started) / 60_000).toFixed(1);
    console.log(`[fix-transferability] ${checked} checked, after ${after}, ${minutes} min`);
  }
  if (remaining <= 0) break;
}

function printTally(title: string, tally: Tally) {
  const rows = [...tally.entries()].sort(([a], [b]) => a.localeCompare(b));
  let total = { checked: 0, "true-in-db": 0, "false-in-db": 0 };
  console.log(`\n${title}`);
  console.log(
    "class                checked   true in DB, false on chain   false in DB, true on chain",
  );
  for (const [name, counts] of rows) {
    total = {
      checked: total.checked + counts.checked,
      "true-in-db": total["true-in-db"] + counts["true-in-db"],
      "false-in-db": total["false-in-db"] + counts["false-in-db"],
    };
    console.log(line(name, counts));
  }
  console.log(line("total", total));
}

function line(
  name: string,
  counts: { checked: number; "true-in-db": number; "false-in-db": number },
) {
  const pct = (n: number) => (counts.checked ? ((100 * n) / counts.checked).toFixed(2) : "0.00");
  return (
    `${name.padEnd(18)} ${String(counts.checked).padStart(9)}   ` +
    `${`${counts["true-in-db"]} (${pct(counts["true-in-db"])}%)`.padEnd(29)}` +
    `${counts["false-in-db"]} (${pct(counts["false-in-db"])}%)`
  );
}

printTally(`All objekts minted before block ${height}`, all);
printTally(`Minted in the ${RECENT_DAYS} days before block ${height}`, recent);
console.log(
  `\nchecked ${checked}, skipped ${skipped} (failed calls ${failedCalls}), last id ${after}` +
    `, ${((Date.now() - started) / 60_000).toFixed(1)} min`,
);
console.log(`sample true in DB, false on chain: ${samples["true-in-db"].join(", ") || "none"}`);
console.log(`sample false in DB, true on chain: ${samples["false-in-db"].join(", ") || "none"}`);
console.log(`not minted on chain, left as they are ${notMinted}`);
console.log(`kept closed by an earlier chain change ${keptClosed}`);
console.log(`held by Cosmo ${heldByCosmo}`);
console.log(
  APPLY
    ? `Cosmo record superseded ${cosmoSuperseded} (marked ${markedSuperseded})`
    : `Cosmo record superseded ${cosmoSuperseded}`,
);
console.log(
  APPLY
    ? `updated ${updated} objekts, ${refused} refused by the write guards (changed since the read)`
    : "dry run: nothing written",
);

process.exit(0);
