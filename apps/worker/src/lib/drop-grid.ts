import { type Batch, BLOCK_SIZE, MAX_UNMINTED_SEPARATORS } from "./serial-math";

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
  return { slots, grid: gridOf(region, slots[0]!, [...memberTokens.keys()]) };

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
  return { slots, grid: gridOf(region, slots[0]!, [...memberTokens.keys()]) };

  function fits(slot: number) {
    const { end } = gridEnd(region, slot);
    const next = foreign.find((f) => f > end);
    if (next === undefined || next - end - 1 > MAX_RUN_SLACK) return false;
    if (tokens.some((t) => t > end && t < next)) return false;
    return eachInOwnSlot(owned, n, slot);
  }
}

const MIN_PARTIAL_MEMBERS = 5;
// A separator that never minted beside a drop shifts its start or end by a token, and then only an
// odd size such as 101 fits a drop of 100. Every size still competes, so 101 beside 100 is no fit.
const PARTIAL_SLOT_STEP = 10;

export function partialPossible(minted: number, roster: number) {
  return minted >= MIN_PARTIAL_MEMBERS && minted >= roster / 2 && minted < roster;
}

export const START_LOOKBACK = BLOCK_SIZE + 1;

// Cosmo reserves whole 100-token blocks, so when a start follows separators inside a member's own
// slot, the block below them is that member's too and holds no other collection's mint.
export function startsAfterAnotherBlock(start: number, othersBelow: number[]) {
  return othersBelow.some(
    (t) => t >= start - START_LOOKBACK && t < start - MAX_UNMINTED_SEPARATORS,
  );
}

export function partialReadUntil(start: number, firstTokens: number[], roster: number) {
  const largest = Math.min(
    MAX_SLOT,
    ...firstTokens.slice(1).map((t, i) => Math.floor((t - start) / (i + 1))),
  );
  return start + roster * largest + MAX_SLOT;
}

export function fitDropOrPartial(
  region: DropRegion,
  drop: { pinned: boolean; startProven: boolean; roster: number },
): { slots: number[]; grid: DropGrid | null; partial: boolean } {
  const full = fitDropGrid(region);
  if (full.slots.length > 0 || !drop.pinned || !drop.startProven) {
    return { ...full, partial: false };
  }
  const { slots, grid } = fitPartialGrid(region, drop.roster);
  return { slots, grid, partial: grid !== null };
}

export function fitPartialGrid(
  region: DropRegion,
  roster: number,
): { slots: number[]; grid: DropGrid | null } {
  const { start, memberTokens, foreign, readUntil } = region;
  if (!partialPossible(memberTokens.length, roster)) return { slots: [], grid: null };

  const positions = memberTokens.map((): number[] => []);
  for (const { pos, member } of ownedPositions(region)) positions[member]!.push(pos);
  const firstSibling = region.siblings?.find((t) => t >= start);

  const fitted: { slot: number; indexes: number[]; mayBeTooSmall: boolean }[] = [];
  for (let slot = 1; slot <= MAX_SLOT; slot++) {
    const indexes = slotIndexes(slot);
    if (!indexes) continue;
    const stray = strayPosition(slot, indexes);
    if (!worksForACount(slot, indexes, stray)) continue;
    fitted.push({ slot, indexes, mayBeTooSmall: stray < roster * slot });
  }
  const slots = fitted.map((f) => f.slot);
  const [only] = fitted;
  if (!only || fitted.length > 1 || only.mayBeTooSmall || only.slot % PARTIAL_SLOT_STEP !== 0) {
    return { slots, grid: null };
  }
  return { slots, grid: gridOf(region, only.slot, only.indexes) };

  function slotIndexes(slot: number) {
    const indexes: number[] = [];
    for (const own of positions) {
      if (own[0] === undefined) return null;
      const index = Math.floor(own[0] / slot);
      const previous = indexes.at(-1);
      if (previous === undefined ? index !== 0 : index <= previous) return null;
      indexes.push(index);
    }
    return indexes;
  }

  function strayPosition(slot: number, indexes: number[]) {
    return Math.min(
      ...positions.map((own, m) => own.find((p) => p >= (indexes[m]! + 1) * slot) ?? Infinity),
    );
  }

  function worksForACount(slot: number, indexes: number[], stray: number) {
    for (let count = indexes.at(-1)! + 1; count <= roster; count++) {
      if (stray < count * slot) return false;
      const { token: end, separators } = realAt(start, foreign, count * slot - 1);
      if (end + 1 > readUntil || (firstSibling !== undefined && firstSibling <= end)) return false;
      if (foreign[separators] === end + 1) return true;
    }
    return false;
  }
}

export type OpenDropStep =
  | { action: "none"; why: "no fit" | "not start-pinned" | "members still to mint" }
  | { action: "write" | "write and mark" };

export function openDropStep(fit: {
  fitted: boolean;
  partial: boolean;
  pinned: boolean;
  complete: boolean;
}): OpenDropStep {
  if (!fit.fitted) return { action: "none", why: "no fit" };
  if (!fit.pinned) return { action: "none", why: "not start-pinned" };
  if (fit.partial) return { action: "write" };
  if (!fit.complete) return { action: "none", why: "members still to mint" };
  return { action: "write and mark" };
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

function gridOf(region: DropRegion, slot: number, indexes: number[]): DropGrid {
  const { start, foreign } = region;
  const { token: end, separators } = realAt(start, foreign, (indexes.at(-1)! + 1) * slot - 1);
  const ranges = indexes.map((m) => {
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
