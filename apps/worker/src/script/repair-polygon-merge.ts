/**
 * Repairs two flaws of the April 2025 Polygon → Abstract merge (openspec `base-chain-migration`,
 * design Decision 11). Run it after `build-address-map --apply` and before `apply-address-map`,
 * so the rows it writes hold Abstract addresses and the rewrite carries them.
 *
 * - Blank sides: a Polygon transfer whose `from` or `to` had no entry in the 2025 map was copied
 *   with `''` on that side. Each such side gets its lowercased Polygon address back, on the
 *   production row found by objekt, timestamp and hash (through
 *   `idx_transfer_objekt_timestamp_desc`). A side that is not `''` is left alone.
 * - Changed-person tokens: a token the 2025 re-mint gave to someone other than its last Polygon
 *   owner's Abstract wallet gets one transfer from that wallet to the receiver, at the re-mint's
 *   time and with its hash, the objekt's `collection_id`, and id `uuidv7(<time> - now())`, so id
 *   order follows time; then the objekt's `received_at` becomes its latest transfer's time. No
 *   outbox row. A token that already has a transfer with that hash is skipped.
 *
 * A second run changes nothing. A dry run by default, with plain reads only, and it refuses to
 * start unless the connection is read-only; `--apply` writes, in one indexer transaction.
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/repair-polygon-merge.ts --blank-sides tmp/polygon-blank-sides.tsv --changed-persons tmp/polygon-changed-persons.tsv
 *   bun run --env-file=../../.env src/script/repair-polygon-merge.ts --blank-sides tmp/polygon-blank-sides.tsv --changed-persons tmp/polygon-changed-persons.tsv --apply
 *
 * Expect 1,168 blank `from` sides, 1,168 blank `to` sides and 99 tokens, each matched to exactly
 * one row or objekt.
 *
 * The two files are extracted once from the owner's plain-SQL dump `backup_test.sql` (the state
 * before the merge: `transfer_old` the Polygon transfers, timestamps without time zone in UTC;
 * `transfer` the Abstract transfers; `objekt` the Abstract objekts; `objekt_owner_mapping` per
 * token the Polygon owner and its Abstract owner). Restore it into a scratch database on a LOCAL
 * Postgres, never production, then run, from `apps/worker` (any `tmp/` folder is gitignored):
 *
 *   createdb polygon_merge && psql -q -d polygon_merge -f backup_test.sql
 *   mkdir -p tmp && psql -d polygon_merge <<'SQL'
 *   -- the 2025 map: the majority Abstract wallet per Polygon wallet
 *   CREATE TEMP TABLE map2025 AS
 *     SELECT DISTINCT ON (old) old, new FROM (
 *       SELECT lower(old_address) AS old, lower(new_address) AS new, count(*) AS n
 *       FROM objekt_owner_mapping GROUP BY 1, 2) s
 *     ORDER BY old, n DESC, new;
 *   \copy (SELECT t.objekt_id, to_char(t."timestamp", 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), t.hash, s.side, s.address FROM transfer_old t CROSS JOIN LATERAL (VALUES ('from', lower(t."from")), ('to', lower(t."to"))) s(side, address) WHERE t.objekt_id IN (SELECT id FROM objekt) AND s.address <> '0x0000000000000000000000000000000000000000' AND NOT EXISTS (SELECT 1 FROM map2025 m WHERE m.old = s.address) ORDER BY 1, 2, 4) TO 'tmp/polygon-blank-sides.tsv'
 *   \copy (SELECT m.objekt_id, lower(m.old_address), mj.new, r.receiver, to_char(r."timestamp" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'), lower(r.hash) FROM objekt_owner_mapping m JOIN map2025 mj ON mj.old = lower(m.old_address) JOIN (SELECT DISTINCT ON (objekt_id) objekt_id, lower("from") AS sender, lower("to") AS receiver, "timestamp", hash FROM transfer ORDER BY objekt_id, "timestamp", id) r ON r.objekt_id = m.objekt_id::text WHERE r.sender = '0x0000000000000000000000000000000000000000' AND r.receiver = lower(m.new_address) AND mj.new <> r.receiver ORDER BY 1) TO 'tmp/polygon-changed-persons.tsv'
 *   SQL
 *   dropdb polygon_merge
 *
 * The first file is `objekt_id, timestamp, hash, side, polygon address`: the copied rows only
 * (objekts the merge found on Abstract), every side not the null address whose address is no
 * key of the 2025 map. The second is `token_id, last Polygon owner, its majority Abstract wallet,
 * re-mint receiver, re-mint timestamp, re-mint hash`: tokens whose earliest Abstract row is a
 * mint to the mapping's receiver and whose receiver is not the owner's majority wallet. If the
 * dump's Abstract `transfer."timestamp"` is `timestamp without time zone`, drop the
 * `AT TIME ZONE 'UTC'`. A tie for the majority is broken by the lower address here; check any
 * count off 99 against the 2025 merge script. Delete both files once `apply-address-map` is
 * verified. Keep `backup_test.sql`: it is the only copy of the Polygon rows the merge dropped.
 */
import { parseArgs } from "node:util";

import { indexer } from "@repo/db/indexer";
import { sql } from "drizzle-orm";

import {
  type ProductionRow,
  type TokenState,
  parseBlankSides,
  parseChangedPersons,
  planBlankSides,
  planChangedPersons,
  rowKey,
} from "@/lib/polygon-repair";

const TAG = "[repair-polygon-merge]";
const SAMPLE = 20;
const CHUNK = 1000;

const { values: args } = parseArgs({
  options: {
    "blank-sides": { type: "string" },
    "changed-persons": { type: "string" },
    apply: { type: "boolean", default: false },
  },
  strict: true,
});

function fail(message: string): never {
  console.error(`${TAG} refused: ${message}`);
  process.exit(1);
}

const APPLY = args.apply;
if (!args["blank-sides"] || !args["changed-persons"]) {
  fail("pass --blank-sides <file> and --changed-persons <file>");
}

async function readFile(path: string) {
  const file = Bun.file(path);
  if (!(await file.exists())) fail(`${path} does not exist`);
  return file.text();
}

const blank = parseBlankSides(await readFile(args["blank-sides"]));
const changed = parseChangedPersons(await readFile(args["changed-persons"]));
if (blank.bad.length > 0)
  fail(`${blank.bad.length} unreadable blank-side lines, first at ${blank.bad[0]}`);
if (changed.bad.length > 0) {
  fail(`${changed.bad.length} unreadable changed-person lines, first at ${changed.bad[0]}`);
}

const { rows: mode } = await indexer.execute<{ transaction_read_only: string; version: number }>(
  sql`SELECT current_setting('transaction_read_only') AS transaction_read_only,
        current_setting('server_version_num')::int AS version`,
);
if (!APPLY && mode[0]?.transaction_read_only !== "on") {
  fail(
    "a dry run needs a read-only connection: pass PGOPTIONS='-c default_transaction_read_only=on'",
  );
}
if (APPLY && mode[0]?.transaction_read_only === "on") fail("--apply needs a writable connection");
if ((mode[0]?.version ?? 0) < 180000) fail("uuidv7(interval) needs PostgreSQL 18");

const sample = <T>(items: readonly T[], show: (item: T) => string) =>
  items.length === 0
    ? ""
    : `\n    ${items.slice(0, SAMPLE).map(show).join("\n    ")}${items.length > SAMPLE ? "\n    …" : ""}`;

// one lookup per distinct row: a row blank on both sides is listed twice in the file
const keys = [...new Map(blank.sides.map((s) => [rowKey(s), s])).values()];
const matches = new Map<string, ProductionRow[]>();
for (let i = 0; i < keys.length; i += CHUNK) {
  const slice = keys.slice(i, i + CHUNK);
  const { rows } = await indexer.execute<ProductionRow & { ord: number }>(sql`
    SELECT k.ord::int AS ord, t.id::text AS id, t."from", t."to"
    FROM unnest(
      ${sql.param(slice.map((s) => s.objektId))}::text[],
      ${sql.param(slice.map((s) => s.timestamp))}::timestamptz[],
      ${sql.param(slice.map((s) => s.hash))}::text[]
    ) WITH ORDINALITY k(objekt_id, ts, hash, ord)
    JOIN transfer t ON t.objekt_id = k.objekt_id AND t."timestamp" = k.ts AND t.hash = k.hash
  `);
  for (const row of rows) {
    const key = rowKey(slice[row.ord - 1]!);
    const found = matches.get(key) ?? [];
    found.push({ id: row.id, from: row.from, to: row.to });
    matches.set(key, found);
  }
}
const blankPlan = planBlankSides(blank.sides, matches);

const state = new Map<string, TokenState>();
for (let i = 0; i < changed.tokens.length; i += CHUNK) {
  const slice = changed.tokens.slice(i, i + CHUNK);
  const { rows } = await indexer.execute<{
    token_id: string;
    collection_id: string | null;
    hash_exists: boolean;
  }>(sql`
    SELECT k.token_id, o.collection_id::text AS collection_id,
      EXISTS (SELECT 1 FROM transfer t WHERE t.objekt_id = k.token_id AND t.hash = k.hash) AS hash_exists
    FROM unnest(${sql.param(slice.map((t) => t.tokenId))}::text[], ${sql.param(slice.map((t) => t.hash))}::text[])
      k(token_id, hash)
    JOIN objekt o ON o.id = k.token_id
  `);
  for (const row of rows) {
    state.set(row.token_id, { collectionId: row.collection_id, hashExists: row.hash_exists });
  }
}
const changedPlan = planChangedPersons(changed.tokens, state);

const bySide = (side: "from" | "to") => blank.sides.filter((s) => s.side === side).length;
const updatesBySide = (side: "from" | "to") =>
  blankPlan.updates.filter((u) => u.side === side).length;
console.log(`${TAG} ${APPLY ? "APPLY" : "dry run"}

Blank sides
  in the file                              from ${bySide("from")}, to ${bySide("to")}
  to fill                                  from ${updatesBySide("from")}, to ${updatesBySide("to")}
  already filled with that address         ${blankPlan.alreadyFilled}
  holding another address, left alone      ${blankPlan.otherAddress.length}${sample(blankPlan.otherAddress, (o) => `${o.side.objektId} ${o.side.timestamp} ${o.side.side}: ${o.value}`)}
  no production row                        ${blankPlan.notFound.length}${sample(blankPlan.notFound, (s) => `${s.objektId} ${s.timestamp} ${s.hash}`)}
  more than one production row             ${blankPlan.ambiguous.length}${sample(blankPlan.ambiguous, (s) => `${s.objektId} ${s.timestamp} ${s.hash}`)}

Changed-person tokens
  in the file                              ${changed.tokens.length}
  transfers to insert                      ${changedPlan.inserts.length}
  already have a transfer with that hash   ${changedPlan.hashExists}
  objekt missing                           ${changedPlan.missingObjekt.length}${sample(changedPlan.missingObjekt, (t) => t)}
  receiver is the owner's own wallet       ${changedPlan.sameWallet.length}
  listed twice                             ${changedPlan.duplicate.length}`);

if (!APPLY) {
  console.log("\ndry run: nothing written");
  process.exit(0);
}

const written = await indexer.transaction(async (tx) => {
  let filled = 0;
  for (const side of ["from", "to"] as const) {
    const updates = blankPlan.updates.filter((u) => u.side === side);
    for (let i = 0; i < updates.length; i += CHUNK) {
      const slice = updates.slice(i, i + CHUNK);
      const column = sql.identifier(side);
      const { rows } = await tx.execute<{ id: string }>(sql`
        UPDATE transfer t SET ${column} = v.address
        FROM unnest(${sql.param(slice.map((u) => u.id))}::uuid[], ${sql.param(slice.map((u) => u.address))}::text[])
          v(id, address)
        WHERE t.id = v.id AND t.${column} = ''
        RETURNING t.id
      `);
      filled += rows.length;
    }
  }
  let inserted = 0;
  for (const token of changedPlan.inserts) {
    const { rows } = await tx.execute<{ id: string }>(sql`
      INSERT INTO transfer (id, "from", "to", "timestamp", token_id, hash, objekt_id, collection_id)
      SELECT uuidv7(${token.timestamp}::timestamptz - now()), ${token.wallet}, ${token.receiver},
        ${token.timestamp}::timestamptz, ${token.tokenId}, ${token.hash}, o.id, o.collection_id
      FROM objekt o
      WHERE o.id = ${token.tokenId}
        AND NOT EXISTS (SELECT 1 FROM transfer t WHERE t.objekt_id = ${token.tokenId} AND t.hash = ${token.hash})
      RETURNING id
    `);
    if (rows.length === 0) continue;
    inserted += 1;
    await tx.execute(sql`
      UPDATE objekt o SET received_at = latest.ts
      FROM (SELECT max("timestamp") AS ts FROM transfer WHERE objekt_id = ${token.tokenId}) latest
      WHERE o.id = ${token.tokenId} AND o.received_at IS DISTINCT FROM latest.ts
    `);
  }
  return { filled, inserted };
});
console.log(
  `\n${TAG} filled ${written.filled} blank sides, inserted ${written.inserted} transfers`,
);
process.exit(0);
