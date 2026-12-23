import type { MutualQuestion } from "./want-alert-match";

export const STEP_MS = 5 * 60 * 1000;
/** Every recipient's matches are tested once in this many steps: five hours, inside the six promised. */
export const PASS_STEPS = 60;
export const TEST_LIMIT = 1000;

/** How long after its id was made an indexer row can still be committing. */
const LOOK_BACK_MS = 10 * 60 * 1000;
const CLOCK_SKEW_MS = 60 * 1000;

type Versions = Readonly<Record<string, number>>;

/** The indexer times to read for a run. A gap longer than the pass needs no more: everyone is due. */
export function changeWindow(lastRunMs: number, nowMs: number) {
  return {
    from: Math.max(lastRunMs, nowMs - PASS_STEPS * STEP_MS) - LOOK_BACK_MS,
    to: nowMs + CLOCK_SKEW_MS,
  };
}

/** The lowest UUIDv7 of a millisecond, so two of them bound a primary-key range by index time. */
export function uuidAt(ms: number) {
  const hex = Math.floor(ms).toString(16).padStart(12, "0");
  return `${hex.slice(0, 8)}-${hex.slice(8)}-0000-0000-000000000000`;
}

/** A rule update moves both counters, so the first less the second moves only for another change. */
export function splitVersions(
  userIds: readonly string[],
  trade: readonly (string | null)[],
  rules: readonly (string | null)[],
) {
  const versions = new Map<string, number>();
  const ruleVersions = new Map<string, number>();
  for (const [i, userId] of userIds.entries()) {
    const ruleVersion = Number(rules[i] ?? 0);
    versions.set(userId, Number(trade[i] ?? 0) - ruleVersion);
    ruleVersions.set(userId, ruleVersion);
  }
  return { versions, ruleVersions };
}

/**
 * The people whose rules added or removed wants. Someone who waited before the counter was kept
 * counts from 0, since rules can change between a deploy and the first run after it.
 */
export function changedRules(
  keptVersions: Versions,
  keptRules: Versions,
  read: ReadonlyMap<string, number> | null,
) {
  const kept = Object.keys(keptVersions).map((userId) => [userId, keptRules[userId] ?? 0]);
  return changedVersions(Object.fromEntries(kept), read);
}

/**
 * The people whose version moved. A lower one counts, since a counter that expired or was flushed
 * starts again from nothing. Someone with no version kept is new here, which is not a change.
 */
export function changedVersions(kept: Versions, read: ReadonlyMap<string, number> | null) {
  if (read === null) return [];
  return [...read].flatMap(([userId, version]) =>
    kept[userId] === undefined || kept[userId] === version ? [] : [userId],
  );
}

/** The versions to keep. One that could not be read stays as it was, so the next read still differs. */
export function keepVersions(
  kept: Versions,
  read: ReadonlyMap<string, number>,
  waiting: Iterable<string>,
): Record<string, number> {
  const next: Record<string, number> = {};
  for (const userId of waiting) {
    const version = read.get(userId) ?? kept[userId];
    if (version !== undefined) next[userId] = version;
  }
  return next;
}

export function turnedOn(keptOff: readonly string[], offNow: readonly string[]) {
  const off = new Set(offNow);
  return keptOff.filter((key) => !off.has(key));
}

export function unhandled<T extends { id: string }>(
  rows: readonly T[],
  handled: readonly string[],
) {
  const done = new Set(handled);
  return rows.filter((row) => !done.has(row.id));
}

/** The ids to keep as handled: only those the window still reads, so the list cannot grow. */
export function stillHandled(
  rows: readonly { id: string }[],
  before: readonly string[],
  now: readonly { id: string }[],
) {
  const done = new Set([...before, ...now.map((row) => row.id)]);
  return rows.flatMap((row) => (done.has(row.id) ? [row.id] : []));
}

/** Which of the `PASS_STEPS` groups a recipient is in; the same on every run and machine. */
export function groupOf(userId: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < userId.length; i++) {
    hash = Math.imul(hash ^ userId.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash % PASS_STEPS;
}

/** The groups due since the last step done; a run after a gap does every one it missed. */
export function dueGroups(last: number | undefined, nowMs: number) {
  const step = Math.floor(nowMs / STEP_MS);
  const missed = Math.min(Math.max(step - (last ?? step - 1), 0), PASS_STEPS);
  const groups = new Set<number>();
  for (let i = 0; i < missed; i++) groups.add((step - i) % PASS_STEPS);
  return { step: Math.max(step, last ?? step), groups };
}

export const CAUSES = ["carried over", "new", "changed", "six-hour"] as const;
export type Cause = (typeof CAUSES)[number];
export type Test = MutualQuestion & { cause: Cause };
export type Owed = [listId: number, partnerId: string];
export type Couple = [userId: string, otherId: string];

export const testKey = (listId: number, partnerId: string) => `${listId}:${partnerId}`;
export const coupleKey = (userId: string, otherId: string) => `${userId}:${otherId}`;

/** One test asks for one list, whatever its partners, so it goes as early as its most urgent one. */
export function fitTests(
  questions: readonly MutualQuestion[],
  why: {
    owed: readonly Owed[];
    fresh: ReadonlySet<string>;
    changed: ReadonlySet<string>;
    /** by `coupleKey`, recipient first */
    touched: ReadonlySet<string>;
  },
): { now: Test[]; later: Test[] } {
  const owedAt = new Map(why.owed.map(([listId, partnerId], i) => [testKey(listId, partnerId), i]));
  const ranked = questions.map((question) => {
    let cause: Cause = "six-hour";
    let age = Infinity;
    const raise = (to: Cause) => {
      if (CAUSES.indexOf(to) < CAUSES.indexOf(cause)) cause = to;
    };
    for (const partnerId of question.partnerIds) {
      const key = testKey(question.list.id, partnerId);
      const at = owedAt.get(key);
      if (at !== undefined) {
        raise("carried over");
        age = Math.min(age, at);
      } else if (why.fresh.has(key)) raise("new");
      else if (
        why.changed.has(partnerId) ||
        why.changed.has(question.recipientId) ||
        why.touched.has(coupleKey(question.recipientId, partnerId))
      ) {
        raise("changed");
      }
    }
    return { test: { ...question, cause }, rank: CAUSES.indexOf(cause), age };
  });
  const ordered = ranked
    .toSorted((a, b) => a.rank - b.rank || (a.age === b.age ? 0 : a.age - b.age))
    .map(({ test }) => test);
  return { now: ordered.slice(0, TEST_LIMIT), later: ordered.slice(TEST_LIMIT) };
}

export function causeTally(tests: readonly Pick<Test, "cause">[]) {
  const tally = new Map<Cause, number>();
  for (const { cause } of tests) tally.set(cause, (tally.get(cause) ?? 0) + 1);
  return tally;
}

export function nextOwed(
  owed: readonly Owed[],
  leftOver: readonly Pick<MutualQuestion, "list" | "partnerIds">[],
): Owed[] {
  const left = new Map<string, Owed>();
  for (const { list, partnerIds } of leftOver) {
    for (const partnerId of partnerIds) left.set(testKey(list.id, partnerId), [list.id, partnerId]);
  }
  const before = owed.filter(([listId, partnerId]) => left.has(testKey(listId, partnerId)));
  for (const [listId, partnerId] of before) left.delete(testKey(listId, partnerId));
  return [...before, ...left.values()];
}
