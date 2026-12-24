import { V1_CUTOFF_MS } from "@repo/lib/serial";

export { V1_CUTOFF_MS };

export function computeOnlineSerials(
  sortedByTokenId: { id: string; serial: number; mintedAt: string }[],
  cutoffMs: number,
  headSkip: boolean,
  anchors: { tokenId: string; serial: number }[],
): { updates: { id: string; newSerial: number }[] } {
  const anchored = new Map(anchors.map((a) => [a.tokenId, a.serial] as const));
  let maxPre = 0;
  sortedByTokenId.forEach((o, idx) => {
    if (headSkip && idx === 0) return;
    if (Date.parse(o.mintedAt) < cutoffMs && o.serial > maxPre) maxPre = o.serial;
  });

  const updates: { id: string; newSerial: number }[] = [];
  let next = maxPre + 1;
  sortedByTokenId.forEach((o, idx) => {
    if (headSkip && idx === 0) return;
    if (Date.parse(o.mintedAt) < cutoffMs) return;

    const canonical = anchored.get(o.id) ?? next;
    next = canonical + 1;
    if (canonical !== o.serial) {
      updates.push({ id: o.id, newSerial: canonical });
    }
  });

  return { updates };
}

export type ManualAnchor = { tokenId: number; serial: number; own?: never };
export type OwnSerial = { tokenId: number; serial: number; own?: true };

export type Numbering = {
  anchors: ManualAnchor[];
  own: OwnSerial[];
  foreign: ReadonlySet<number>;
};

export function computeOfflineSerialUpdates(
  rows: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
  { anchors, own, foreign }: Numbering,
): { id: string; newSerial: number }[] {
  const serialOf = new Map(
    computeOfflineSerials(rows, batches, V1_CUTOFF_MS, anchors, foreign).map(
      (c) => [c.id, c.serial] as const,
    ),
  );
  for (const o of own) serialOf.set(String(o.tokenId), o.serial);
  const byId = new Map(rows.map((o) => [o.id, o] as const));
  const updates: { id: string; newSerial: number }[] = [];
  for (const [id, serial] of serialOf) {
    const obj = byId.get(id);
    if (!obj) continue;
    if (obj.serial > 0 && Date.parse(obj.mintedAt) < V1_CUTOFF_MS) {
      continue;
    }
    if (serial !== obj.serial) {
      updates.push({ id, newSerial: serial });
    }
  }
  return updates;
}

export function shiftedSerials(
  rows: { id: string; serial: number }[],
  updates: { id: string; newSerial: number }[],
): { count: number; min: number; max: number } | null {
  const serialOf = new Map(rows.map((o) => [o.id, o.serial] as const));
  const deltas = updates
    .filter((u) => (serialOf.get(u.id) ?? 0) > 0)
    .map((u) => u.newSerial - serialOf.get(u.id)!);
  if (deltas.length === 0) return null;
  return { count: deltas.length, min: Math.min(...deltas), max: Math.max(...deltas) };
}

export function computeOfflineSerials(
  objekts: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
  cutoffMs: number,
  manualAnchors: ManualAnchor[],
  foreign: ReadonlySet<number> = new Set(),
): { id: string; serial: number }[] {
  const batchIndexOf = (tid: number) => batches.findIndex((b) => tid >= b.start && tid <= b.end);
  const anchors = anchorsByBatch(objekts, batches, cutoffMs, manualAnchors);

  const serialStart: number[] = [];
  let prevEnd = 0;
  for (let bi = 0; bi < batches.length; bi++) {
    const b = batches[bi]!;
    const list = anchors[bi]!;
    const start = list.length > 0 ? list[0]!.serial - (list[0]!.tid - b.start) : prevEnd + 1;
    serialStart.push(start);
    prevEnd = endFromLastAnchor(b, start, list);
  }

  const minted = objekts.map((o) => parseInt(o.id)).sort((a, b) => a - b);
  const skippedOf = new Map<PlacedAnchor, number[] | null>();
  const serialBetween = (a: PlacedAnchor, b: PlacedAnchor, tid: number) => {
    if (countsDown(a, b)) return a.serial - (tid - a.tid);
    let skipped = skippedOf.get(b);
    if (skipped === undefined) {
      skipped = skippedTokens(a, b, minted, foreign);
      skippedOf.set(b, skipped);
    }
    if (skipped) return a.serial + (tid - a.tid) - skipped.filter((t) => t < tid).length;
    const near = tid - a.tid <= b.tid - tid ? a : b;
    return near.serial + (tid - near.tid);
  };
  const anchoredSerial = (list: PlacedAnchor[], tid: number) => {
    const i = lowerBound(list, tid, (x) => x.tid);
    const before = list[i - 1];
    const after = list[i];
    if (before && after && after.tid !== tid) return serialBetween(before, after, tid);
    const anchor = after ?? before!;
    return anchor.serial + (tid - anchor.tid);
  };

  const result: { id: string; serial: number }[] = [];
  for (const o of objekts) {
    const tid = parseInt(o.id);
    const bi = batchIndexOf(tid);
    if (bi === -1) continue;

    const list = anchors[bi]!;
    const serial =
      list.length > 0 ? anchoredSerial(list, tid) : serialStart[bi]! + (tid - batches[bi]!.start);

    if (serial > 0) result.push({ id: o.id, serial });
  }
  return result;
}

type PlacedAnchor = { tid: number; serial: number };

function lowerBound<T>(sorted: T[], value: number, of: (item: T) => number) {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (of(sorted[mid]!) < value) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// The count (serial minus token id) only drops along a batch: a token reserved for another
// collection takes no serial, and nothing adds one.
export function countDrop(a: PlacedAnchor, b: PlacedAnchor, minted: number[]): number | null {
  const between = b.tid - a.tid - 1;
  const drop = between + 1 - (b.serial - a.serial);
  const mintedBetween =
    lowerBound(minted, b.tid, (t) => t) - lowerBound(minted, a.tid + 1, (t) => t);
  const room = Math.min(MAX_UNMINTED_SEPARATORS, between - mintedBetween);
  return drop >= 0 && drop <= room ? drop : null;
}

const countsDown = (a: PlacedAnchor, b: PlacedAnchor) => b.serial - a.serial === a.tid - b.tid;

// Another collection's token takes no serial for certain, an unminted one only perhaps.
function skippedTokens(
  a: PlacedAnchor,
  b: PlacedAnchor,
  minted: number[],
  foreign: ReadonlySet<number>,
): number[] | null {
  const drop = countDrop(a, b, minted);
  if (drop === null) return null;
  const isMinted = (tid: number) => minted[lowerBound(minted, tid, (t) => t)] === tid;
  const middle = (a.tid + b.tid) / 2;
  const skipped: number[] = [];
  const takeNearest = (mayTake: (tid: number) => boolean) => {
    let below = Math.floor(middle);
    let above = below + 1;
    while (skipped.length < drop && (below > a.tid || above < b.tid)) {
      const takeBelow = below > a.tid && (above >= b.tid || middle - below <= above - middle);
      const tid = takeBelow ? below-- : above++;
      if (mayTake(tid)) skipped.push(tid);
    }
  };
  takeNearest((tid) => foreign.has(tid));
  takeNearest((tid) => !foreign.has(tid) && !isMinted(tid));
  return skipped;
}

export function foreignSpans(
  objekts: { id: string; serial: number; mintedAt: string }[],
  batches: Batch[],
  manualAnchors: ManualAnchor[],
): Batch[] {
  const minted = objekts.map((o) => parseInt(o.id));
  return anchorsByBatch(objekts, batches, V1_CUTOFF_MS, manualAnchors).flatMap((list) => {
    const first = list[0];
    const last = list.at(-1);
    if (!first || !last) return [];
    const count = first.serial - first.tid;
    if (list.every((a) => a.serial - a.tid === count)) return [];
    const anchored = new Set(list.map((a) => a.tid));
    const calculated = minted.some((t) => t > first.tid && t < last.tid && !anchored.has(t));
    return calculated ? [{ start: first.tid + 1, end: last.tid - 1 }] : [];
  });
}

function endFromLastAnchor(
  batch: { start: number; end: number },
  start: number,
  anchors: { tid: number; serial: number }[],
) {
  const last = anchors.at(-1);
  return last ? last.serial + (batch.end - last.tid) : start + (batch.end - batch.start);
}

function anchorsByBatch(
  objekts: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
  cutoffMs: number,
  manualAnchors: ManualAnchor[],
) {
  const batchIndexOf = (tid: number) => batches.findIndex((b) => tid >= b.start && tid <= b.end);
  const anchors: { tid: number; serial: number }[][] = batches.map(() => []);
  for (const o of objekts) {
    if (o.serial > 0 && Date.parse(o.mintedAt) < cutoffMs) {
      const tid = parseInt(o.id);
      const bi = batchIndexOf(tid);
      if (bi !== -1) anchors[bi]!.push({ tid, serial: o.serial });
    }
  }
  for (const m of manualAnchors) {
    const bi = batchIndexOf(m.tokenId);
    if (bi !== -1 && !anchors[bi]!.some((a) => a.tid === m.tokenId)) {
      anchors[bi]!.push({ tid: m.tokenId, serial: m.serial });
    }
  }
  for (const list of anchors) list.sort((a, b) => a.tid - b.tid);
  return anchors;
}

export type AnchorGap = {
  batch: number;
  gap: number;
  chained: number;
};

export function anchorGaps(
  objekts: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
  manualAnchors: ManualAnchor[],
): AnchorGap[] {
  const anchors = anchorsByBatch(objekts, batches, V1_CUTOFF_MS, manualAnchors);
  const gaps: AnchorGap[] = [];
  let prevEnd = 0;
  let chained = 0;
  for (let bi = 0; bi < batches.length; bi++) {
    const b = batches[bi]!;
    const first = anchors[bi]![0];
    let start = prevEnd + 1;
    if (first) {
      const anchored = first.serial - (first.tid - b.start);
      if (anchored !== start) gaps.push({ batch: bi, gap: anchored - start, chained });
      start = anchored;
      chained = 0;
    } else {
      chained++;
    }
    prevEnd = endFromLastAnchor(b, start, anchors[bi]!);
  }
  return gaps;
}

export function holdoutExact(
  rows: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
): { total: number; exact: number } {
  const truth = rows.filter((o) => o.serial > 0 && Date.parse(o.mintedAt) < V1_CUTOFF_MS);
  const chained = new Map(
    computeOfflineSerials(truth, batches, 0, []).map((c) => [c.id, c.serial]),
  );
  return {
    total: truth.length,
    exact: truth.filter((o) => chained.get(o.id) === o.serial).length,
  };
}

export function anchorProblem(
  row: { mintedAt: string } | undefined,
  { tokenId, serial }: OwnSerial,
): string | null {
  if (!Number.isInteger(serial) || serial < 1) return `serial ${serial} is below 1`;
  if (!row) return `token ${tokenId} not found in the collection`;
  if (Date.parse(row.mintedAt) < V1_CUTOFF_MS) {
    return `token ${tokenId} was minted before the v1 cutoff; its v1 serial is already authoritative`;
  }
  return null;
}

export function checkStoredSerial(
  rows: { id: string; mintedAt: string }[],
  batches: { start: number; end: number }[],
  entry: OwnSerial,
): string | null {
  const row = rows.find((o) => parseInt(o.id) === entry.tokenId);
  const problem = anchorProblem(row, entry);
  if (problem) return problem;
  if (batches.length === 0) return "the collection has no stored batches yet";
  return batches.some((b) => entry.tokenId >= b.start && entry.tokenId <= b.end)
    ? null
    : `token ${entry.tokenId} is outside every stored batch`;
}

export function checkManualAnchor(
  rows: { id: string; serial: number; mintedAt: string }[],
  batches: { start: number; end: number }[],
  anchor: ManualAnchor,
  stored: ManualAnchor[],
): string | null {
  const problem = checkStoredSerial(rows, batches, anchor);
  if (problem) return problem;
  const batch = batches.find((b) => anchor.tokenId >= b.start && anchor.tokenId <= b.end)!;

  const inBatch = rows.filter((o) => {
    const tid = parseInt(o.id);
    return tid >= batch.start && tid <= batch.end;
  });
  const others = stored.filter((a) => a.tokenId !== anchor.tokenId);
  const before = new Set(
    computeOfflineSerials(inBatch, [batch], V1_CUTOFF_MS, others).map((c) => c.id),
  );
  const after = new Set(
    computeOfflineSerials(inBatch, [batch], V1_CUTOFF_MS, [...others, anchor]).map((c) => c.id),
  );
  for (const o of inBatch) {
    if (after.has(o.id) || !before.has(o.id)) continue;
    const tid = parseInt(o.id);
    return `token ${tid} would get serial ${anchor.serial + (tid - anchor.tokenId)}, below 1`;
  }
  return null;
}

export const BLOCK_SIZE = 100;
const maxGapSeparators = (gapLength: number) => Math.max(6, Math.ceil(gapLength / 200));
export const MAX_UNMINTED_SEPARATORS = 15;
const MAX_RESERVED_GAP = 20000;

export type Batch = { start: number; end: number };

export function discoveryBoundaries(batches: Batch[]): number[] {
  const foreign = new Set<number>();
  for (let i = 0; i + 1 < batches.length; i++) {
    foreign.add(batches[i]!.end + 1);
    foreign.add(batches[i + 1]!.start - 1);
  }
  return [...foreign];
}

export function mayHoldReservedBlocks(gap: Batch): boolean {
  const length = gap.end - gap.start + 1;
  return length >= BLOCK_SIZE && length <= MAX_RESERVED_GAP;
}

export function claimGapBlocks(
  gap: Batch,
  mintedTokenIds: number[],
  presentTokenIds: ReadonlySet<number>,
): Batch[] {
  const gapLength = gap.end - gap.start + 1;
  if (mintedTokenIds.length > maxGapSeparators(gapLength)) return [];

  const mintedIds = mintedTokenIds.toSorted((a, b) => a - b);
  if (mintedIds.some((t) => presentTokenIds.has(t))) return [];

  return wholeBlockRuns(gap, mintedIds);
}

function gapSegment(g: AnchorGap) {
  return { from: Math.max(0, g.batch - g.chained - 1), to: g.batch };
}

const wholeBlocks = (g: AnchorGap) => g.chained > 0 && g.gap % BLOCK_SIZE === 0;

export function anchorGapHoles(batches: Batch[], gaps: AnchorGap[]): Batch[] {
  const holes: Batch[] = [];
  for (const g of gaps) {
    if (!wholeBlocks(g) || g.gap < 0) continue;
    const { from, to } = gapSegment(g);
    for (let i = from; i < to; i++) {
      const hole = { start: batches[i]!.end + 1, end: batches[i + 1]!.start - 1 };
      if (mayHoldReservedBlocks(hole)) holes.push(hole);
    }
  }
  return holes;
}

export function closeAnchorGaps(
  batches: Batch[],
  presentTokenIds: number[],
  gaps: AnchorGap[],
  minted: number[],
): Batch[] {
  const present = new Set(presentTokenIds);
  const mintedSorted = minted.toSorted((a, b) => a - b);
  const claimedAfter = new Map<number, Batch[]>();
  const startOf = new Map<number, number>();

  for (const g of gaps) {
    if (!wholeBlocks(g)) continue;
    const { from, to } = gapSegment(g);

    if (g.gap > 0) {
      const found: { after: number; blocks: Batch[] }[] = [];
      let unreadable = false;
      for (let i = from; i < to; i++) {
        const hole = { start: batches[i]!.end + 1, end: batches[i + 1]!.start - 1 };
        const length = hole.end - hole.start + 1;
        if (length < BLOCK_SIZE) continue;
        const inside = mintedSorted.filter((t) => t >= hole.start && t <= hole.end);
        if (!mayHoldReservedBlocks(hole) || inside.some((t) => present.has(t))) {
          unreadable = true;
          break;
        }
        const blocks = wholeBlockRuns(hole, inside);
        if (blocks.length > 0) found.push({ after: i, blocks });
      }
      if (unreadable || found.length !== 1) continue;
      const { after, blocks } = found[0]!;
      const total = blocks.reduce((n, b) => n + b.end - b.start + 1, 0);
      if (total === g.gap) claimedAfter.set(after, blocks);
      continue;
    }

    const excess = -g.gap;
    const roomy: number[] = [];
    for (let i = g.batch - g.chained; i <= to; i++) {
      const b = batches[i]!;
      let lowest = Infinity;
      for (const t of presentTokenIds) if (t >= b.start && t <= b.end && t < lowest) lowest = t;
      const unminted = Math.min(lowest, b.end + 1) - b.start;
      if (unminted >= excess) roomy.push(i);
    }
    if (roomy.length === 1) startOf.set(roomy[0]!, batches[roomy[0]!]!.start + excess);
  }

  if (claimedAfter.size === 0 && startOf.size === 0) return batches;
  return batches.flatMap((b, i) => {
    const start = startOf.get(i) ?? b.start;
    return [...(start > b.end ? [] : [{ start, end: b.end }]), ...(claimedAfter.get(i) ?? [])];
  });
}

function wholeBlockRuns(hole: Batch, mintedInside: number[]): Batch[] {
  const runs: Batch[] = [];
  let runStart = hole.start;
  for (const t of [...mintedInside, hole.end + 1]) {
    if (t > runStart) runs.push({ start: runStart, end: t - 1 });
    runStart = t + 1;
  }
  const leftover = runs.reduce((n, r) => n + ((r.end - r.start + 1) % BLOCK_SIZE), 0);
  if (leftover > MAX_UNMINTED_SEPARATORS) return [];
  return runs
    .filter((r) => r.end - r.start + 1 >= BLOCK_SIZE)
    .map((r) => ({ start: r.start + ((r.end - r.start + 1) % BLOCK_SIZE), end: r.end }));
}

export function snapBatchLengths(batches: Batch[], presentTokenIds: number[]): Batch[] {
  return batches.map((b, i) => {
    if (i === batches.length - 1) return b;
    if ((b.end - b.start + 1) % BLOCK_SIZE === 0) return b;

    let lowest = Infinity;
    for (const t of presentTokenIds) {
      if (t >= b.start && t <= b.end && t < lowest) lowest = t;
    }
    if (lowest === Infinity) return b;

    const start = b.end - Math.ceil((b.end - lowest + 1) / BLOCK_SIZE) * BLOCK_SIZE + 1;
    return start > b.start ? { start, end: b.end } : b;
  });
}

export function planRediscovery(
  batches: Batch[],
  presentTokenIds: number[],
): { resumeFrom?: number } | null {
  const isCovered = (tokenId: number) =>
    batches.some((r) => tokenId >= r.start && tokenId <= r.end);
  const uncovered =
    batches.length === 0 ? presentTokenIds : presentTokenIds.filter((t) => !isCovered(t));
  if (uncovered.length === 0) return null;

  const frontier = batches[batches.length - 1];
  const canIncremental = frontier !== undefined && uncovered.every((t) => t >= frontier.start);
  return canIncremental ? { resumeFrom: frontier.start } : {};
}

export function probeWindow(
  start: number,
  direction: -1 | 1,
  offset: number,
  maxOffset?: number,
  size = 20,
): number[] {
  const window: number[] = [];
  for (let i = 0; i < size; i++) {
    const step = offset + i + 1;
    if (maxOffset !== undefined && step > maxOffset) break;
    const tokenId = start + direction * step;
    if (direction === -1 && tokenId < 1) break;
    window.push(tokenId);
  }
  return window;
}

export function tokenIdSpans(
  start: number,
  end: number,
): { len: number; lo: number; hi: number }[] {
  const spans = [];
  for (let len = String(start).length; len <= String(end).length; len++) {
    spans.push({
      len,
      lo: Math.max(start, 10 ** (len - 1)),
      hi: Math.min(end, 10 ** len - 1),
    });
  }
  return spans;
}

export function gapSeparators(minted: number[], knownForeign: number[], gap: Batch): number[] {
  const separators = new Set(minted);
  for (const t of knownForeign) if (t >= gap.start && t <= gap.end) separators.add(t);
  return [...separators];
}
