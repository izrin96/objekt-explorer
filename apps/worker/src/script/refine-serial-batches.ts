/**
 * Dry run by default. APPLY=1 writes the refined ranges and serials, five collections at a time
 * under the offline serial job's lock.
 *
 * It refits the stored ranges of every offline collection and never rediscovers them, so a token
 * outside its collection's ranges stays unnumbered. Atom01 to Ever01 are left out: the block
 * rules do not hold for them. For either case use `renumber-serials.ts`.
 *
 * Confirmed serials (cosmo_objekt) join the manual anchors only when this
 * process's COSMO_OBJEKT_WRITES holds `anchors`: run it with the worker's value.
 *
 *   bun run --env-file=../../.env src/script/refine-serial-batches.ts
 *   APPLY=1 bun run --env-file=../../.env src/script/refine-serial-batches.ts
 *
 * Slugs after the script name limit either run to those collections.
 */
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { chunk } from "@repo/lib";
import { preBlockSeasons } from "@repo/lib/serial";
import { and, asc, eq, inArray, isNotNull, lte, notInArray, or } from "drizzle-orm";

import { loadConfirmedSerials } from "@/job/confirmed-serials";
import { fitRanges, mergeConfirmed, rewriteSerials, storeRanges } from "@/job/serial-batches";
import { log } from "@/lib/log";
import { mergeTally, tallyDetails, tallyWarning, withConfirmed } from "@/lib/merge-tally";
import { preAssignedCollections as excludeCollections } from "@/lib/serial-constants";
import { underSerialJobLock } from "@/lib/serial-job-lock";
import { computeOfflineSerialUpdates, holdoutExact } from "@/lib/serial-math";

const CONCURRENCY = 5;
const APPLY = process.env.APPLY === "1";
const slugs = process.argv.slice(2);
const refineLog = log("refine");

const targets = await indexer
  .select({
    id: collections.id,
    slug: collections.slug,
    season: collections.season,
    batches: collections.serialBatches,
    anchors: collections.serialAnchors,
  })
  .from(collections)
  .where(
    and(
      or(eq(collections.onOffline, "offline"), inArray(collections.slug, excludeCollections)),
      isNotNull(collections.serialBatches),
      notInArray(collections.season, preBlockSeasons),
      slugs.length > 0 ? inArray(collections.slug, slugs) : undefined,
    ),
  )
  .orderBy(asc(collections.slug));

const missing = slugs.filter((slug) => !targets.some((t) => t.slug === slug));
if (missing.length > 0) {
  console.error(`[refine] not an offline collection with ranges: ${missing.join(", ")}`);
  process.exit(1);
}

console.log(`[refine] ${APPLY ? "APPLY" : "DRY RUN"} — ${targets.length} offline collections`);
const confirmed = await loadConfirmedSerials(targets.map((t) => t.slug));
const tally = mergeTally();
if (confirmed.size > 0) {
  console.log(`[refine] confirmed serials in ${confirmed.size} collection(s)`);
}

type SeasonStats = {
  collections: number;
  changed: number;
  blocks: number;
  snapped: number;
  updates: number;
  holdout: number;
  exactBefore: number;
  exactAfter: number;
};
const bySeason = new Map<string, SeasonStats>();

function seasonStats(season: string) {
  let s = bySeason.get(season);
  if (!s) {
    s = {
      collections: 0,
      changed: 0,
      blocks: 0,
      snapped: 0,
      updates: 0,
      holdout: 0,
      exactBefore: 0,
      exactAfter: 0,
    };
    bySeason.set(season, s);
  }
  return s;
}

async function processOne(t: (typeof targets)[number]) {
  const stored = t.batches ?? [];
  if (stored.length === 0) return;

  const rows = await indexer
    .select({ id: objekts.id, serial: objekts.serial, mintedAt: objekts.mintedAt })
    .from(objekts)
    .where(
      and(
        eq(objekts.collectionId, t.id),
        lte(objekts.mintedAt, new Date(Date.now() - 120 * 1000).toISOString()),
      ),
    )
    .orderBy(asc(objekts.id));
  if (rows.length === 0) return;

  const manual = t.anchors ?? [];
  const own = confirmed.get(t.slug);
  const grids = await fitRanges(
    t.id,
    t.season,
    stored,
    rows,
    withConfirmed(manual, own, rows, stored).anchors,
  );
  const refined = grids.batches;
  const merge = await mergeConfirmed(t.id, manual, own, rows, refined);
  tally.record(t.id, merge);

  const storedKeys = new Set(stored.map((b) => `${b.start}-${b.end}`));
  const storedEnds = new Set(stored.map((b) => b.end));
  const blocks = refined.filter((b) => !storedEnds.has(b.end)).length;
  const snapped = refined.filter(
    (b) => storedEnds.has(b.end) && !storedKeys.has(`${b.start}-${b.end}`),
  ).length;

  const updates = computeOfflineSerialUpdates(rows, refined, merge);

  const before = holdoutExact(rows, stored);
  const after = holdoutExact(rows, refined);

  const s = seasonStats(t.season);
  s.collections++;
  s.blocks += blocks;
  s.snapped += snapped;
  s.updates += updates.length;
  s.holdout += before.total;
  s.exactBefore += before.exact;
  s.exactAfter += after.exact;

  if (blocks === 0 && snapped === 0 && updates.length === 0) return;
  s.changed++;

  const serialOf = new Map(rows.map((o) => [o.id, o.serial] as const));
  const deltas = updates.map((u) => u.newSerial - serialOf.get(u.id)!);
  const range = deltas.length > 0 ? ` Δ ${Math.min(...deltas)}..${Math.max(...deltas)}` : "";
  const truth =
    before.total > 0 ? ` | v1 holdout ${before.exact}→${after.exact}/${before.total}` : "";
  console.log(
    `[refine] ${t.slug}: +${blocks} block(s), ${snapped} snapped, ${updates.length} serial(s)${range}${truth}`,
  );

  if (!APPLY) return;

  await storeRanges(t.id, stored, grids);
  await rewriteSerials(rows, refined, merge, refineLog, t.slug);
}

await chunk(targets, CONCURRENCY, async (group) => {
  const run = async () => {
    await Promise.all(group.map((t) => processOne(t)));
  };
  if (!APPLY) return run();
  if (!(await underSerialJobLock("serial-offline", "refine", run))) {
    console.error(
      `[refine] stopped before ${group[0]!.slug}: the serial-offline job held its lock for 2 minutes; rerun`,
    );
    process.exit(1);
  }
});

const warning = tallyWarning(tally);
if (warning) {
  console.log(`[refine] ${warning}`);
  for (const line of tallyDetails(tally)) console.log(`  ${line}`);
}

const pct = (n: number, d: number) => (d === 0 ? "-" : `${((100 * n) / d).toFixed(1)}%`);
console.table(
  [...bySeason.entries()]
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([season, s]) => ({
      season,
      collections: s.collections,
      changed: s.changed,
      "blocks claimed": s.blocks,
      "batches snapped": s.snapped,
      [APPLY ? "serials updated" : "serials to update"]: s.updates,
      "v1 holdout exact before": pct(s.exactBefore, s.holdout),
      "v1 holdout exact after": pct(s.exactAfter, s.holdout),
    })),
);
process.exit(0);
