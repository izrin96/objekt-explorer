import { describe, expect, test } from "bun:test";

import {
  causeTally,
  changedPeople,
  changeWindow,
  coupleKey,
  dueGroups,
  fitTests,
  groupOf,
  keepVersions,
  nextOwed,
  PASS_STEPS,
  STEP_MS,
  stillHandled,
  TEST_LIMIT,
  testKey,
  turnedOn,
  unhandled,
  uuidAt,
} from "./want-alert-changes";
import type { MutualQuestion } from "./want-alert-match";

const read = (entries: Record<string, number>) => new Map(Object.entries(entries));
const noRules = (versions: Record<string, number>) => ({
  versions: read(versions),
  ruleVersions: read({}),
});

describe("who changed", () => {
  test("a higher, lower or missing version is a change, and the same one is not", () => {
    const kept = { versions: { up: 4, flushed: 9, gone: 2, same: 3 } };
    expect(changedPeople(kept, noRules({ up: 5, flushed: 1, gone: 0, same: 3 })).full).toEqual([
      "up",
      "flushed",
      "gone",
    ]);
  });

  test("someone seen for the first time is not a change", () => {
    expect(changedPeople({}, noRules({ mina: 7 }))).toEqual({ full: [], ruled: [] });
  });

  test("a read that failed changes no one and keeps the old versions, so the next one differs", () => {
    const kept = { mina: 4 };
    expect(changedPeople({ versions: kept }, null)).toEqual({ full: [], ruled: [] });
    const next = keepVersions(kept, new Map(), ["mina", "rin"]);
    expect(next).toEqual({ mina: 4 });
    expect(changedPeople({ versions: next }, noRules({ mina: 5, rin: 1 })).full).toEqual(["mina"]);
  });

  test("only people who still wait are kept", () => {
    expect(keepVersions({ mina: 4, left: 2 }, read({ mina: 5, left: 3 }), ["mina"])).toEqual({
      mina: 5,
    });
  });

  test("an alert turned on is named, one still off or newly off is not", () => {
    expect(turnedOn(["a:want_match", "b:want_match"], ["b:want_match", "c:want_match"])).toEqual([
      "a:want_match",
    ]);
  });

  test("an arrival already handled is not handled again", () => {
    expect(unhandled([{ id: "1" }, { id: "2" }], ["1"])).toEqual([{ id: "2" }]);
  });

  test("a handled arrival is kept while the window still reads it, and no longer", () => {
    const rows = [{ id: "2" }, { id: "3" }, { id: "4" }];
    expect(stillHandled(rows, ["1", "2"], [{ id: "4" }])).toEqual(["2", "4"]);
  });
});

describe("a rule update apart from other changes", () => {
  const runWith = (
    kept: { versions: Record<string, number>; ruleVersions?: Record<string, number> },
    trade: number,
    rules: number,
  ) => {
    const now = { versions: read({ mina: trade }), ruleVersions: read({ mina: rules }) };
    return {
      ...changedPeople(kept, now),
      next: {
        versions: keepVersions(kept.versions, now.versions, ["mina"]),
        ruleVersions: keepVersions(kept.ruleVersions ?? {}, now.ruleVersions, ["mina"]),
      },
    };
  };
  const before = runWith({ versions: {} }, 7, 2).next;

  test("a rule update alone is no full change", () => {
    const run = runWith(before, 8, 3);
    expect([run.full, run.ruled]).toEqual([[], ["mina"]]);
    expect(runWith(run.next, 8, 3)).toMatchObject({ full: [], ruled: [] });
  });

  test("an edit alone is a full change and no rule update", () => {
    expect(runWith(before, 8, 2)).toMatchObject({ full: ["mina"], ruled: [] });
  });

  test("a rule update and an edit before the same run are a full change", () => {
    expect(runWith(before, 9, 3)).toMatchObject({ full: ["mina"], ruled: ["mina"] });
  });

  test("an edit before a read between a rule update's two bumps is a full change by the next run", () => {
    const between = runWith(before, 8, 3);
    expect(runWith(between.next, 9, 3).full).toEqual(["mina"]);
  });

  test("an edit after a read between a rule update's two bumps is a full change", () => {
    const between = runWith(before, 7, 3);
    expect(runWith(between.next, 9, 3).full).toEqual(["mina"]);
  });

  test("counters lost with Redis are a full change", () => {
    expect(runWith(before, 0, 0).full).toEqual(["mina"]);
  });

  test("counters lost with Redis are a full change for someone only rules had changed", () => {
    const rulesOnly = runWith({ versions: {} }, 4, 4).next;
    expect(runWith(rulesOnly, 0, 0).full).toEqual(["mina"]);
    expect(runWith(rulesOnly, 1, 0).full).toEqual(["mina"]);
  });

  test("rules that changed before the first run that keeps the counter are found", () => {
    expect(runWith({ versions: { mina: 5 } }, 6, 1)).toMatchObject({
      full: [],
      ruled: ["mina"],
    });
  });

  test("someone who did not wait before is neither", () => {
    expect(runWith({ versions: {} }, 9, 4)).toMatchObject({ full: [], ruled: [] });
  });
});

describe("the indexer times to read", () => {
  const now = Date.UTC(2026, 11, 22, 12);
  const minutes = (n: number) => n * 60 * 1000;

  test("from ten minutes before the last run to just ahead of now", () => {
    expect(changeWindow(now - minutes(5), now)).toEqual({
      from: now - minutes(15),
      to: now + minutes(1),
    });
  });

  test("a job stopped for days reads one pass back, since everyone is due by then", () => {
    expect(changeWindow(now - minutes(3 * 24 * 60), now).from).toBe(now - minutes(5 * 60 + 10));
  });

  test("an id made in the window sorts inside its bounds, and one made after it does not", () => {
    const [from, to] = [uuidAt(now), uuidAt(now + 1)];
    const id = Bun.randomUUIDv7("hex", now);
    expect(from <= id && id < to).toBe(true);
    expect(Bun.randomUUIDv7("hex", now + 1) >= to).toBe(true);
    expect(from).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-0000-0000-0{12}$/);
  });
});

describe("the six-hour pass", () => {
  const at = (step: number) => step * STEP_MS + 1000;

  test("each run does its own step, and two runs in one step do it once", () => {
    const first = dueGroups(99, at(100));
    expect([...first.groups]).toEqual([100 % PASS_STEPS]);
    expect(dueGroups(first.step, at(100) + 60_000).groups.size).toBe(0);
  });

  test("a run after 40 minutes does every step it missed", () => {
    expect([...dueGroups(100, at(108)).groups].toSorted((a, b) => a - b)).toEqual(
      [101, 102, 103, 104, 105, 106, 107, 108]
        .map((step) => step % PASS_STEPS)
        .toSorted((a, b) => a - b),
    );
  });

  test("a long stop does each group once, not once per step", () => {
    expect(dueGroups(100, at(1000)).groups.size).toBe(PASS_STEPS);
  });

  test("a clock that went back does nothing and keeps the later step", () => {
    expect(dueGroups(100, at(90))).toEqual({ step: 100, groups: new Set() });
  });

  test("60 steps reach every recipient once", () => {
    const people = Array.from({ length: 2000 }, (_, i) => `user-${i}`);
    const reached = new Map<string, number>();
    let last = 499;
    for (let step = 500; step < 500 + PASS_STEPS; step++) {
      const due = dueGroups(last, at(step));
      last = due.step;
      for (const userId of people) {
        if (due.groups.has(groupOf(userId))) reached.set(userId, (reached.get(userId) ?? 0) + 1);
      }
    }
    expect(reached.size).toBe(people.length);
    expect(new Set(reached.values())).toEqual(new Set([1]));
  });

  test("the groups are about even", () => {
    const sizes = Array.from({ length: PASS_STEPS }, () => 0);
    for (let i = 0; i < 6000; i++) sizes[groupOf(`k${i}QxZ${i * 7}`)]!++;
    expect(Math.max(...sizes)).toBeLessThan(160);
    expect(Math.min(...sizes)).toBeGreaterThan(50);
  });
});

describe("which tests fit", () => {
  const ask = (listId: number, ...partners: string[]): MutualQuestion => ({
    recipientId: `r${listId}`,
    list: { id: listId, slug: `l${listId}` },
    partnerIds: new Set(partners),
  });
  const why = (
    extra: Partial<{
      owed: [number, string][];
      fresh: string[];
      changed: string[];
      touched: string[];
    }> = {},
  ) => ({
    owed: extra.owed ?? [],
    fresh: new Set(extra.fresh),
    changed: new Set(extra.changed),
    touched: new Set(extra.touched),
  });

  test("carried over first, oldest first, then new, changed and the six-hour pass", () => {
    const { now } = fitTests(
      [ask(1, "p"), ask(2, "changed"), ask(3, "n"), ask(4, "o"), ask(5, "o"), ask(6, "p")],
      why({
        owed: [
          [5, "o"],
          [4, "o"],
        ],
        fresh: [testKey(3, "n")],
        changed: ["changed", "r6"],
      }),
    );
    expect(now.map((test) => [test.list.id, test.cause])).toEqual([
      [5, "carried over"],
      [4, "carried over"],
      [3, "new"],
      [2, "changed"],
      [6, "changed"],
      [1, "six-hour"],
    ]);
  });

  test("a couple a rule update touched is tested before the six-hour pass, and no other couple", () => {
    const { now } = fitTests(
      [ask(1, "p"), ask(2, "p"), ask(3, "q")],
      why({ touched: [coupleKey("r2", "p")] }),
    );
    expect(now.map((test) => [test.list.id, test.cause])).toEqual([
      [2, "changed"],
      [1, "six-hour"],
      [3, "six-hour"],
    ]);
  });

  test("a list is one test, as urgent as its most urgent partner", () => {
    const { now } = fitTests([ask(1, "p", "o")], why({ owed: [[1, "o"]] }));
    expect(now).toEqual([{ ...ask(1, "p", "o"), cause: "carried over" }]);
  });

  test("1,400 tests give 1,000 now, and the other 400 go first next time", () => {
    const all = Array.from({ length: 1400 }, (_, i) => ask(i + 1, "p"));
    const first = fitTests(all, why({ fresh: all.map(({ list }) => testKey(list.id, "p")) }));
    expect([first.now.length, first.later.length]).toEqual([TEST_LIMIT, 400]);

    const owed = nextOwed([], first.later);
    const newer = Array.from({ length: 900 }, (_, i) => ask(i + 5001, "p"));
    const second = fitTests(
      [...newer, ...first.later],
      why({ owed, fresh: newer.map(({ list }) => testKey(list.id, "p")) }),
    );
    expect(second.now.slice(0, 400).map((test) => test.list.id)).toEqual(
      first.later.map((test) => test.list.id),
    );
    expect(second.now).toHaveLength(TEST_LIMIT);
    expect(second.later).toHaveLength(300);
  });

  test("the tally counts each cause that had a test", () => {
    const { now } = fitTests(
      [ask(1, "p"), ask(2, "n"), ask(3, "n")],
      why({ fresh: [testKey(2, "n"), testKey(3, "n")] }),
    );
    expect(causeTally(now)).toEqual(
      new Map([
        ["new", 2],
        ["six-hour", 1],
      ]),
    );
  });

  test("a test that failed is owed, ahead of what did not fit this time", () => {
    const owed: [number, string][] = [
      [7, "a"],
      [8, "b"],
    ];
    expect(nextOwed(owed, [ask(20, "x"), ask(8, "b")])).toEqual([
      [8, "b"],
      [20, "x"],
    ]);
  });
});
