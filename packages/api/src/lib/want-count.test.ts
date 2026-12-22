import { describe, expect, test } from "bun:test";

import { countChange, firstCollections, fitWants, receivedRows } from "./want-count";

const times = <T>(n: number, make: (i: number) => T) =>
  Array.from({ length: n }, (_, i) => make(i));

describe("countChange", () => {
  const row = (id: number, slug: string, ratio: number | null = null) => ({
    id,
    slug,
    ratio,
    createdAt: `day ${id}`,
  });

  test("raising adds the difference and removes nothing", () => {
    const change = countChange([row(1, "a")], ["a"], 3);
    expect(change.add.map((r) => r.slug)).toEqual(["a", "a"]);
    expect(change).toMatchObject({ missing: [], removeIds: [] });
  });

  test("an added row copies the collection's highest ratio and newest time", () => {
    const rows = [row(1, "a", 2), row(2, "a", 4), row(3, "a"), row(4, "b", 5)];
    expect(countChange(rows, ["a"], 4).add).toEqual([{ slug: "a", ratio: 4, createdAt: "day 3" }]);
  });

  test("lowering keeps the oldest rows", () => {
    const rows = [row(1, "a"), row(2, "b"), row(3, "a"), row(4, "a")];
    expect(countChange(rows, ["a"], 1)).toEqual({ missing: [], removeIds: [3, 4], add: [] });
  });

  test("a collection already at the count is left alone", () => {
    const rows = [row(1, "a"), row(2, "a")];
    expect(countChange(rows, ["a"], 2)).toEqual({ missing: [], removeIds: [], add: [] });
  });

  test("a collection above the limit comes down to it", () => {
    const rows = times(25, (i) => row(i + 1, "a"));
    expect(countChange(rows, ["a"], 20)).toEqual({
      missing: [],
      removeIds: [21, 22, 23, 24, 25],
      add: [],
    });
  });

  test("a collection with no row is missing", () => {
    expect(countChange([row(1, "a")], ["a", "b"], 1)).toEqual({
      missing: ["b"],
      removeIds: [],
      add: [],
    });
  });

  test("a slug sent twice counts once", () => {
    expect(countChange([row(1, "a")], ["a", "a"], 2).add).toHaveLength(1);
  });
});

describe("fitWants", () => {
  const held = (slug: string, count: number, ratio: number | null = null) =>
    times(count, () => ({ slug, ratio }));

  test("skipping duplicates adds only collections not there", () => {
    expect(fitWants(["a", "b"], held("a", 1), true)).toEqual({
      add: [{ slug: "b", ratio: null }],
      skipped: 1,
      overLimit: 0,
    });
  });

  test("skipping duplicates adds a slug sent several times once", () => {
    const fit = fitWants(["a", "a", "a"], [], true);
    expect(fit.add).toHaveLength(1);
    expect(fit.skipped).toBe(2);
  });

  test("not skipping adds one copy for each slug sent", () => {
    const fit = fitWants(["a", "a", "b"], held("a", 1), false);
    expect(fit.add.map((r) => r.slug)).toEqual(["a", "a", "b"]);
    expect(fit).toMatchObject({ skipped: 0, overLimit: 0 });
  });

  test("an added row copies the collection's highest ratio", () => {
    const wants = [...held("a", 1, 2), ...held("a", 1), ...held("b", 1, 5)];
    expect(fitWants(["a", "c"], wants, false).add).toEqual([
      { slug: "a", ratio: 2 },
      { slug: "c", ratio: null },
    ]);
  });

  test("copies past the limit are left out", () => {
    const fit = fitWants(["a", "a", "a"], held("a", 19), false);
    expect(fit.add).toHaveLength(1);
    expect(fit).toMatchObject({ skipped: 0, overLimit: 2 });
  });

  test("a collection already past the limit takes no more", () => {
    expect(fitWants(["a"], held("a", 30), false)).toEqual({ add: [], skipped: 0, overLimit: 1 });
  });
});

describe("receivedRows", () => {
  const leg = (verifiedAt: number, slug = "a", userId = "me") => ({ userId, slug, verifiedAt });
  const row = (id: number, createdAt: number, { listId = 1, slug = "a", userId = "me" } = {}) => ({
    id,
    userId,
    listId,
    slug,
    createdAt,
  });

  test("one leg takes the oldest row", () => {
    expect(receivedRows([leg(10)], [row(1, 3), row(2, 1), row(3, 2)])).toEqual([2]);
  });

  test("two legs of one collection take two rows", () => {
    expect(receivedRows([leg(10), leg(10)], [row(1, 1), row(2, 1), row(3, 1)])).toEqual([1, 2]);
  });

  test("more legs than rows take every row", () => {
    expect(receivedRows([leg(10), leg(11), leg(12)], [row(1, 1)])).toEqual([1]);
  });

  test("a leg lowers the collection on each of the receiver's lists", () => {
    const rows = [row(1, 1), row(2, 1), row(3, 1, { listId: 2 })];
    expect(receivedRows([leg(10)], rows)).toEqual([1, 3]);
  });

  test("a leg takes nothing from another person or of another collection", () => {
    const rows = [row(1, 1), row(2, 1, { listId: 2, userId: "them" }), row(3, 1, { slug: "b" })];
    expect(receivedRows([leg(10)], rows)).toEqual([1]);
    expect(receivedRows([leg(10), leg(10, "a", "them")], rows)).toEqual([1, 2]);
  });

  test("a row added after the leg verified stays", () => {
    expect(receivedRows([leg(10)], [row(1, 11)])).toEqual([]);
    expect(receivedRows([leg(10)], [row(1, 10)])).toEqual([]);
  });

  test("a row added between two legs goes to the later one", () => {
    const rows = [row(1, 1), row(2, 15)];
    expect(receivedRows([leg(20), leg(10)], rows)).toEqual([1, 2]);
    expect(receivedRows([leg(10), leg(12)], rows)).toEqual([1]);
  });
});

describe("firstCollections", () => {
  const entries = (...slugs: string[]) =>
    slugs.map((collectionSlug, id) => ({ id, collectionSlug }));

  test("a collection wanted several times fills one place", () => {
    const kept = firstCollections(entries("a", "a", "a", "b", "a", "c", "d"), 3);
    expect(kept).toEqual([
      { id: 0, collectionSlug: "a" },
      { id: 3, collectionSlug: "b" },
      { id: 5, collectionSlug: "c" },
    ]);
  });

  test("fewer collections than places are all kept", () => {
    expect(firstCollections(entries("a", "a"), 5)).toHaveLength(1);
  });
});
