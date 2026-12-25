import { describe, expect, test } from "bun:test";

import {
  anyTop,
  byCollection,
  copiesLeft,
  countOf,
  groupRows,
  mergeCounts,
  putBack,
  takeOut,
  takeOutAdded,
  takeOutAll,
  totalOf,
  withCount,
} from "./quantity";

type Counted = { key: string; count?: number; skip?: readonly string[] };
const any: Counted = { key: "any:204z" };
const specific: Counted = { key: "537" };

describe("totalOf", () => {
  test("an any-copy pick counts its copies, any other pick one", () => {
    expect(totalOf([{ ...any, count: 3 }, specific])).toBe(4);
  });
});

describe("copiesLeft", () => {
  const picks = [
    { collectionSlug: "204z", objektId: "537" },
    { collectionSlug: "204z", objektId: null },
    { collectionSlug: "301a", objektId: "12" },
  ];

  test("copies already named by serial in the same collection are not spare twice", () => {
    expect(copiesLeft(picks, "204z", 3)).toBe(2);
  });

  test("never below zero", () => {
    expect(copiesLeft(picks, "204z", 1)).toBe(0);
  });
});

describe("withCount", () => {
  test("a pick not held joins", () => {
    const next = withCount(new Map(), any, 1, 3, 50);
    expect(countOf(next.get(any.key)!)).toBe(1);
  });

  test("stops at the copies spare", () => {
    const held = new Map([[any.key, { ...any, count: 1 }]]);
    expect(withCount(held, any, 9, 3, 50).get(any.key)?.count).toBe(3);
  });

  test("stops at the side's limit", () => {
    const held = new Map<string, Counted>([
      [any.key, { ...any, count: 2 }],
      [specific.key, specific],
    ]);
    expect(withCount(held, any, 3, 9, 3).get(any.key)?.count).toBe(2);
  });

  test("a count above what is spare now can still come down", () => {
    const held = new Map([[any.key, { ...any, count: 4 }]]);
    expect(withCount(held, any, 3, 2, 50).get(any.key)?.count).toBe(3);
  });

  test("zero takes the pick out", () => {
    const held = new Map([[any.key, any]]);
    expect(withCount(held, any, 0, 3, 50).has(any.key)).toBe(false);
  });

  test("a pick not held, with nothing spare, stays out", () => {
    expect(withCount(new Map(), any, 1, 0, 50).has(any.key)).toBe(false);
  });
});

describe("takeOut", () => {
  const ask: Counted = { key: "any:204z", count: 3 };

  test("a resolved copy takes its ask down by one", () => {
    expect(takeOut([ask], { key: "537", replaces: ask.key })).toEqual([
      { ...ask, count: 2, skip: ["537"] },
    ]);
  });

  test("a resolved copy taken out is skipped by its ask from then on", () => {
    const once = takeOut([ask], { key: "537", replaces: ask.key });
    expect(takeOut(once, { key: "538", replaces: ask.key })).toEqual([
      { ...ask, count: 1, skip: ["537", "538"] },
    ]);
  });

  test("an ask's unfilled rest takes it down to what was filled", () => {
    expect(takeOut([ask], { key: ask.key, count: 2 })).toEqual([{ ...ask, count: 1 }]);
  });

  test("any other row leaves whole", () => {
    expect(takeOut([ask, specific], specific)).toEqual([ask]);
    expect(takeOut([ask], ask)).toEqual([]);
  });
});

describe("takeOutAll", () => {
  test("several rows at once, a resolved copy taking its ask down by one", () => {
    const ask: Counted = { key: "any:204z", count: 3 };
    const other: Counted = { key: "12" };
    const kept: Counted = { key: "77" };
    expect(takeOutAll([ask, other, kept], [{ key: "537", replaces: ask.key }, other])).toEqual([
      { ...ask, count: 2, skip: ["537"] },
      kept,
    ]);
  });

  test("two resolved copies of one ask take it down by two", () => {
    const ask: Counted = { key: "any:204z", count: 2 };
    expect(
      takeOutAll(
        [ask],
        [
          { key: "537", replaces: ask.key },
          { key: "538", replaces: ask.key },
        ],
      ),
    ).toEqual([]);
  });
});

describe("takeOutAdded", () => {
  test("takes every pick the matches added and leaves the sender's own", () => {
    const own: Counted = { key: "2210" };
    const added = [{ key: "537" }, { key: "any:302z", count: 2 }];
    expect(takeOutAdded([...added, own], new Set(["537", "any:302z", "88"]))).toEqual({
      taken: added,
      left: [own],
    });
  });
});

describe("putBack", () => {
  test("the taken picks come back first, the sender's since after them", () => {
    const since: Counted = { key: "77" };
    expect(putBack([since], [{ key: "537" }, { key: "88" }])).toEqual([
      { key: "537" },
      { key: "88" },
      since,
    ]);
  });

  test("a pick the side holds again stays as it is now", () => {
    const again: Counted = { key: "any:302z", count: 3 };
    expect(putBack([again], [{ key: "any:302z", count: 1 }, { key: "537" }])).toEqual([
      { key: "537" },
      again,
    ]);
  });
});

describe("groupRows", () => {
  test("repeats of one key are one row with their count, in first-seen order", () => {
    const rows = groupRows(["any:a", "1", "any:a"], (key) => key);
    expect(rows.map((row) => [row.key, row.count])).toEqual([
      ["any:a", 2],
      ["1", 1],
    ]);
  });
});

describe("mergeCounts", () => {
  test("the same any copy twice is one pick of two", () => {
    expect(mergeCounts([any, specific, any])).toEqual([{ ...any, count: 2 }, specific]);
  });
});

describe("anyTop", () => {
  const slug = "204z";
  const named = (...ids: string[]) => ids.map((id) => ({ collectionSlug: slug, objektId: id }));
  const mixed = { collectionSlug: slug, copies: 4, bySerial: false, hidden: 2 };
  const shownOnly = { collectionSlug: slug, copies: 3, bySerial: false, hidden: 0 };

  test("copies only Any serial reaches stay the top whatever serials are picked", () => {
    expect(anyTop(mixed, [])).toBe(2);
    expect(anyTop(mixed, named("615", "1077"))).toBe(2);
  });

  test("a shown-only collection allows one until every serial is picked, then none", () => {
    expect(anyTop(shownOnly, [])).toBe(1);
    expect(anyTop(shownOnly, named("1", "2"))).toBe(1);
    expect(anyTop(shownOnly, named("1", "2", "3"))).toBe(0);
  });

  test("serials the side names take from the hidden count, which stays the cap", () => {
    const all = { collectionSlug: slug, copies: 4, bySerial: false, hidden: 4 };
    expect(anyTop(all, named("1", "2"))).toBe(2);
  });

  test("serials checked beside the hidden count leave it when the copies still cover it", () => {
    const shown = { collectionSlug: slug, copies: 4, bySerial: false, hidden: 2 };
    expect(anyTop(shown, named("615", "1077"))).toBe(2);
  });

  test("a count already held can only come down", () => {
    const held = { collectionSlug: slug, objektId: null, count: 3 };
    expect(anyTop(shownOnly, [held])).toBe(3);
    expect(anyTop(shownOnly, [held, ...named("1", "2", "3")])).toBe(3);
  });

  test("a server from before `hidden` is read as bySerial ? 0 : copies", () => {
    const { hidden: _, ...old } = mixed;
    expect(anyTop(old, [])).toBe(4);
    expect(anyTop({ ...old, bySerial: true }, [])).toBe(1);
  });

  test("picks of another collection change nothing", () => {
    expect(anyTop(shownOnly, [{ collectionSlug: "other", objektId: "9" }])).toBe(1);
  });
});

describe("byCollection", () => {
  const pick = (collectionSlug: string, serial: number | null, objektId?: string | null) => ({
    collectionSlug,
    serial,
    objektId: objektId === undefined ? `${collectionSlug}-${serial}` : objektId,
  });

  test("collections keep the order they first appear, each with its any pick first", () => {
    const picks = [pick("b", 9), pick("a", 2), pick("b", null, null), pick("a", 1)];
    expect(byCollection(picks).map((p) => [p.collectionSlug, p.serial])).toEqual([
      ["b", null],
      ["b", 9],
      ["a", 1],
      ["a", 2],
    ]);
  });

  test("serials ascend, and a copy without one comes last", () => {
    const picks = [pick("a", 300), pick("a", null, "t1"), pick("a", 12)];
    expect(byCollection(picks).map((p) => p.serial)).toEqual([12, 300, null]);
  });

  test("leaves the picks it was given as they were", () => {
    const picks = [pick("a", 2), pick("a", 1)];
    byCollection(picks);
    expect(picks.map((p) => p.serial)).toEqual([2, 1]);
  });
});

describe("picks of a set beside loose copies", () => {
  const picks = [
    { collectionSlug: "204z", objektId: "537", setId: 7 },
    { collectionSlug: "204z", objektId: null, setId: 8, count: 2 },
  ];

  test("take no loose copy and hold no any pick", () => {
    expect(copiesLeft(picks, "204z", 1)).toBe(1);
    const item = { collectionSlug: "204z", copies: 1, bySerial: false, hidden: 1 };
    expect(anyTop(item, picks)).toBe(1);
  });
});
