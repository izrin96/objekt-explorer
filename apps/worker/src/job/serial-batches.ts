import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import { isGridDrop, preBlockSeasons } from "@repo/lib/serial";
import { and, eq, inArray, isNotNull, isNull, lte, or, sql } from "drizzle-orm";

import type { ConfirmedSerial } from "@/lib/cosmo-anchors";
import { type DropGrid, mergeGridRanges } from "@/lib/drop-grid";
import type { Logger } from "@/lib/log";
import { withConfirmed } from "@/lib/merge-tally";
import {
  anchorGapHoles,
  anchorGaps,
  type Batch,
  claimGapBlocks,
  closeAnchorGaps,
  computeOfflineSerialUpdates,
  gapSeparators,
  type ManualAnchor,
  mayHoldReservedBlocks,
  planRediscovery,
  shiftedSerials,
  snapBatchLengths,
} from "@/lib/serial-math";
import { describeClosedGap } from "@/lib/serial-report";

import {
  type DropMember,
  dropSpanMemo,
  type DropSpanOf,
  fitDrop,
  fittedMemberRun,
  tokenIdRange,
} from "./serial-grids";

async function fillReservedGaps(
  batches: Batch[],
  presentTokenIds: number[],
  knownForeign: number[],
): Promise<Batch[]> {
  const present = new Set(presentTokenIds);
  const result: Batch[] = [];

  for (let i = 0; i < batches.length; i++) {
    const cur = batches[i]!;
    result.push(cur);
    const next = batches[i + 1];
    if (next === undefined) break;

    const gap = { start: cur.end + 1, end: next.start - 1 };
    if (!mayHoldReservedBlocks(gap)) continue;

    const minted = await indexer
      .select({ id: objekts.id })
      .from(objekts)
      .where(tokenIdRange(gap.start, gap.end));
    const separators = gapSeparators(
      minted.map((o) => parseInt(o.id)),
      knownForeign,
      gap,
    );
    result.push(...claimGapBlocks(gap, separators, present));
  }

  return result;
}

export type SerialRow = { id: string; serial: number; mintedAt: string };

async function closeGaps(
  batches: Batch[],
  rows: SerialRow[],
  presentTokenIds: number[],
  anchors: ManualAnchor[],
  knownForeign: number[],
): Promise<Batch[]> {
  const gaps = anchorGaps(rows, batches, anchors);
  if (gaps.length === 0) return batches;
  const holes = anchorGapHoles(batches, gaps);
  const inside =
    holes.length === 0
      ? []
      : await indexer
          .select({ id: objekts.id })
          .from(objekts)
          .where(or(...holes.map((h) => tokenIdRange(h.start, h.end))));
  const minted = new Set(inside.map((o) => parseInt(o.id)));
  for (const hole of holes) for (const t of gapSeparators([], knownForeign, hole)) minted.add(t);
  return closeAnchorGaps(batches, presentTokenIds, gaps, [...minted]);
}

async function refineBatches(
  season: string,
  batches: Batch[],
  rows: SerialRow[],
  anchors: ManualAnchor[],
  knownForeign: number[] = [],
): Promise<Batch[]> {
  if (preBlockSeasons.includes(season)) return batches;
  const presentTokenIds = rows.map((o) => parseInt(o.id));
  const blocks = snapBatchLengths(
    await fillReservedGaps(batches, presentTokenIds, knownForeign),
    presentTokenIds,
  );
  return closeGaps(blocks, rows, presentTokenIds, anchors, knownForeign);
}

async function applyGrids(
  collectionId: string,
  batches: Batch[],
  dropSpanOf: DropSpanOf = dropSpanMemo(),
): Promise<{ batches: Batch[]; fitted: boolean }> {
  const unfitted = { batches, fitted: false };
  const [c] = await indexer
    .select({
      season: collections.season,
      collectionNo: collections.collectionNo,
      artist: collections.artist,
      member: collections.member,
      onOffline: collections.onOffline,
    })
    .from(collections)
    .where(eq(collections.id, collectionId))
    .limit(1);
  if (!c || !isGridDrop(c)) return unfitted;

  const override = { collectionId, batches };
  const { drop, grid: dropGrid } = await fitDrop(c, override);
  const i = drop?.members.findIndex((m) => m.id === collectionId) ?? -1;
  if (drop && dropGrid && i !== -1) {
    return {
      batches: mergeGridRanges(
        batches,
        dropGrid.ranges[i]!,
        { start: drop.region.start, end: dropGrid.end },
        drop.members[i]!.tokens,
      ),
      fitted: drop.pinned && drop.complete,
    };
  }

  const ownUnfitted = new Set([`${c.season}|${c.collectionNo}|${c.artist}`]);
  const run = await fittedMemberRun(c, collectionId, override, (key) =>
    ownUnfitted.has(`${key.season}|${key.collectionNo}|${key.artist}`)
      ? Promise.resolve(null)
      : dropSpanOf(key),
  );
  if (!run) return unfitted;
  const j = run.members.findIndex((m) => m.id === collectionId);
  return {
    batches: mergeGridRanges(
      batches,
      run.grid.ranges[j]!,
      { start: run.region.start, end: run.grid.end },
      run.members[j]!.tokens,
    ),
    fitted: true,
  };
}

export const sameRanges = (a: Batch[], b: Batch[]) =>
  a.length === b.length && a.every((x, i) => x.start === b[i]!.start && x.end === b[i]!.end);

async function closeStoredGaps(
  collection: { id: string; season: string },
  stored: Batch[],
  rows: SerialRow[],
  anchors: ManualAnchor[],
) {
  if (preBlockSeasons.includes(collection.season)) return null;
  const presentTokenIds = rows.map((o) => parseInt(o.id));
  if (planRediscovery(stored, presentTokenIds)) return null;
  const closed = await closeGaps(stored, rows, presentTokenIds, anchors, []);
  if (closed === stored) return null;
  // a grid starts at its first member's first range, so a cut there would lose the whole fit
  const underGrid = (await applyGrids(collection.id, stored)).batches !== stored;
  if (underGrid) return null;
  const next = await applyGrids(collection.id, closed);
  return { ...next, change: describeClosedGap(stored, next.batches) };
}

// Merges the anchors on the stored ranges, or on the corrected ones when that closes a gap: which
// anchors are used and which reads are refused depends on the ranges.
export async function mergeClosingGaps(
  collection: { id: string; season: string },
  stored: Batch[],
  rows: SerialRow[],
  manual: Parameters<typeof withConfirmed>[0],
  confirmed: ConfirmedSerial[] | undefined,
) {
  const mergeOn = (batches: Batch[]) => withConfirmed(manual, confirmed, rows, batches);
  const merge = mergeOn(stored);
  const closed = await closeStoredGaps(collection, stored, rows, merge.anchors);
  if (!closed) return { batches: stored, merge, closed };
  return { batches: closed.batches, merge: mergeOn(closed.batches), closed };
}

export type GridPlan = {
  member: DropMember;
  own: { id: string; serial: number; mintedAt: string }[];
  anchors: ManualAnchor[];
  batches: Batch[];
  updates: { id: string; newSerial: number }[];
  rangesChange: boolean;
  merge: ReturnType<typeof withConfirmed>;
};

export async function planGridWrites(
  members: DropMember[],
  start: number,
  grid: DropGrid,
  opts: {
    mintedBefore?: string;
    confirmed?: Map<string, ConfirmedSerial[]>;
  } = {},
): Promise<GridPlan[]> {
  const span = { start, end: grid.end };
  const ids = members.map((m) => m.id);
  const rows = await indexer
    .select({
      id: objekts.id,
      serial: objekts.serial,
      mintedAt: objekts.mintedAt,
      collectionId: objekts.collectionId,
    })
    .from(objekts)
    .where(
      and(
        inArray(objekts.collectionId, ids),
        opts.mintedBefore ? lte(objekts.mintedAt, opts.mintedBefore) : undefined,
      ),
    );
  const anchorRows = await indexer
    .select({ id: collections.id, anchors: collections.serialAnchors })
    .from(collections)
    .where(inArray(collections.id, ids));
  const anchorsOf = new Map(anchorRows.map((r) => [r.id, r.anchors ?? []] as const));

  return members.map((member, i) => {
    const own = rows.filter((r) => r.collectionId === member.id);
    const batches = mergeGridRanges(member.batches, grid.ranges[i]!, span, member.tokens);
    const merge = withConfirmed(
      anchorsOf.get(member.id) ?? [],
      opts.confirmed?.get(member.slug),
      own,
      batches,
    );
    const { anchors } = merge;
    const rangesChange = !sameRanges(batches, member.batches);
    const updates = computeOfflineSerialUpdates(own, batches, anchors);
    return { member, own, anchors, batches, updates, rangesChange, merge };
  });
}

export async function applyGridWrites(plans: GridPlan[], markIds: string[]) {
  for (const p of plans) {
    if (!p.rangesChange && p.updates.length === 0) continue;
    await indexer.transaction(async (tx) => {
      await tx
        .update(collections)
        .set({ serialBatches: p.batches })
        .where(eq(collections.id, p.member.id));
      if (p.rangesChange && !markIds.includes(p.member.id))
        await writeFitMark(tx, p.member.id, false);
      await writeSerialUpdates(p.updates, tx);
    });
  }
  if (markIds.length > 0) {
    await indexer
      .update(collections)
      .set({ gridFittedAt: sql`now()` })
      .where(and(inArray(collections.id, markIds), isNull(collections.gridFittedAt)));
  }
}

async function writeFitMark(
  db: IndexerTransaction | typeof indexer,
  collectionId: string,
  fitted: boolean,
) {
  await db
    .update(collections)
    .set({ gridFittedAt: fitted ? sql`now()` : null })
    .where(
      and(
        eq(collections.id, collectionId),
        fitted ? isNull(collections.gridFittedAt) : isNotNull(collections.gridFittedAt),
      ),
    );
}

export async function fitRanges(
  collectionId: string,
  season: string,
  discovered: Batch[],
  rows: SerialRow[],
  anchors: ManualAnchor[],
  opts: { knownForeign?: number[]; dropSpanOf?: DropSpanOf } = {},
) {
  const refined = await refineBatches(season, discovered, rows, anchors, opts.knownForeign);
  return applyGrids(collectionId, refined, opts.dropSpanOf);
}

export async function storeRanges(
  collectionId: string,
  stored: Batch[],
  next: { batches: Batch[]; fitted: boolean },
  tx?: IndexerTransaction,
) {
  if (sameRanges(next.batches, stored)) {
    await writeFitMark(tx ?? indexer, collectionId, next.fitted);
    return false;
  }
  const run = async (db: IndexerTransaction) => {
    await db
      .update(collections)
      .set({ serialBatches: next.batches })
      .where(eq(collections.id, collectionId));
    await writeFitMark(db, collectionId, next.fitted);
  };
  if (tx) await run(tx);
  else await indexer.transaction(run);
  return true;
}

export async function rewriteSerials(
  rows: { id: string; serial: number; mintedAt: string }[],
  batches: Batch[],
  anchors: ManualAnchor[],
  logger: Logger,
  label: string,
  tx?: IndexerTransaction,
) {
  const updates = computeOfflineSerialUpdates(rows, batches, anchors);
  if (updates.length === 0) return 0;
  const shift = shiftedSerials(rows, updates);
  if (shift) {
    logger.warn(`${label}: ${shift.count} shown serial(s) moved by ${shift.min}..${shift.max}`);
  }
  await writeSerialUpdates(updates, tx);
  return updates.length;
}

const DB_BATCH_SIZE = 500;

export type IndexerTransaction = Parameters<Parameters<typeof indexer.transaction>[0]>[0];

export async function writeSerialUpdates(
  updates: { id: string; newSerial: number }[],
  tx?: IndexerTransaction,
) {
  const run = async (db: IndexerTransaction) => {
    for (let i = 0; i < updates.length; i += DB_BATCH_SIZE) {
      const batch = updates.slice(i, i + DB_BATCH_SIZE);
      const ids = batch.map((u) => u.id);
      const caseExpr = batch
        .map((u) => sql`WHEN ${u.id} THEN ${u.newSerial}`)
        .reduce((acc, curr) => sql`${acc} ${curr}`, sql``);
      await db
        .update(objekts)
        .set({ serial: sql`(CASE id ${caseExpr} END)::int` })
        .where(inArray(objekts.id, ids));
    }
  };
  if (tx) await run(tx);
  else await indexer.transaction(run);
}
