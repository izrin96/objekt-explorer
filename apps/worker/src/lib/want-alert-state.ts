import { REPRINTS_FROM } from "./reprint-rule";
import type { Owed } from "./want-alert-changes";

export const OVERLAP_MS = 10 * 60 * 1000;
export const MARK_SPACING_MS = 60 * 1000;
export const WAIT_MS = 24 * 60 * 60 * 1000;

/**
 * `marks` are each run's time and highest visible entry id. An id is assigned when
 * its row is inserted but seen only at commit, so the run re-reads every id above
 * the floor, the mark from at least `OVERLAP_MS` before the previous run;
 * `want_alert_sent` and `want_alert_waiting` absorb the repeats.
 */
export type State = {
  discoverable: number[];
  marks: [number, number][];
  progress?: [number, number][];
  versions?: Record<string, number>;
  ruleVersions?: Record<string, number>;
  ruleFloor?: number;
  /** the `prefKey`s of waiting recipients whose alert was off */
  alertsOff?: string[];
  /** indexer rows already handled that the next run's look-back reads again */
  arrivals?: string[];
  /** Can swap tests still to make, `[list id, partner id]`, oldest first */
  owed?: Owed[];
  /** the last six-hour step done */
  step?: number;
  /** the entry ids still to seed, after the first and up to the second */
  seed?: [number, number] | null;
  /** the highest reprint-job cursor seen: an unmarked copy minted before it is an original */
  decidedUntil?: number;
};

export const needsSeed = (state: State) => state.versions === undefined;

/**
 * The mint times whose marks were decided since the last run. `until` never falls, so a reprint
 * cursor that is lost, unreadable or set back undoes no decision. A state from before this field
 * starts with an empty span: no run before it left a match waiting for a mark.
 */
export function decidedSpan(stored: number | undefined, cursor: string | null) {
  const read = Number(cursor);
  const until = Math.max(stored ?? REPRINTS_FROM, Number.isFinite(read) ? read : REPRINTS_FROM);
  return { from: stored ?? until, until };
}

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

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);
const isString = (value: unknown): value is string => typeof value === "string";
const listOf = (value: unknown, is: (part: unknown) => boolean) =>
  Array.isArray(value) && value.every(is);
const isVersions = (value: unknown) =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  Object.values(value).every(isNumber);
const isOwed = (value: unknown) =>
  Array.isArray(value) && value.length === 2 && isNumber(value[0]) && isString(value[1]);

export function parseState(value: unknown): State | null {
  if (typeof value !== "object" || value === null) return null;
  const state = value as Partial<State>;
  if (!Array.isArray(state.discoverable) || !listOf(state.marks, isMark)) return null;
  const readable =
    (state.versions === undefined || isVersions(state.versions)) &&
    (state.ruleVersions === undefined || isVersions(state.ruleVersions)) &&
    (state.ruleFloor === undefined || isNumber(state.ruleFloor)) &&
    (state.alertsOff === undefined || listOf(state.alertsOff, isString)) &&
    (state.arrivals === undefined || listOf(state.arrivals, isString)) &&
    (state.owed === undefined || listOf(state.owed, isOwed)) &&
    (state.step === undefined || isNumber(state.step)) &&
    (state.seed === undefined || state.seed === null || isMark(state.seed)) &&
    (state.decidedUntil === undefined || isNumber(state.decidedUntil));
  return readable ? (value as State) : null;
}
