export const OVERLAP_MS = 10 * 60 * 1000;
export const MARK_SPACING_MS = 60 * 1000;
export const RECHECK_MS = 24 * 60 * 60 * 1000;
export const RECHECK_LIMIT = 20_000;
export const MUTUAL_RECHECK_LIMIT = 5_000;

/**
 * `marks` are each run's time and highest visible entry id. An id is assigned when
 * its row is inserted but seen only at commit, so the run re-reads every id above
 * the floor, the mark from at least `OVERLAP_MS` before the previous run;
 * `want_alert_sent` absorbs the repeats.
 */
export type State = {
  discoverable: number[];
  marks: [number, number][];
  progress?: [number, number][];
  recheck?: [number, number][];
  mutualRecheck?: [number, number][];
};

type Mark = [number, number];

function anchorIndex(marks: Mark[]) {
  const newest = marks.at(-1);
  if (!newest) return -1;
  return marks.findLastIndex(([at]) => at <= newest[0] - OVERLAP_MS);
}

export function overlapFloor(marks: Mark[], cursor: number) {
  const anchor = marks[anchorIndex(marks)] ?? marks[0];
  return Math.min(cursor, anchor?.[1] ?? cursor);
}

export function keepMarks(marks: Mark[], mark: Mark) {
  const newest = marks.at(-1);
  const next = newest && mark[0] - newest[0] < MARK_SPACING_MS ? marks : [...marks, mark];
  return next.slice(Math.max(anchorIndex(next), 0));
}

function isMark(value: unknown): value is Mark {
  return (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((part) => typeof part === "number" && Number.isFinite(part))
  );
}

export function parseState(value: unknown): State | null {
  if (typeof value !== "object" || value === null) return null;
  const { discoverable, marks, recheck, mutualRecheck } = value as Partial<State>;
  if (!Array.isArray(discoverable) || !Array.isArray(marks) || !marks.every(isMark)) return null;
  for (const list of [recheck, mutualRecheck]) {
    if (list !== undefined && !(Array.isArray(list) && list.every(isMark))) return null;
  }
  return value as State;
}

export function nextRecheck(
  previous: [number, number][],
  unowned: number[],
  nowMs: number,
  limit = RECHECK_LIMIT,
) {
  const firstSeen = new Map(previous);
  const kept = [...new Set(unowned)]
    .map((id): [number, number] => [id, firstSeen.get(id) ?? nowMs])
    .filter(([, at]) => nowMs - at < RECHECK_MS)
    .toSorted((a, b) => a[1] - b[1] || a[0] - b[0]);
  const dropped = Math.max(kept.length - limit, 0);
  return { recheck: kept.slice(dropped), dropped };
}
