import type { Batch } from "./serial-math";

export const MAX_SLOT = 5000;

export type DropRegion = {
  start: number;
  memberTokens: number[][];
  foreign: number[];
  readUntil: number;
  siblings?: number[];
};

export type DropGrid = {
  slot: number;
  end: number;
  separators: number;
  ranges: Batch[][];
};

export function fitDropGrid(region: DropRegion): { slots: number[]; grid: DropGrid | null } {
  const { start, memberTokens, foreign, readUntil } = region;
  const n = memberTokens.length;
  if (n < 2) return { slots: [], grid: null };

  const owned = ownedPositions(region);
  const firstSibling = region.siblings?.find((t) => t >= start);

  const firstOfNext = memberTokens[1]![0]!;
  const lastOfFirst = memberTokens[0]!.filter((t) => t < firstOfNext).at(-1);
  const minSlot =
    lastOfFirst === undefined ? 1 : lastOfFirst - start - foreignBelow(foreign, lastOfFirst) + 1;

  const slots: number[] = [];
  for (let slot = Math.max(1, minSlot); slot <= MAX_SLOT; slot++) {
    if (fits(slot)) slots.push(slot);
  }
  if (slots.length !== 1) return { slots, grid: null };
  return { slots, grid: gridOf(region, slots[0]!) };

  function fits(slot: number) {
    const { end, separators } = gridEnd(region, slot);
    if (end + 1 > readUntil || foreign[separators] !== end + 1) return false;
    if (firstSibling !== undefined && firstSibling <= end) return false;
    return eachInOwnSlot(owned, n, slot);
  }
}

const MAX_RUN_SLACK = 9;

export function fitMemberRun(region: DropRegion): { slots: number[]; grid: DropGrid | null } {
  const { memberTokens, foreign } = region;
  const n = memberTokens.length;
  if (n < 2) return { slots: [], grid: null };

  const owned = ownedPositions(region);
  const tokens = memberTokens.flat().sort((a, b) => a - b);

  const slots: number[] = [];
  for (let slot = 10; slot <= MAX_SLOT; slot += 10) {
    if (fits(slot)) slots.push(slot);
  }
  if (slots.length !== 1) return { slots, grid: null };
  return { slots, grid: gridOf(region, slots[0]!) };

  function fits(slot: number) {
    const { end } = gridEnd(region, slot);
    const next = foreign.find((f) => f > end);
    if (next === undefined || next - end - 1 > MAX_RUN_SLACK) return false;
    if (tokens.some((t) => t > end && t < next)) return false;
    return eachInOwnSlot(owned, n, slot);
  }
}

function foreignBelow(foreign: number[], t: number) {
  let lo = 0;
  let hi = foreign.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (foreign[mid]! < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function realAt(start: number, foreign: number[], pos: number) {
  let k = 0;
  while (k < foreign.length && foreign[k]! <= start + pos + k) k++;
  return { token: start + pos + k, separators: k };
}

function ownedPositions({ start, memberTokens, foreign }: DropRegion) {
  return memberTokens
    .flatMap((tokens, member) =>
      tokens
        .filter((t) => t >= start)
        .map((t) => ({ pos: t - start - foreignBelow(foreign, t), member })),
    )
    .sort((a, b) => a.pos - b.pos);
}

function gridEnd({ start, memberTokens, foreign }: DropRegion, slot: number) {
  const { token, separators } = realAt(start, foreign, memberTokens.length * slot - 1);
  return { end: token, separators };
}

function eachInOwnSlot(owned: { pos: number; member: number }[], n: number, slot: number) {
  const total = n * slot;
  const seen = Array.from({ length: n }, () => false);
  for (const { pos, member } of owned) {
    if (pos >= total) break;
    if (Math.floor(pos / slot) !== member) return false;
    seen[member] = true;
  }
  return seen.every(Boolean);
}

function gridOf(region: DropRegion, slot: number): DropGrid {
  const { start, memberTokens, foreign } = region;
  const { end, separators } = gridEnd(region, slot);
  const ranges = memberTokens.map((_, m) => {
    const lo = realAt(start, foreign, m * slot).token;
    const hi = realAt(start, foreign, (m + 1) * slot - 1).token;
    const pieces: Batch[] = [];
    let from = lo;
    for (const f of foreign) {
      if (f < lo || f > hi) continue;
      if (f > from) pieces.push({ start: from, end: f - 1 });
      from = f + 1;
    }
    if (from <= hi) pieces.push({ start: from, end: hi });
    return pieces;
  });
  return { slot, end, separators, ranges };
}

export function insideDrop(batch: Batch, drop: { start: number; end: number }) {
  return batch.start >= drop.start && batch.end <= drop.end;
}

export function mergeGridRanges(
  batches: Batch[],
  slotRanges: Batch[],
  drop: { start: number; end: number },
  tokens: number[],
): Batch[] {
  const kept: Batch[] = [];
  for (const b of batches) {
    if (b.end < drop.start || b.start > drop.end) {
      kept.push(b);
      continue;
    }
    if (b.end > drop.end) {
      const next = tokens.find((t) => t > drop.end && t <= b.end);
      if (next !== undefined) kept.push({ start: next, end: b.end });
    }
  }
  return [...kept, ...slotRanges].sort((a, b) => a.start - b.start);
}

export function rosterComplete(minted: number, otherDropSizes: number[]): boolean {
  return otherDropSizes.length > 0 && minted >= Math.max(...otherDropSizes);
}
