/**
 * Builds the address map (Abstract wallet → Base wallet) from the December 2026 re-mint, checked
 * against nickname pairs (openspec `base-chain-migration`, design Decision 5).
 *
 * 1. Every owner in the indexer but the spin and null addresses, with its smallest and largest
 *    token id.
 * 2. `ownerOf` of those tokens on Base through Multicall3 `aggregate3`, all at one pinned block.
 * 3. Both tokens in one Base wallet → entry (also when only one of them is on Base, counted
 *    apart). In two wallets and exactly one is no other wallet's new wallet → that one, listed as
 *    resolved. Otherwise no entry, listed as ambiguous.
 * 4. With `--nickname-pairs`, a nickname at address A in the pre-freeze dump and at address B in
 *    `user_address` now pairs A → B: it fills a wallet that held no objekts, and a disagreement
 *    with step 3 removes that entry and is listed. Wallets that hold objekts are never filled.
 * 5. Lists every Base wallet more than one Abstract wallet maps to, and how linked profiles in
 *    `user_address` are covered.
 *
 * A dry run by default, with plain reads only, and it refuses to start unless both connections
 * are read-only. `--apply` inserts the entries into the indexer's `address_map` with
 * `ON CONFLICT DO NOTHING` (sources `objekt` and `nickname`), so an entry already there, whatever
 * its source, is kept; a stored entry that disagrees is listed.
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/build-address-map.ts --nickname-pairs tmp/nickname-pairs.tsv
 *   bun run --env-file=../../.env src/script/build-address-map.ts --nickname-pairs tmp/nickname-pairs.tsv --apply
 *
 * Flags: `--rpc <url>` (repeatable; else `BASE_RPC_URL`, a comma list; else three public Base
 * endpoints), `--block <n>` (default the head minus 600 blocks), `--per-call <n>` (800),
 * `--concurrency <n>` (4), `--report <file>` (every listed wallet as TSV, for the owner; write it
 * under a `tmp/` folder, which git ignores, and delete it after the run: it pairs wallets).
 *
 * The nickname-pair file is `address<TAB>nickname` per line, the address lowercased. Extract it
 * once from the owner's custom-format dump of 2026-12-07 01:12 UTC, from `apps/worker` (any `tmp/`
 * folder is gitignored; delete the file once `apply-address-map --app` is verified):
 *
 *   mkdir -p tmp && gzip -dc <dump.sql.gz> | pg_restore -a -t user_address -f - | awk -F'\t' '
 *     /^COPY [^ ]*user_address \(/ { h = $0; sub(/^[^(]*\(/, "", h); sub(/\).*$/, "", h);
 *       n = split(h, c, ", "); for (i = 1; i <= n; i++) col[c[i]] = i; on = 1; next }
 *     on && /^\\\.$/ { on = 0; next }
 *     on && $col["nickname"] != "\\N" && $col["nickname"] != "" { print tolower($col["address"]) "\t" $col["nickname"] }
 *   ' > tmp/nickname-pairs.tsv
 *
 * The awk reads the column order from the COPY header (id, address, nickname, user_id,
 * linked_at, …) and drops rows whose nickname is `\N` (null) or empty (one row). Expect 729,281 lines. If
 * `pg_restore` refuses the piped archive (it cannot seek in a pipe), write
 * `gzip -dc <dump.sql.gz> > tmp/dump.custom` first, pass that file to `pg_restore` in place of
 * the pipe, and delete it afterwards.
 */
import { parseArgs } from "node:util";

import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { Addresses } from "@repo/lib";
import { sql } from "drizzle-orm";

import {
  type MapEntry,
  type OwnerSample,
  applyNicknamePairs,
  manyToOne,
  nicknamePairs,
  pairByObjekts,
  parseNicknamePairs,
} from "@/lib/address-pairing";
import { decodeOwnerOf, encodeOwnerOf } from "@/lib/owner-of";
import { MULTICALL3 } from "@/lib/transferability-check";

// the Base objekt contract; named here so the map can be built before `Addresses` moves to Base
const BASE_OBJEKT = "0xfff1b07ea8439d571c35dd36e942c66e3f63f56c";
const BASE_CHAIN_ID = "0x2105";
const PUBLIC_RPCS = [
  "https://base-rpc.publicnode.com",
  "https://base.drpc.org",
  "https://mainnet.base.org",
];
const ATTEMPTS = 12;
const SAMPLE = 20;
const RESERVED = new Set([Addresses.SPIN, Addresses.NULL]);

const { values: args } = parseArgs({
  options: {
    apply: { type: "boolean", default: false },
    "nickname-pairs": { type: "string" },
    rpc: { type: "string", multiple: true },
    block: { type: "string" },
    "per-call": { type: "string", default: "800" },
    concurrency: { type: "string", default: "4" },
    report: { type: "string" },
  },
  strict: true,
});

function fail(message: string): never {
  console.error(`[build-address-map] ${message}`);
  process.exit(1);
}

const APPLY = args.apply;
const PER_CALL = Number(args["per-call"]);
const CONCURRENCY = Number(args.concurrency);
if (!Number.isInteger(PER_CALL) || PER_CALL < 1) fail("--per-call must be a positive integer");
if (!Number.isInteger(CONCURRENCY) || CONCURRENCY < 1) {
  fail("--concurrency must be a positive integer");
}
const RPCS =
  args.rpc && args.rpc.length > 0
    ? args.rpc
    : process.env.BASE_RPC_URL
      ? process.env.BASE_RPC_URL.split(",").map((url) => url.trim())
      : PUBLIC_RPCS;

async function readOnly(handle: typeof db | typeof indexer) {
  const { rows } = await handle.execute<{ transaction_read_only: string }>(
    sql`show transaction_read_only`,
  );
  return rows[0]?.transaction_read_only === "on";
}

if (!APPLY && !((await readOnly(indexer)) && (await readOnly(db)))) {
  fail(
    "a dry run needs read-only connections: pass PGOPTIONS='-c default_transaction_read_only=on'",
  );
}
if (APPLY && (await readOnly(indexer))) fail("--apply needs a writable indexer connection");

async function rpc<T>(url: string, method: string, params: unknown[]): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = (await response.json()) as { result?: T; error?: { message: string } };
  if (body.error) throw new Error(body.error.message);
  if (body.result === undefined) throw new Error("no result");
  return body.result;
}

/** Tries each endpoint in turn, backing off, and gives up only after ATTEMPTS failures. */
async function call<T>(method: string, params: unknown[]): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (attempt > 0) await Bun.sleep(500 * attempt);
    try {
      return await rpc<T>(RPCS[attempt % RPCS.length]!, method, params);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}

for (const url of RPCS) {
  const chainId = await rpc<string>(url, "eth_chainId", []).catch((error: unknown) =>
    fail(`${new URL(url).host} did not answer eth_chainId: ${String(error)}`),
  );
  if (chainId !== BASE_CHAIN_ID) fail(`${new URL(url).host} is chain ${chainId}, not Base`);
}

const block = args.block
  ? BigInt(args.block)
  : BigInt(await call<string>("eth_blockNumber", [])) - 600n;
const blockTag = `0x${block.toString(16)}`;
console.log(
  `[build-address-map] ${APPLY ? "APPLY" : "dry run"}: Base block ${block} over ` +
    `${RPCS.map((url) => new URL(url).host).join(", ")}, ${PER_CALL} calls per request`,
);

const { rows: ownerRows } = await indexer.execute<{ owner: string; low: string; high: string }>(sql`
  SELECT lower(owner) AS owner, min(id::bigint)::text AS low, max(id::bigint)::text AS high
  FROM objekt WHERE owner NOT IN (${Addresses.SPIN}, ${Addresses.NULL})
  GROUP BY lower(owner)
`);
console.log(`[build-address-map] ${ownerRows.length} owners in the indexer`);

const tokens = [...new Set(ownerRows.flatMap((row) => [row.low, row.high]))];
const baseOwner = new Map<string, string | null>();
const batches: string[][] = [];
for (let i = 0; i < tokens.length; i += PER_CALL) batches.push(tokens.slice(i, i + PER_CALL));
let next = 0;
let done = 0;
const started = Date.now();
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (next < batches.length) {
      const ids = batches[next++]!;
      const data = encodeOwnerOf(BASE_OBJEKT, ids);
      const result = await call<string>("eth_call", [{ to: MULTICALL3, data }, blockTag]);
      const owners = decodeOwnerOf(result, ids.length);
      for (const [i, id] of ids.entries()) baseOwner.set(id, owners[i]!);
      done += 1;
      if (done % 200 === 0) {
        const minutes = ((Date.now() - started) / 60_000).toFixed(1);
        console.log(`[build-address-map] ${done}/${batches.length} requests, ${minutes} min`);
      }
    }
  }),
);

const samples: OwnerSample[] = ownerRows.map((row) => ({
  owner: row.owner,
  low: baseOwner.get(row.low) ?? null,
  high: baseOwner.get(row.high) ?? null,
}));
const holders = new Set(ownerRows.map((row) => row.owner));
const pairing = pairByObjekts(samples, RESERVED);
const objektEntries = pairing.entries.size;

const { rows: profiles } = await db.execute<{
  address: string;
  nickname: string | null;
  linked: boolean;
}>(sql`
  SELECT lower(address::text) AS address, nickname::text AS nickname, user_id IS NOT NULL AS linked
  FROM user_address
`);

let nickname: ReturnType<typeof applyNicknamePairs> | null = null;
let pairsInfo: ReturnType<typeof nicknamePairs> | null = null;
if (args["nickname-pairs"]) {
  const file = Bun.file(args["nickname-pairs"]);
  if (!(await file.exists())) fail(`${args["nickname-pairs"]} does not exist`);
  const { rows: before, bad } = parseNicknamePairs(await file.text());
  if (bad.length > 0) {
    fail(`${bad.length} unreadable lines in the nickname-pair file, first at ${bad[0]}`);
  }
  const now = profiles.flatMap((p) =>
    p.nickname === null ? [] : [[p.address, p.nickname] as const],
  );
  pairsInfo = nicknamePairs(before, now);
  nickname = applyNicknamePairs(pairing.entries, pairsInfo.pairs, holders, RESERVED);
  console.log(`[build-address-map] ${before.length} pre-freeze nicknames read`);
}

const entries: Map<string, MapEntry> = pairing.entries;
const shared = manyToOne(entries);

type StoredEntry = { abstract_address: string; base_address: string; source: string };
const { rows: tableRows } = await indexer.execute<{ present: boolean }>(
  sql`SELECT to_regclass('public.address_map') IS NOT NULL AS present`,
);
const tablePresent = tableRows[0]?.present === true;
if (!tablePresent && args.apply) fail("address_map does not exist: apply its indexer migration");
if (!tablePresent) console.log("[build-address-map] address_map does not exist yet, read as empty");
// the dry run runs before the table's migration, to size the map
const stored = tablePresent
  ? (
      await indexer.execute<StoredEntry>(
        sql`SELECT abstract_address, base_address, source FROM address_map`,
      )
    ).rows
  : [];
const storedMap = new Map(stored.map((row) => [row.abstract_address, row]));
const storedDiffers = [...entries].filter(([owner, { base }]) => {
  const row = storedMap.get(owner);
  return row !== undefined && row.base_address !== base;
});
const fresh = [...entries].filter(([owner]) => !storedMap.has(owner));

const mappedBases = new Set([...entries.values()].map((entry) => entry.base));
const profileAt = new Map(profiles.map((p) => [p.address, p]));
let linked = 0;
let linkedMapped = 0;
let linkedHolderUnmapped = 0;
let linkedEmptyUnmapped = 0;
let profilesMapped = 0;
let splitProfiles = 0;
for (const p of profiles) {
  const entry = entries.get(p.address);
  if (entry) {
    profilesMapped += 1;
    if (profileAt.has(entry.base)) splitProfiles += 1;
  }
  if (!p.linked) continue;
  linked += 1;
  if (entry) linkedMapped += 1;
  else if (holders.has(p.address)) linkedHolderUnmapped += 1;
  else if (!mappedBases.has(p.address)) linkedEmptyUnmapped += 1;
}

const sample = <T>(items: readonly T[], show: (item: T) => string) =>
  items.length === 0
    ? ""
    : `\n    ${items.slice(0, SAMPLE).map(show).join("\n    ")}${items.length > SAMPLE ? "\n    …" : ""}`;

console.log(`
Objekt pairs (Base block ${block})
  owners                                   ${samples.length}
  both tokens in one Base wallet           ${pairing.agreed}
  only one of the two tokens on Base       ${pairing.onlyOneOnBase}
  resolved (other side another's wallet)   ${pairing.resolved.length}${sample(pairing.resolved, (r) => `${r.owner} → ${r.chosen} (not ${r.other})`)}
  ambiguous, no entry                      ${pairing.ambiguous.length}${sample(pairing.ambiguous, (r) => `${r.owner}: ${r.low} or ${r.high}`)}
  nothing on Base, no entry                ${pairing.nothingOnBase.length}
  rejected candidates (spin, null, self)   ${pairing.rejected.length}${sample(pairing.rejected, (r) => `${r.owner} → ${r.base} (${r.reason})`)}
  objekt entries                           ${objektEntries}`);

if (nickname && pairsInfo) {
  console.log(`
Nickname pairs
  pairs (nickname now at another address)  ${pairsInfo.pairs.size}
  ambiguous before / now, gone              ${pairsInfo.ambiguousBefore} / ${pairsInfo.ambiguousNow}, ${pairsInfo.gone}
  agree with the objekt pair               ${nickname.agreed}
  DISAGREE, entry removed                  ${nickname.disagreements.length}${sample(nickname.disagreements, (d) => `${d.owner}: objekts ${d.objekt}, nickname ${d.nickname}`)}
  filled (wallet held no objekts)          ${nickname.filled}
  holder with no objekt entry, not filled  ${nickname.holderWithoutEntry.length}
  target is a holder or reserved, skipped  ${nickname.unusableTarget.length}${sample(nickname.unusableTarget, (u) => `${u.owner} → ${u.nickname}`)}`);
} else {
  console.log("\nNickname pairs: none given (--nickname-pairs)");
}

console.log(`
Map
  entries                                  ${entries.size} (objekt ${[...entries.values()].filter((e) => e.source === "objekt").length}, nickname ${[...entries.values()].filter((e) => e.source === "nickname").length})
  Base wallets with two or more sources    ${shared.length}${sample(shared, (s) => `${s.base} ← ${s.owners.join(", ")}`)}
  already in address_map                   ${entries.size - fresh.length} (of ${stored.length} stored)
  stored with another Base address         ${storedDiffers.length}${sample(storedDiffers, ([owner, { base }]) => `${owner}: stored ${storedMap.get(owner)!.base_address} (${storedMap.get(owner)!.source}), built ${base}`)}
  new entries                              ${fresh.length}

user_address (app)
  rows at a mapped address                 ${profilesMapped}, of which ${splitProfiles} also have a row at the Base address (merged by apply-address-map --app)
  linked rows                              ${linked}
    mapped                                 ${linkedMapped}
    unmapped, held objekts                 ${linkedHolderUnmapped}
    unmapped, no objekts                   ${linkedEmptyUnmapped}`);

if (args.report) {
  const lines = [
    ...pairing.resolved.map((r) => `resolved\t${r.owner}\t${r.chosen}\t${r.other}`),
    ...pairing.ambiguous.map((r) => `ambiguous\t${r.owner}\t${r.low}\t${r.high}`),
    ...(nickname?.disagreements ?? []).map(
      (d) => `nickname-disagrees\t${d.owner}\t${d.objekt}\t${d.nickname}`,
    ),
    ...shared.map((s) => `many-to-one\t${s.base}\t${s.owners.join(",")}`),
    ...storedDiffers.map(
      ([owner, { base }]) =>
        `stored-differs\t${owner}\t${storedMap.get(owner)!.base_address}\t${base}`,
    ),
  ];
  await Bun.write(args.report, `${lines.join("\n")}\n`);
  console.log(`\nreport: ${lines.length} lines in ${args.report}`);
}

if (!APPLY) {
  console.log("\ndry run: nothing written");
  process.exit(0);
}

const CHUNK = 5000;
const inserted = await indexer.transaction(async (tx) => {
  let count = 0;
  for (let i = 0; i < fresh.length; i += CHUNK) {
    const slice = fresh.slice(i, i + CHUNK);
    const { rows } = await tx.execute<{ abstract_address: string }>(sql`
      INSERT INTO address_map (abstract_address, base_address, source)
      SELECT * FROM unnest(
        ${sql.param(slice.map(([owner]) => owner))}::text[],
        ${sql.param(slice.map(([, entry]) => entry.base))}::text[],
        ${sql.param(slice.map(([, entry]) => entry.source))}::text[]
      )
      ON CONFLICT DO NOTHING
      RETURNING abstract_address
    `);
    count += rows.length;
  }
  return count;
});
console.log(`\ninserted ${inserted} entries into address_map`);
process.exit(0);
