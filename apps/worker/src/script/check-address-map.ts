/**
 * Checks `address_map` against the old chain, independently of how the map was built (openspec
 * `base-chain-migration`).
 *
 * An objekt received before the chain move and not moved since sits under its entry's Base
 * address in the indexer, and the Abstract contract still names the wallet that held it. So for
 * each entry the script takes a few such objekts of its Base address, reads `ownerOf` on Abstract
 * through Multicall3 `aggregate3` at one pinned block, and expects the entry's Abstract address.
 * Any other owner is listed: an owner with another entry onto the same Base address (shared), one
 * mapped elsewhere (mismatch), one with no entry (unmapped). The rule is `lib/map-check.ts`.
 *
 * That proves the rewrite was faithful and that no wallet holds two accounts' objekts. It cannot
 * tell a wrong pair from a right one, since the indexer's owner was itself written through the
 * map, and it cannot check an entry whose Base address holds no objekt from before the move.
 *
 * `--receipts` tests the pairs. Every re-mint the indexer read was compared with the map as it
 * arrived: one that landed in the mapped wallet wrote nothing, and one that landed elsewhere was
 * recorded as a transfer from the wallet the indexer had the objekt under. So the script takes
 * transfers since the move, reads each transaction's receipt on Base, and keeps the ones that are
 * mints on chain. For each it reads the token's Abstract owner and expects that owner's entry to
 * name the wallet Cosmo minted to. A differing owner is listed with its tokens: one token can be
 * a transfer made on Abstract after Cosmo's snapshot, several to one other wallet are a wrong
 * entry.
 *
 * Plain reads only, and it refuses to start unless the indexer connection is read-only:
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/check-address-map.ts
 *
 * Flags: `--entries <n>` (default 20,000, a stable pseudo-random sample; `--seed <text>` picks
 * another), `--all` (every entry), `--per-entry <n>` (objekts per entry, default 3), `--before
 * <iso time>` (objekts received before it, default 2026-12-06T00:00:00Z, a day before the move),
 * `--rpc <url>` (repeatable; default Abstract's public endpoint), `--block <n>` (default the
 * head), `--per-call <n>` (500), `--concurrency <n>` (2), `--report <file>` (every listed token
 * as TSV; write it under `tmp/`, which git ignores, and delete it after: it pairs wallets).
 * With `--receipts`: `--transfers <n>` (default 5,000, sampled the same way; `--all` reads every
 * one), `--since <iso time>` (default 2026-11-26T00:00:00Z, the day of
 * Cosmo's first Base block; an Abstract transfer after it has no Base receipt and is counted so), `--base-rpc <url>` (repeatable; else
 * `BASE_RPC_URL`, a comma list; else three public Base endpoints), `--base-concurrency <n>` (4).
 */
import { parseArgs } from "node:util";

import { indexer } from "@repo/db/indexer";
import { Addresses } from "@repo/lib";
import { sql } from "drizzle-orm";

import {
  type ReceiptLog,
  type RemintVerdict,
  type Verdict,
  judgeEntry,
  judgeRemint,
  judgeToken,
  mintedTo,
} from "@/lib/map-check";
import { decodeOwnerOf, encodeOwnerOf } from "@/lib/owner-of";
import { MULTICALL3 } from "@/lib/transferability-check";

// the objekt contract Cosmo used on Abstract until December 2026
const ABSTRACT_OBJEKT = "0x99bb83ae9bb0c0a6be865cacf67760947f91cb70";
const ABSTRACT_CHAIN_ID = "0xab5";
const PUBLIC_RPCS = ["https://api.mainnet.abs.xyz"];
const BASE_CHAIN_ID = "0x2105";
const PUBLIC_BASE_RPCS = [
  "https://base-rpc.publicnode.com",
  "https://base.drpc.org",
  "https://mainnet.base.org",
];
const ATTEMPTS = 12;
const LISTED = 30;
const RESERVED = new Set<string>([Addresses.SPIN, Addresses.NULL]);

const { values: args } = parseArgs({
  options: {
    entries: { type: "string", default: "20000" },
    all: { type: "boolean", default: false },
    seed: { type: "string", default: "" },
    "per-entry": { type: "string", default: "3" },
    before: { type: "string", default: "2026-12-06T00:00:00Z" },
    rpc: { type: "string", multiple: true },
    block: { type: "string" },
    "per-call": { type: "string", default: "500" },
    concurrency: { type: "string", default: "2" },
    report: { type: "string" },
    receipts: { type: "boolean", default: false },
    transfers: { type: "string", default: "5000" },
    since: { type: "string", default: "2026-11-26T00:00:00Z" },
    "base-rpc": { type: "string", multiple: true },
    "base-concurrency": { type: "string", default: "4" },
  },
  strict: true,
});

function fail(message: string): never {
  console.error(`[check-address-map] ${message}`);
  process.exit(1);
}

function positive(name: string, value: string) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) fail(`--${name} must be a positive integer`);
  return n;
}

const ENTRIES = positive("entries", args.entries);
const PER_ENTRY = positive("per-entry", args["per-entry"]);
const PER_CALL = positive("per-call", args["per-call"]);
const CONCURRENCY = positive("concurrency", args.concurrency);
const BEFORE = new Date(args.before);
if (Number.isNaN(BEFORE.getTime())) fail("--before must be an ISO time");
const RPCS = args.rpc && args.rpc.length > 0 ? args.rpc : PUBLIC_RPCS;
const TRANSFERS = positive("transfers", args.transfers);
const BASE_CONCURRENCY = positive("base-concurrency", args["base-concurrency"]);
const SINCE = new Date(args.since);
if (Number.isNaN(SINCE.getTime())) fail("--since must be an ISO time");
const BASE_RPCS =
  args["base-rpc"] && args["base-rpc"].length > 0
    ? args["base-rpc"]
    : process.env.BASE_RPC_URL
      ? process.env.BASE_RPC_URL.split(",").map((url) => url.trim())
      : PUBLIC_BASE_RPCS;

const { rows: mode } = await indexer.execute<{ transaction_read_only: string }>(
  sql`show transaction_read_only`,
);
if (mode[0]?.transaction_read_only !== "on") {
  fail("needs a read-only connection: pass PGOPTIONS='-c default_transaction_read_only=on'");
}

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
async function callOn<T>(urls: readonly string[], method: string, params: unknown[]): Promise<T> {
  let lastError: unknown;
  // a random first endpoint spreads concurrent calls over all of them
  const first = Math.floor(Math.random() * urls.length);
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (attempt > 0) await Bun.sleep(500 * attempt);
    try {
      return await rpc<T>(urls[(first + attempt) % urls.length]!, method, params);
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}
const call = <T>(method: string, params: unknown[]) => callOn<T>(RPCS, method, params);

/** Fails on an endpoint of another chain; one that does not answer is left out with a note. */
async function requireChain(urls: string[], chainId: string, name: string) {
  const silent: string[] = [];
  for (const url of urls) {
    const answer = await rpc<string>(url, "eth_chainId", []).catch(() => null);
    if (answer === null) silent.push(url);
    else if (answer !== chainId) fail(`${new URL(url).host} is chain ${answer}, not ${name}`);
  }
  for (const url of silent) {
    console.log(`[check-address-map] ${new URL(url).host} did not answer; left out`);
    urls.splice(urls.indexOf(url), 1);
  }
  if (urls.length === 0) fail(`no ${name} endpoint answered`);
}
await requireChain(RPCS, ABSTRACT_CHAIN_ID, "Abstract");

const block = args.block ? BigInt(args.block) : BigInt(await call<string>("eth_blockNumber", []));
const blockTag = `0x${block.toString(16)}`;

/** `ownerOf` on Abstract at the pinned block, per token. */
async function abstractOwners(tokens: readonly string[]) {
  const owners = new Map<string, string | null>();
  const batches: string[][] = [];
  for (let i = 0; i < tokens.length; i += PER_CALL) batches.push(tokens.slice(i, i + PER_CALL));
  let next = 0;
  let done = 0;
  const started = Date.now();
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < batches.length) {
        const ids = batches[next++]!;
        const data = encodeOwnerOf(ABSTRACT_OBJEKT, ids);
        const result = await call<string>("eth_call", [{ to: MULTICALL3, data }, blockTag]);
        const decoded = decodeOwnerOf(result, ids.length);
        for (const [i, id] of ids.entries()) owners.set(id, decoded[i]!);
        done += 1;
        if (done % 200 === 0) {
          const minutes = ((Date.now() - started) / 60_000).toFixed(1);
          console.log(`[check-address-map] ${done}/${batches.length} requests, ${minutes} min`);
        }
      }
    }),
  );
  return owners;
}

/** The Base address of each given Abstract address that has an entry. */
async function entriesOf(addresses: readonly string[]) {
  const baseOf = new Map<string, string>();
  for (let i = 0; i < addresses.length; i += 5000) {
    const { rows: found } = await indexer.execute<{ abstract: string; base: string }>(sql`
      SELECT abstract_address AS abstract, base_address AS base FROM address_map
      WHERE abstract_address IN (${sql.join(
        addresses.slice(i, i + 5000).map((address) => sql`${address}`),
        sql`, `,
      )})
    `);
    for (const row of found) baseOf.set(row.abstract, row.base);
  }
  return baseOf;
}

const line = (label: string, value: number | string) =>
  console.log(`  ${label.padEnd(44)} ${value}`);

if (args.receipts) {
  await checkReceipts();
  console.log("\nread only: nothing written");
  process.exit(0);
}

async function checkReceipts() {
  await requireChain(BASE_RPCS, BASE_CHAIN_ID, "Base");
  type Sent = { hash: string; token: string; from: string; to: string };
  const { rows: sent } = await indexer.execute<Sent>(sql`
    SELECT hash, token_id AS token, "from", "to" FROM transfer
    WHERE "timestamp" >= ${SINCE.toISOString()}::timestamptz
      AND "from" NOT IN (${Addresses.SPIN}, ${Addresses.NULL})
      AND "to" <> ${Addresses.SPIN}
    ORDER BY md5(id::text || ${args.seed})
    LIMIT ${args.all ? null : TRANSFERS}
  `);
  const hashes = [...new Set(sent.map((row) => row.hash))];
  console.log(
    `[check-address-map] ${sent.length} transfers since ${SINCE.toISOString()} in ${hashes.length} ` +
      `transactions; receipts over ${BASE_RPCS.map((url) => new URL(url).host).join(", ")}; ` +
      `Abstract block ${block}`,
  );

  // only the objekt contract's logs are kept: a batch mint's receipt is large
  const logsOf = new Map<string, ReceiptLog[] | null>();
  let next = 0;
  let done = 0;
  const started = Date.now();
  await Promise.all(
    Array.from({ length: BASE_CONCURRENCY }, async () => {
      while (next < hashes.length) {
        const hash = hashes[next++]!;
        const receipt = await callOn<{ logs: ReceiptLog[] } | null>(
          BASE_RPCS,
          "eth_getTransactionReceipt",
          [hash],
        ).catch(() => null);
        logsOf.set(
          hash,
          receipt
            ? receipt.logs
                .filter((log) => log.address.toLowerCase() === Addresses.OBJEKT)
                .map((log) => ({ address: log.address, topics: log.topics }))
            : null,
        );
        done += 1;
        if (done % 1000 === 0) {
          const minutes = ((Date.now() - started) / 60_000).toFixed(1);
          console.log(`[check-address-map] ${done}/${hashes.length} receipts, ${minutes} min`);
        }
      }
    }),
  );

  let noReceipt = 0;
  let plain = 0;
  const remints: (Sent & { receiver: string })[] = [];
  for (const row of sent) {
    const logs = logsOf.get(row.hash);
    if (!logs) {
      noReceipt += 1;
      continue;
    }
    const receiver = mintedTo(logs, Addresses.OBJEKT, row.token);
    if (receiver === null) plain += 1;
    else remints.push({ ...row, receiver });
  }

  const owners = await abstractOwners([...new Set(remints.map((row) => row.token))]);
  const baseOf = await entriesOf([
    ...new Set(remints.flatMap((row) => owners.get(row.token) ?? [])),
  ]);
  const tally = new Map<RemintVerdict, number>();
  type Differing = Sent & { receiver: string; owner: string; verdict: RemintVerdict };
  const differing: Differing[] = [];
  for (const row of remints) {
    const owner = owners.get(row.token) ?? null;
    const verdict = judgeRemint({ chainOwner: owner, receiver: row.receiver }, baseOf, RESERVED);
    tally.set(verdict, (tally.get(verdict) ?? 0) + 1);
    if (verdict === "pair-differs" || verdict === "unmapped") {
      differing.push({ ...row, owner: owner!, verdict });
    }
  }

  console.log("\nTransfers");
  line("an ordinary transfer on Base", plain);
  line("a mint on Base (a re-mint that landed away)", remints.length);
  line("no receipt (an Abstract transfer, or the call failed)", noReceipt);
  console.log("\nRe-mints that landed away from the indexer's owner");
  line("the Abstract owner's entry names the receiver", tally.get("pair-confirmed") ?? 0);
  line("its entry names another wallet", tally.get("pair-differs") ?? 0);
  line("it has no entry", tally.get("unmapped") ?? 0);
  line("it is the spin or null address", tally.get("reserved") ?? 0);
  line("Abstract owner not read", tally.get("unread") ?? 0);

  // one line per Abstract owner and receiver: several tokens to one other wallet is a wrong entry
  const groups = new Map<string, { owner: string; receiver: string; tokens: string[] }>();
  for (const row of differing) {
    const key = `${row.owner} ${row.receiver}`;
    const group = groups.get(key) ?? { owner: row.owner, receiver: row.receiver, tokens: [] };
    group.tokens.push(row.token);
    groups.set(key, group);
  }
  const ranked = [...groups.values()].toSorted((a, b) => b.tokens.length - a.tokens.length);
  if (ranked.length > 0) {
    console.log(
      `\nAbstract owners whose entry differs (first ${Math.min(LISTED, ranked.length)} of ${ranked.length})`,
    );
    console.log("  objekts  Abstract owner → its entry's Base   minted to");
    for (const group of ranked.slice(0, LISTED)) {
      console.log(
        `  ${String(group.tokens.length).padStart(7)}  ${group.owner} → ${baseOf.get(group.owner) ?? "none"}   ${group.receiver}`,
      );
    }
    console.log("");
    line(
      "owners with 3 or more objekts differing",
      ranked.filter((group) => group.tokens.length >= 3).length,
    );
  }
  if (args.report) {
    const header =
      "verdict\ttoken\tabstract_owner\towner_base\tminted_to\tindexer_had_it_under\thash\n";
    const body = differing
      .map((row) =>
        [
          row.verdict,
          row.token,
          row.owner,
          baseOf.get(row.owner) ?? "",
          row.receiver,
          row.from,
          row.hash,
        ].join("\t"),
      )
      .join("\n");
    await Bun.write(args.report, `${header}${body}\n`);
    console.log(`\nreport: ${args.report} (${differing.length} rows)`);
  }
}

type Row = { abstract: string; base: string; source: string; token: string | null };
// the newest objekts received before the move, through idx_objekt_owner_received_id
const { rows } = await indexer.execute<Row>(sql`
  WITH picked AS (
    SELECT abstract_address, base_address, source FROM address_map
    WHERE abstract_address NOT IN (${Addresses.SPIN}, ${Addresses.NULL})
      AND base_address NOT IN (${Addresses.SPIN}, ${Addresses.NULL})
    ORDER BY md5(abstract_address || ${args.seed})
    LIMIT ${args.all ? null : ENTRIES}
  )
  SELECT p.abstract_address AS abstract, p.base_address AS base, p.source, o.id AS token
  FROM picked p
  LEFT JOIN LATERAL (
    SELECT id FROM objekt
    WHERE owner = p.base_address AND received_at < ${BEFORE.toISOString()}::timestamptz
    ORDER BY received_at DESC, id DESC
    LIMIT ${PER_ENTRY}
  ) o ON true
`);

const entries = new Map<string, { base: string; source: string; tokens: string[] }>();
for (const row of rows) {
  const entry = entries.get(row.abstract) ?? { base: row.base, source: row.source, tokens: [] };
  if (row.token !== null) entry.tokens.push(row.token);
  entries.set(row.abstract, entry);
}
const tokens = [...new Set([...entries.values()].flatMap((entry) => entry.tokens))];
console.log(
  `[check-address-map] ${entries.size} entries, ${tokens.length} objekts received before ` +
    `${BEFORE.toISOString()}; Abstract block ${block} over ${RPCS.map((url) => new URL(url).host).join(", ")}`,
);

const chainOwner = await abstractOwners(tokens);

// the entries of every owner the chain named that is not its entry's own Abstract address
const others = new Set<string>();
for (const [abstract, entry] of entries) {
  for (const token of entry.tokens) {
    const owner = chainOwner.get(token);
    if (owner && owner !== abstract) others.add(owner);
  }
}
const baseOf = await entriesOf([...others]);

type Listed = { verdict: Verdict; token: string; abstract: string; base: string; owner: string };
const tokenTally = new Map<Verdict, number>();
const entryTally = new Map<string, { confirmed: number; wrong: number; unchecked: number }>();
const listed: Listed[] = [];
let withoutObjekts = 0;
for (const [abstract, entry] of entries) {
  if (entry.tokens.length === 0) withoutObjekts += 1;
  const verdicts = entry.tokens.map((token) => {
    const owner = chainOwner.get(token) ?? null;
    const verdict = judgeToken({ abstract, base: entry.base, chainOwner: owner }, baseOf, RESERVED);
    tokenTally.set(verdict, (tokenTally.get(verdict) ?? 0) + 1);
    if (verdict === "shared" || verdict === "mismatch" || verdict === "unmapped") {
      listed.push({ verdict, token, abstract, base: entry.base, owner: owner! });
    }
    return verdict;
  });
  const bySource = entryTally.get(entry.source) ?? { confirmed: 0, wrong: 0, unchecked: 0 };
  bySource[judgeEntry(verdicts)] += 1;
  entryTally.set(entry.source, bySource);
}

console.log("\nObjekts");
line("Abstract owner is the entry's own address", tokenTally.get("match") ?? 0);
line("shared (owner has an entry onto this wallet)", tokenTally.get("shared") ?? 0);
line("mismatch (owner is mapped to another wallet)", tokenTally.get("mismatch") ?? 0);
line("unmapped (owner has no entry)", tokenTally.get("unmapped") ?? 0);
line("owner is the spin or null address", tokenTally.get("reserved") ?? 0);
line("not read (call failed or token gone)", tokenTally.get("unread") ?? 0);

console.log("\nEntries by source                confirmed      wrong  unchecked");
for (const [source, tally] of [...entryTally].toSorted(([a], [b]) => a.localeCompare(b))) {
  console.log(
    `  ${source.padEnd(28)} ${String(tally.confirmed).padStart(11)} ${String(tally.wrong).padStart(10)} ${String(tally.unchecked).padStart(10)}`,
  );
}
console.log("");
line("unchecked for having no objekt from before", withoutObjekts);

if (listed.length > 0) {
  console.log(`\nListed objekts (first ${Math.min(LISTED, listed.length)} of ${listed.length})`);
  console.log("  verdict   token     entry (Abstract → Base)   Abstract owner → its Base");
  for (const item of listed.slice(0, LISTED)) {
    console.log(
      `  ${item.verdict.padEnd(9)} ${item.token.padEnd(9)} ${item.abstract} → ${item.base}   ` +
        `${item.owner} → ${baseOf.get(item.owner) ?? "none"}`,
    );
  }
}
if (args.report) {
  const header = "verdict\ttoken\tentry_abstract\tentry_base\tabstract_owner\towner_base\n";
  const body = listed
    .map((item) =>
      [
        item.verdict,
        item.token,
        item.abstract,
        item.base,
        item.owner,
        baseOf.get(item.owner) ?? "",
      ].join("\t"),
    )
    .join("\n");
  await Bun.write(args.report, `${header}${body}\n`);
  console.log(`\nreport: ${args.report} (${listed.length} rows)`);
}
console.log("\nread only: nothing written");
process.exit(0);
