/**
 * Runs the serial jobs' own numbering on collections they would not pick. The jobs take a
 * collection only when it holds an objekt at serial 0 or a due Cosmo read, so objekts added with
 * a serial (the Polygon spin pool) never reach them. Each collection goes through
 * `processCollection` or `processCollectionOffline` in `job/populate-serial.ts`: there is no
 * second copy of the rules here.
 *
 * A dry run by default, on connections that must be read-only. `--apply` writes, one collection
 * at a time under the job's lock (`serial-online` or `serial-offline`), so a job run in flight
 * cannot write the old numbering over it. Run it with the worker's COSMO_OBJEKT_WRITES, or the
 * confirmed pins are missing from the numbering.
 *
 *   PGOPTIONS='-c default_transaction_read_only=on' COSMO_OBJEKT_WRITES=<worker's value> \
 *     bun run --env-file=../../.env src/script/renumber-serials.ts <slug>...
 *   COSMO_OBJEKT_WRITES=<worker's value> \
 *     bun run --env-file=../../.env src/script/renumber-serials.ts --apply <slug>...
 *
 * `SLUGS=<file>` names slugs one per line; `--all-online` and `--all-offline` take every
 * collection of that kind. An offline collection whose tokens fall outside its stored ranges is
 * rediscovered through Cosmo's metadata, minutes per collection when the whole collection is
 * walked; `--stored-ranges` (dry run only) skips that and counts those tokens instead.
 */
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections } from "@repo/db/indexer/schema";
import { and, asc, eq, inArray, notInArray, or, sql } from "drizzle-orm";

import { loadConfirmedSerials } from "@/job/confirmed-serials";
import {
  processCollection,
  processCollectionOffline,
  type SerialPlan,
} from "@/job/populate-serial";
import { mergeTally, tallyDetails, tallyWarning } from "@/lib/merge-tally";
import { preAssignedCollections } from "@/lib/serial-constants";
import { describeMoves } from "@/lib/serial-report";

const TAG = "[renumber-serials]";
const LOCK = { ttlMs: 5 * 60 * 1000, refreshMs: 60 * 1000 };
const LOCK_ATTEMPTS = 24;
const LOCK_WAIT_MS = 5000;

const { values: args, positionals } = parseArgs({
  options: {
    apply: { type: "boolean", default: false },
    "all-online": { type: "boolean", default: false },
    "all-offline": { type: "boolean", default: false },
    "stored-ranges": { type: "boolean", default: false },
  },
  allowPositionals: true,
  strict: true,
});
const APPLY = args.apply;

function fail(message: string): never {
  console.error(`${TAG} refused: ${message}`);
  process.exit(1);
}

const slugs = [
  ...positionals,
  ...(process.env.SLUGS ? readFileSync(process.env.SLUGS, "utf8").split(/\s+/) : []),
].filter(Boolean);
if (slugs.length === 0 && !args["all-online"] && !args["all-offline"]) {
  fail("name a slug, SLUGS=<file>, --all-online or --all-offline");
}
if (APPLY && args["stored-ranges"])
  fail("--stored-ranges is not the job's numbering: dry run only");

const readOnly = sql`SELECT current_setting('transaction_read_only') AS mode`;
for (const [name, client] of [
  ["indexer", indexer],
  ["app", db],
] as const) {
  const { rows } = await client.execute<{ mode: string }>(readOnly);
  const on = rows[0]?.mode === "on";
  if (!APPLY && !on) {
    fail(
      `the ${name} connection is writable: pass PGOPTIONS='-c default_transaction_read_only=on'`,
    );
  }
  if (APPLY && on && name === "indexer") fail("--apply needs a writable indexer connection");
}

const isOffline = or(
  eq(collections.onOffline, "offline"),
  inArray(collections.slug, preAssignedCollections),
);
const isOnline = and(
  eq(collections.onOffline, "online"),
  notInArray(collections.slug, preAssignedCollections),
);
const targets = await indexer
  .select({ id: collections.id, slug: collections.slug, onOffline: collections.onOffline })
  .from(collections)
  .where(
    or(
      slugs.length > 0 ? inArray(collections.slug, slugs) : undefined,
      args["all-online"] ? isOnline : undefined,
      args["all-offline"] ? isOffline : undefined,
    ),
  )
  .orderBy(asc(collections.slug));

const found = new Set(targets.map((t) => t.slug));
const missing = slugs.filter((s) => !found.has(s));
if (missing.length > 0) console.log(`${TAG} not found: ${missing.join(", ")}`);
console.log(`${TAG} ${APPLY ? "APPLY" : "dry run"}: ${targets.length} collection(s)`);

const offlineOf = (t: (typeof targets)[number]) =>
  t.onOffline === "offline" || preAssignedCollections.includes(t.slug);
const confirmed = await loadConfirmedSerials(targets.filter(offlineOf).map((t) => t.slug));
const tally = mergeTally();

// imported only to write: the lock module opens the worker's Redis connection
const lock = APPLY ? (await import("@/lib/redis-lock")).withRedisLock : null;

async function underLock(job: string, run: () => Promise<void>) {
  if (!lock) return run();
  for (let attempt = 0; attempt < LOCK_ATTEMPTS; attempt++) {
    if (attempt > 0) await Bun.sleep(LOCK_WAIT_MS);
    if (await lock(`worker:lock:${job}`, { ...LOCK, label: "renumber-serials" }, run)) return;
  }
  fail(`the ${job} job held its lock for 2 minutes; stopped, rerun for the rest`);
}

let moved = 0;
let fresh = 0;
let changed = 0;
let uncoveredCollections = 0;
const unplanned: string[] = [];

for (const t of targets) {
  const offline = offlineOf(t);
  let plan: SerialPlan | undefined;
  let outcome: unknown;
  const options = {
    force: true,
    dryRun: !APPLY,
    storedRanges: args["stored-ranges"],
    onPlan: (p: SerialPlan) => (plan = p),
  };
  await underLock(offline ? "serial-offline" : "serial-online", async () => {
    outcome = offline
      ? await processCollectionOffline(t.id, confirmed.get(t.slug), tally, options)
      : (await processCollection(t, tally, options)).written;
  });

  const kind = offline ? "offline" : "online";
  if (!plan) {
    unplanned.push(t.slug);
    console.log(`${t.slug} (${kind}): not numbered (${String(outcome)})`);
    continue;
  }
  const moves = describeMoves(plan.rows, plan.updates);
  moved += moves.moved;
  fresh += moves.fresh;
  if (plan.updates.length > 0) changed++;
  const notes: string[] = [];
  if (plan.rediscovery !== "none") {
    if (args["stored-ranges"]) uncoveredCollections++;
    notes.push(
      args["stored-ranges"]
        ? `${plan.uncovered} token(s) outside the stored ranges, rediscovery ${plan.rediscovery}`
        : `rediscovered (${plan.rediscovery}): ${plan.ranges} range(s)`,
    );
  }
  if (plan.updates.length > 0 || notes.length > 0 || targets.length <= 50) {
    console.log(
      `${t.slug} (${kind}, ${plan.rows.length} objekts): ${moves.text}` +
        (notes.length > 0 ? ` | ${notes.join("; ")}` : ""),
    );
  }
}

const warning = tallyWarning(tally);
if (warning) {
  console.log(`${TAG} ${warning}`);
  for (const line of tallyDetails(tally)) console.log(`  ${line}`);
}
console.log(
  `\n${TAG} ${targets.length} collection(s) read, ${changed} ${APPLY ? "changed" : "would change"}: ` +
    `${moved} shown serial(s) move, ${fresh} new`,
);
if (unplanned.length > 0) console.log(`${TAG} ${unplanned.length} not numbered`);
if (uncoveredCollections > 0) {
  console.log(
    `${TAG} ${uncoveredCollections} collection(s) hold tokens outside their stored ranges: ` +
      "rerun without --stored-ranges to number them as the job would",
  );
}
console.log(APPLY ? `${TAG} applied` : `${TAG} dry run: nothing written`);
process.exit(0);
