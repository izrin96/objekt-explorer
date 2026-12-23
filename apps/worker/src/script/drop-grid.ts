/**
 * Dry run by default. APPLY=1 stores the fitted drops' ranges and rewrites
 * their serials, one transaction per member, then does the same for the
 * fitted runs; each drop and each member's runs are read, fitted and written
 * under the offline serial job's lock. It also sets `grid_fitted_at` on every
 * collection of a fitted run and of a fitted drop whose start is pinned (the
 * token before it is another collection's mint) and whose whole roster has
 * minted (as many members as the season's largest other A drop of the artist);
 * any other fitted drop is reported and left unmarked. A drop short of its
 * roster that takes a partial fit is reported as partial: APPLY=1 writes it the
 * same way and never marks it.
 *
 * Confirmed serials (cosmo_objekt) join the manual anchors only when this
 * process's COSMO_OBJEKT_WRITES holds `anchors`: run it with the worker's value.
 *
 *   bun run --env-file=../../.env src/script/drop-grid.ts
 *   bun run --env-file=../../.env src/script/drop-grid.ts Cream02
 *   bun run --env-file=../../.env src/script/drop-grid.ts Cream02 356A triples
 *   APPLY=1 bun run --env-file=../../.env src/script/drop-grid.ts Cream02 356A triples
 */
import { indexer } from "@repo/db/indexer";
import { collections } from "@repo/db/indexer/schema";
import { preBlockSeasons } from "@repo/lib/serial";
import { and, eq, inArray, like, notInArray } from "drizzle-orm";

import { loadConfirmedSerials } from "@/job/confirmed-serials";
import { applyGridWrites, planGridWrites } from "@/job/serial-batches";
import {
  type DropKey,
  type DropMember,
  fitDrop,
  dropSpanMemo,
  loadMemberRuns,
  type MemberKey,
} from "@/job/serial-grids";
import { type DropGrid, fitMemberRun } from "@/lib/drop-grid";
import { mergeTally, tallyDetails, tallyWarning } from "@/lib/merge-tally";
import { underSerialJobLock } from "@/lib/serial-job-lock";
import { computeOfflineSerials, V1_CUTOFF_MS } from "@/lib/serial-math";

const APPLY = process.env.APPLY === "1";
const tally = mergeTally();
const CROWDED_RUN = 10;

type Batch = { start: number; end: number };
type Row = { id: string; serial: number; mintedAt: string };

const [season, collectionNo, artist] = process.argv.slice(2);

const aCollections = await indexer
  .selectDistinct({
    season: collections.season,
    collectionNo: collections.collectionNo,
    artist: collections.artist,
    member: collections.member,
  })
  .from(collections)
  .where(
    and(
      eq(collections.onOffline, "offline"),
      like(collections.collectionNo, "%A"),
      notInArray(collections.season, preBlockSeasons),
    ),
  );
const picked = aCollections.filter(
  (c) =>
    season === undefined ||
    (c.season === season &&
      (collectionNo === undefined || (c.collectionNo === collectionNo && c.artist === artist))),
);

const uniqueBy = (name: (k: (typeof picked)[number]) => string) =>
  [...new Map(picked.map((k) => [name(k), k])).values()].toSorted((a, b) =>
    name(a).localeCompare(name(b)),
  );
const dropName = (k: DropKey) => `${k.season} ${k.collectionNo} ${k.artist}`;
const memberName = (k: MemberKey) => `${k.season} ${k.artist} ${k.member}`;
const drops = uniqueBy(dropName);
const memberKeys = uniqueBy(memberName);

if (drops.length === 0) {
  console.error(`[drop-grid] no A drop matches ${process.argv.slice(2).join(" ")}`);
  process.exit(1);
}

console.log(
  `[drop-grid] ${APPLY ? "APPLY" : "DRY RUN"}: ${drops.length} drop(s), ${memberKeys.length} member(s)`,
);

const chained = (rows: Row[], batches: Batch[]) =>
  new Map(computeOfflineSerials(rows, batches, 0, []).map((c) => [c.id, c.serial]));

const totals = {
  fitted: 0,
  partial: 0,
  ambiguous: 0,
  unfitted: 0,
  unpinned: 0,
  held: 0,
  known: 0,
  exactBefore: 0,
  exactAfter: 0,
  updates: 0,
  members: 0,
};
const unchecked: string[] = [];
const unmarkedDrops: string[] = [];

async function review(
  name: string,
  members: DropMember[],
  start: number,
  grid: DropGrid,
  markIds: string[],
  unmarked?: string,
  verdict: "fitted" | "partial" = "fitted",
) {
  const span = { start, end: grid.end };
  const plans = await planGridWrites(members, start, grid, {
    confirmed: await loadConfirmedSerials(members.map((m) => m.slug)),
  });
  for (const p of plans) tally.record(p.member.id, p.merge);

  let known = 0;
  let exactBefore = 0;
  let exactAfter = 0;
  const lines: string[] = [];

  for (const p of plans) {
    const truth = new Map<string, number>();
    for (const a of p.anchors) truth.set(String(a.tokenId), a.serial);
    for (const o of p.own) {
      if (o.serial > 0 && Date.parse(o.mintedAt) < V1_CUTOFF_MS) truth.set(o.id, o.serial);
    }
    const before = chained(p.own, p.member.batches);
    const after = chained(p.own, p.batches);
    for (const [id, serial] of truth) {
      const t = parseInt(id);
      if (t < span.start || t > span.end) continue;
      known++;
      if (before.get(id) === serial) exactBefore++;
      if (after.get(id) === serial) exactAfter++;
    }

    if (p.updates.length === 0) continue;
    const serialOf = new Map(p.own.map((o) => [o.id, o.serial] as const));
    const deltas = p.updates.map((u) => u.newSerial - serialOf.get(u.id)!);
    lines.push(
      `  ${p.member.slug}: ${p.updates.length} serial(s) Δ ${Math.min(...deltas)}..${Math.max(...deltas)}`,
    );
  }

  const writes = plans.filter((p) => p.rangesChange || p.updates.length > 0);
  const changes = writes.reduce((n, p) => n + p.updates.length, 0);
  totals.known += known;
  totals.exactBefore += exactBefore;
  totals.exactAfter += exactAfter;
  totals.updates += changes;
  totals.members += writes.length;
  if (known === 0 && changes > 0) unchecked.push(name);
  if (unmarked) unmarkedDrops.push(`${name} (${unmarked})`);

  console.log(
    `[drop-grid] ${name}: ${verdict}${unmarked ? ` (${unmarked})` : ""}, slot ${grid.slot}, ${grid.separators} separator(s), tokens ${span.start}-${span.end} | known ${exactBefore}→${exactAfter}/${known} | ${writes.length} member(s) with new ranges, ${changes} serial(s) to change`,
  );
  for (const line of lines) console.log(line);

  if (!APPLY || (writes.length === 0 && markIds.length === 0)) return;
  await applyGridWrites(plans, markIds);
}

const dropSpanOf = dropSpanMemo();

async function locked(name: string, run: () => Promise<void>) {
  if (!APPLY) return run();
  if (await underSerialJobLock("serial-offline", "drop-grid", run)) return;
  console.error(
    `[drop-grid] stopped before ${name}: the serial-offline job held its lock for 2 minutes; rerun`,
  );
  process.exit(1);
}

async function fitOneDrop(key: (typeof drops)[number]) {
  const name = dropName(key);
  const { drop, slots, grid, partial } = await fitDrop(key);
  if (!drop || !grid) {
    const verdict = slots.length > 1 ? "ambiguous" : "unfitted";
    totals[verdict]++;
    console.log(
      `[drop-grid] ${name}: ${verdict}${slots.length > 1 ? `, slots ${slots.slice(0, 5).join(", ")}` : ""}`,
    );
    return;
  }
  if (partial) {
    totals.partial++;
    await review(name, drop.members, drop.region.start, grid, [], undefined, "partial");
    return;
  }
  totals.fitted++;
  const unmarked = !drop.pinned
    ? "not start-pinned"
    : !drop.complete
      ? "members still to mint"
      : undefined;
  await review(
    name,
    drop.members,
    drop.region.start,
    grid,
    unmarked ? [] : drop.members.map((m) => m.id),
    unmarked,
  );
}

async function fitMemberRuns(key: (typeof memberKeys)[number]) {
  for (const run of await loadMemberRuns(key, undefined, APPLY ? undefined : dropSpanOf)) {
    const nos = await collectionNos(run.members.map((m) => m.id));
    if (collectionNo !== undefined && !nos.includes(collectionNo)) continue;
    const name = `${memberName(key)} [${nos.join(", ")}]`;
    const { slots, grid } = fitMemberRun(run.region);
    const verdict = run.heldByDrop
      ? "held"
      : !grid
        ? slots.length > 1
          ? "ambiguous"
          : "unfitted"
        : !run.pinned
          ? "unpinned"
          : "fitted";
    if (verdict !== "fitted" || !grid) {
      totals[verdict]++;
      console.log(
        `[drop-grid] run ${name}: ${verdict}${grid ? `, slot ${grid.slot}` : ""}${slots.length > 1 ? `, slots ${slots.slice(0, 5).join(", ")}` : ""}`,
      );
      continue;
    }
    totals.fitted++;
    if (grid.separators > CROWDED_RUN) {
      console.log(`[drop-grid] run ${name}: ${grid.separators} foreign tokens inside, check it`);
    }
    await review(
      `run ${name}`,
      run.members,
      run.region.start,
      grid,
      run.members.map((m) => m.id),
    );
  }
}

for (const key of drops) await locked(dropName(key), () => fitOneDrop(key));
for (const key of memberKeys) await locked(memberName(key), () => fitMemberRuns(key));

async function collectionNos(ids: string[]) {
  const rows = await indexer
    .select({ id: collections.id, no: collections.collectionNo })
    .from(collections)
    .where(inArray(collections.id, ids));
  const noOf = new Map(rows.map((r) => [r.id, r.no] as const));
  return ids.map((id) => noOf.get(id)!);
}

console.table([
  {
    fitted: totals.fitted,
    partial: totals.partial,
    ambiguous: totals.ambiguous,
    unfitted: totals.unfitted,
    unpinned: totals.unpinned,
    held: totals.held,
    "known exact before": `${totals.exactBefore}/${totals.known}`,
    "known exact after": `${totals.exactAfter}/${totals.known}`,
    [APPLY ? "members rewritten" : "members to rewrite"]: totals.members,
    [APPLY ? "serials updated" : "serials to update"]: totals.updates,
  },
]);
if (unmarkedDrops.length > 0) {
  console.log(`[drop-grid] fitted but left unmarked: ${unmarkedDrops.join("; ")}`);
}
if (unchecked.length > 0) {
  console.log(`[drop-grid] fitted with no known serial to check: ${unchecked.join("; ")}`);
}
const warning = tallyWarning(tally);
if (warning) {
  console.log(`[drop-grid] ${warning}`);
  for (const line of tallyDetails(tally)) console.log(`  ${line}`);
}
process.exit(0);
