/**
 * Restores the objekts the spin address held when Cosmo left Polygon and that were never re-minted
 * on Abstract: one objekt row each, held by the spin address, and its Polygon transfers. A token
 * already won on Base keeps its row and gains its Polygon history (openspec
 * `restore-polygon-spin-pool`).
 *
 * A dry run by default, with plain reads only: it refuses to start unless the connection is
 * read-only. `--apply` writes, one SERIALIZABLE transaction per page, and a second run changes
 * nothing.
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/restore-polygon-spin.ts
 *   OUT=tmp/polygon/restore.tsv bun run --env-file=../../.env src/script/restore-polygon-spin.ts --apply
 *
 * `--dir` (default `tmp/polygon`) holds the files `extract-polygon-spin.ts` writes; its header
 * names the two dumps, which are the only copy of this history. `--limit <n>` stops after n
 * tokens, `--after <token id>` resumes after one, `OUT=<file>` records each token's outcome and
 * must not exist. The dry run also lists the collections where a restored serial is above the
 * highest serial minted before the serial jobs' cutoff and later objekts exist: read them before
 * the apply.
 */
import { appendFileSync, createReadStream, existsSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";

import { indexer } from "@repo/db/indexer";
import { objekts, transfers } from "@repo/db/indexer/schema";
import { Addresses } from "@repo/lib";
import { V1_CUTOFF_MS } from "@repo/lib/serial";
import { and, eq, sql } from "drizzle-orm";

import {
  type AddressStep,
  type ExistingObjekt,
  type ExistingTransfer,
  type PoolObjekt,
  type SourceTransfer,
  currentSlug,
  mapAddress,
  parseMapLine,
  parseObjektLine,
  parseTransferLine,
  planToken,
} from "@/lib/polygon-spin-restore";
import { isSerializationFailure } from "@/lib/transferability-check";

const TAG = "[restore-polygon-spin]";
const PAGE = 2000;
const INSERT_CHUNK = 1000;
const WRITE_ATTEMPTS = 5;
const PAUSE_MS = Number(process.env.PAUSE_MS ?? 200);
const SAMPLE = 20;

const { values: args } = parseArgs({
  options: {
    dir: { type: "string", default: "tmp/polygon" },
    apply: { type: "boolean", default: false },
    after: { type: "string" },
    limit: { type: "string" },
  },
  strict: true,
});
const APPLY = args.apply;
const OUT = process.env.OUT;
const LIMIT = args.limit ? Number(args.limit) : Number.POSITIVE_INFINITY;

function fail(message: string): never {
  console.error(`${TAG} refused: ${message}`);
  process.exit(1);
}

if (OUT && existsSync(OUT)) fail(`${OUT} exists: pick a new OUT file`);
if (APPLY && !OUT) fail("--apply needs OUT=<file>, the record of what it wrote");

const { rows: mode } = await indexer.execute<{ transaction_read_only: string }>(
  sql`SELECT current_setting('transaction_read_only') AS transaction_read_only`,
);
if (!APPLY && mode[0]?.transaction_read_only !== "on") {
  fail(
    "a dry run needs a read-only connection: pass PGOPTIONS='-c default_transaction_read_only=on'",
  );
}
if (APPLY && mode[0]?.transaction_read_only === "on") fail("--apply needs a writable connection");

async function readLines<T>(
  file: string,
  parse: (line: string) => T | null,
  onRow: (row: T) => void,
) {
  const path = `${args.dir}/${file}`;
  if (!existsSync(path)) fail(`${path} does not exist: run extract-polygon-spin.ts first`);
  let bad = 0;
  for await (const line of createInterface({
    input: createReadStream(path),
    crlfDelay: Infinity,
  })) {
    if (line === "") continue;
    const row = parse(line);
    if (row) onRow(row);
    else bad += 1;
  }
  if (bad > 0) fail(`${bad} unreadable lines in ${path}`);
}

const pool = new Map<string, PoolObjekt>();
const history = new Map<string, SourceTransfer[]>();
const abstractOf = new Map<string, string>();
const disagreements = new Map<string, string>();
await readLines("objekts.tsv", parseObjektLine, (row) => pool.set(row.id, row));
await readLines("transfers.tsv", parseTransferLine, (row) => {
  const rows = history.get(row.tokenId);
  if (rows) rows.push(row);
  else history.set(row.tokenId, [row]);
});
await readLines("map2025.tsv", parseMapLine, ([polygon, abstract]) =>
  abstractOf.set(polygon, abstract),
);
await readLines(
  "disagree.tsv",
  (line) => line.split("\t"),
  ([id, reason]) => disagreements.set(id!, reason ?? "unknown"),
);

const baseOf = new Map(
  (
    await indexer.execute<{ abstract_address: string; base_address: string }>(
      sql`SELECT abstract_address, base_address FROM address_map`,
    )
  ).rows.map((row) => [row.abstract_address, row.base_address] as const),
);
const collectionOf = new Map(
  (
    await indexer.execute<{ slug: string; id: string }>(sql`SELECT slug, id FROM collection`)
  ).rows.map((row) => [row.slug, row.id] as const),
);

console.log(
  `${TAG} ${APPLY ? "APPLY" : "dry run"}: ${pool.size} pool objekts, ` +
    `${[...history.values()].reduce((n, rows) => n + rows.length, 0)} transfers, ` +
    `${abstractOf.size} Polygon wallets, ${baseOf.size} address_map entries`,
);

const steps: Record<AddressStep, number> = { fixed: 0, base: 0, abstract: 0, polygon: 0 };
const mapSide = (polygon: string) => {
  const mapped = mapAddress(polygon, abstractOf, baseOf);
  steps[mapped.step] += 1;
  return mapped.address;
};

if (OUT) writeFileSync(OUT, "# token id\toutcome\tdetail\n");
const record = (id: string, outcome: string, detail = "") => {
  if (OUT) appendFileSync(OUT, `${id}\t${outcome}\t${detail}\n`);
};

class Replan extends Error {}

async function planPage(ids: string[]) {
  const existing = new Map<string, ExistingObjekt>();
  const { rows } = await indexer.execute<ExistingObjekt & { id: string }>(sql`
    SELECT id, owner, serial, collection_id AS "collectionId",
      to_char(minted_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "mintedAt"
    FROM objekt WHERE id = ANY(${sql.param(ids)}::varchar[])
  `);
  for (const row of rows) existing.set(row.id, row);
  const existingTransfers = new Map<string, ExistingTransfer[]>();
  if (existing.size > 0) {
    const found = await indexer.execute<ExistingTransfer & { objekt_id: string }>(sql`
      SELECT objekt_id, id::text AS id, "from",
        to_char("timestamp" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') AS "timestamp"
      FROM transfer WHERE objekt_id = ANY(${sql.param([...existing.keys()])}::varchar[])
    `);
    for (const row of found.rows) {
      const list = existingTransfers.get(row.objekt_id) ?? [];
      list.push(row);
      existingTransfers.set(row.objekt_id, list);
    }
  }
  return ids.map((id) => {
    const objekt = pool.get(id)!;
    const plan = planToken(
      {
        objekt,
        transfers: history.get(id) ?? [],
        disagreement: disagreements.get(id),
        collectionId: collectionOf.get(currentSlug(objekt.slug)),
        existing: existing.get(id),
        existingTransfers: existingTransfers.get(id) ?? [],
      },
      mapSide,
    );
    return { id, plan, existing: existing.get(id) };
  });
}

type Planned = Awaited<ReturnType<typeof planPage>>;

async function writePage(planned: Planned) {
  await indexer.transaction(
    async (tx) => {
      const inserts = planned.flatMap(({ plan }) => (plan.kind === "insert" ? [plan.objekt] : []));
      for (let i = 0; i < inserts.length; i += INSERT_CHUNK) {
        const slice = inserts.slice(i, i + INSERT_CHUNK);
        const landed = await tx
          .insert(objekts)
          .values(slice)
          .onConflictDoNothing()
          .returning({ id: objekts.id });
        // an objekt won since the page was planned: plan the page again, as a join
        if (landed.length !== slice.length) throw new Replan();
      }
      const rows = planned.flatMap(({ plan }) =>
        plan.kind === "insert" || plan.kind === "join" ? plan.transfers : [],
      );
      for (let i = 0; i < rows.length; i += INSERT_CHUNK) {
        await tx
          .insert(transfers)
          .values(rows.slice(i, i + INSERT_CHUNK))
          .onConflictDoNothing();
      }
      for (const { id, plan } of planned) {
        if (plan.kind !== "join") continue;
        await tx.update(objekts).set({ mintedAt: plan.mintedAt }).where(eq(objekts.id, id));
        if (plan.baseMintId) {
          await tx
            .update(transfers)
            .set({ from: Addresses.SPIN })
            .where(and(eq(transfers.id, plan.baseMintId), eq(transfers.from, Addresses.NULL)));
        }
      }
    },
    { isolationLevel: "serializable" },
  );
}

const counts = { insert: 0, join: 0, done: 0, skip: 0, transfers: 0, serialDiffers: 0 };
const skipReasons = new Map<string, number>();
const joined: string[] = [];
const restoredMax = new Map<string, number>();

function tally(planned: Planned) {
  for (const { id, plan, existing } of planned) {
    counts[plan.kind] += 1;
    if (plan.kind === "skip") {
      const reason = plan.reason.replace(/\d+/g, "N");
      skipReasons.set(reason, (skipReasons.get(reason) ?? 0) + 1);
      record(id, "skipped", plan.reason);
    } else if (plan.kind === "insert") {
      counts.transfers += plan.transfers.length;
      const collection = plan.objekt.collectionId;
      restoredMax.set(collection, Math.max(restoredMax.get(collection) ?? 0, plan.objekt.serial));
      record(id, APPLY ? "inserted" : "insert", String(plan.transfers.length));
    } else if (plan.kind === "join") {
      counts.transfers += plan.transfers.length;
      if (plan.serialDiffers) counts.serialDiffers += 1;
      joined.push(id);
      record(
        id,
        APPLY ? "joined" : "join",
        `minted_at was ${existing?.mintedAt}; base mint row ${plan.baseMintId ?? "none"}` +
          (plan.serialDiffers
            ? `; serial ${existing?.serial} kept, dump has ${pool.get(id)!.serial}`
            : ""),
      );
    }
  }
}

const ids = [...pool.keys()].sort((a, b) => Number(a) - Number(b));
const start = args.after ? ids.findIndex((id) => Number(id) > Number(args.after)) : 0;
const todo = start < 0 ? [] : ids.slice(start, start + LIMIT);
const started = Date.now();

for (let i = 0; i < todo.length; i += PAGE) {
  const page = todo.slice(i, i + PAGE);
  let planned: Planned;
  for (let attempt = 1; ; attempt++) {
    const before = { ...steps };
    planned = await planPage(page);
    if (!APPLY) break;
    try {
      await writePage(planned);
      break;
    } catch (error) {
      const again = error instanceof Replan || isSerializationFailure(error);
      if (!again || attempt >= WRITE_ATTEMPTS) {
        console.error(
          `${TAG} stopped at page starting ${page[0]}; resume with --after ${todo[i - 1] ?? 0}`,
        );
        throw error;
      }
      Object.assign(steps, before);
    }
  }
  tally(planned);
  if ((i / PAGE) % 25 === 24) {
    const minutes = ((Date.now() - started) / 60_000).toFixed(1);
    console.log(
      `${TAG} ${i + page.length} of ${todo.length}, after ${page.at(-1)}, ${minutes} min`,
    );
  }
  if (APPLY && PAUSE_MS > 0) await Bun.sleep(PAUSE_MS);
}

const verb = APPLY ? "" : "to ";
console.log(`\n${TAG} tokens read: ${todo.length}`);
console.log(`  objekts ${verb}insert: ${counts.insert}`);
console.log(
  `  objekts already won, ${verb}join: ${counts.join} (${counts.serialDiffers} with another serial, kept)`,
);
console.log(`  already restored: ${counts.done}`);
console.log(`  skipped: ${counts.skip}`);
for (const [reason, n] of skipReasons) console.log(`    ${n} ${reason}`);
console.log(`  transfers ${verb}insert: ${counts.transfers}`);
console.log(
  `  address sides: ${steps.base} Base wallet, ${steps.abstract} Abstract wallet, ` +
    `${steps.polygon} Polygon wallet, ${steps.fixed} spin or null`,
);
if (joined.length > 0) {
  console.log(
    `  joined: ${joined.slice(0, SAMPLE).join(", ")}${joined.length > SAMPLE ? ", …" : ""}`,
  );
}

if (!APPLY && restoredMax.size > 0) {
  const cutoff = new Date(V1_CUTOFF_MS).toISOString();
  const collectionIds = [...restoredMax.keys()];
  const moved: string[] = [];
  for (let i = 0; i < collectionIds.length; i += 200) {
    const slice = collectionIds.slice(i, i + 200);
    const { rows } = await indexer.execute<{
      id: string;
      slug: string;
      on_offline: string;
      highest: number | null;
      later: number;
    }>(sql`
      SELECT c.id, c.slug, c.on_offline,
        max(o.serial) FILTER (WHERE o.minted_at < ${cutoff}::timestamptz)::int AS highest,
        count(*) FILTER (WHERE o.minted_at >= ${cutoff}::timestamptz)::int AS later
      FROM collection c LEFT JOIN objekt o ON o.collection_id = c.id
      WHERE c.id = ANY(${sql.param(slice)}::uuid[])
      GROUP BY c.id
    `);
    for (const row of rows) {
      const restored = restoredMax.get(row.id)!;
      if (row.later > 0 && restored > (row.highest ?? 0)) {
        moved.push(
          `${row.slug} (${row.on_offline}): highest ${row.highest ?? 0}, restored ${restored}, ` +
            `${row.later} later objekts`,
        );
      }
    }
  }
  console.log(`\n${TAG} collections whose later serials may move: ${moved.length}`);
  for (const line of moved.sort()) console.log(`  ${line}`);
}

console.log(APPLY ? `\n${TAG} applied` : `\n${TAG} dry run: nothing written`);
process.exit(0);
