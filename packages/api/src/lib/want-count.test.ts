import { describe, expect, test } from "bun:test";

import {
  countChange,
  firstCollections,
  fitWants,
  receivedRows,
  sameTileIds,
  stillWantedRows,
  versionChange,
} from "./want-count";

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

type Version = "original" | "reprint" | null;

const wantRow = (id: number, version: Version = null, ratio: number | null = null, slug = "a") => ({
  id,
  slug,
  version,
  ratio,
  createdAt: `day ${id}`,
});

describe("versionChange", () => {
  const none = { update: [], removeIds: [], add: [], skipped: 0 };

  test("Any to one version changes every row in place", () => {
    const rows = [wantRow(1), wantRow(2), wantRow(3)];
    expect(versionChange(rows, ["a"], { version: "reprint" })).toEqual({
      ...none,
      update: [1, 2, 3].map((id) => ({ id, version: "reprint" })),
    });
  });

  test("back to Any keeps the count and touches only the exact rows", () => {
    const rows = [wantRow(1, "original"), wantRow(2, "reprint"), wantRow(3)];
    expect(versionChange(rows, ["a"], { version: null })).toEqual({
      ...none,
      update: [1, 2].map((id) => ({ id, version: null })),
    });
  });

  test("a repeat changes nothing, in either form", () => {
    const rows = [wantRow(1, "original"), wantRow(2, "reprint"), wantRow(3, "reprint")];
    expect(versionChange(rows, ["a"], { original: 1, reprint: 2 })).toEqual(none);
    expect(versionChange([wantRow(1, "reprint")], ["a"], { version: "reprint" })).toEqual(none);
  });

  test("Both keeps rows, and an added one takes the newest time and highest ratio", () => {
    const rows = [wantRow(1, null, 2), wantRow(2, null, 3)];
    expect(versionChange(rows, ["a"], { original: 1, reprint: 2 })).toEqual({
      ...none,
      update: [
        { id: 1, version: "original" },
        { id: 2, version: "reprint" },
      ],
      add: [{ slug: "a", version: "reprint", ratio: 3, createdAt: "day 2" }],
    });
  });

  test("Both with fewer keeps the rows already that version, the oldest first", () => {
    const rows = [wantRow(1, "reprint"), wantRow(2, "reprint"), wantRow(3, "original")];
    expect(versionChange(rows, ["a"], { original: 1, reprint: 1 })).toEqual({
      ...none,
      removeIds: [2],
    });
  });

  test("a count over 20 from before stays with one version", () => {
    const rows = times(25, (i) => wantRow(i + 1));
    const change = versionChange(rows, ["a"], { version: "original" });
    expect(change.update).toHaveLength(25);
    expect(change.removeIds).toEqual([]);
  });

  test("a collection with no row is skipped, and counted once", () => {
    expect(versionChange([wantRow(1)], ["a", "b", "b"], { version: "original" }).skipped).toBe(1);
  });
});

describe("countChange by version", () => {
  const rows = [wantRow(1, "original"), wantRow(2, "reprint", 4), wantRow(3, "reprint")];

  test("sets one version's tile and leaves the other", () => {
    expect(countChange(rows, [], 4, { reprint: ["a"] })).toEqual({
      missing: [],
      removeIds: [],
      add: times(2, () => ({
        slug: "a",
        version: "reprint" as const,
        ratio: 4,
        createdAt: "day 3",
      })),
    });
  });

  test("an exact tile's slug sent as Any is missing", () => {
    expect(countChange(rows, ["a"], 2).missing).toEqual(["a"]);
  });

  test("more than 20 across the versions is over", () => {
    const many = [...times(15, (i) => wantRow(i + 1, "original")), wantRow(16, "reprint")];
    expect(countChange(many, [], 6, { reprint: ["a"] }).overLimit).toBe(true);
    expect(countChange(many, [], 5, { reprint: ["a"] }).overLimit).toBeUndefined();
    expect(countChange(rows, [], 11, { original: ["a"], reprint: ["a"] }).overLimit).toBe(true);
    expect(
      countChange(rows, [], 10, { original: ["a"], reprint: ["a"] }).overLimit,
    ).toBeUndefined();
  });
});

describe("fitWants by version", () => {
  const rs = "reprint" as const;

  test("Any turns into the version asked for before adding", () => {
    const held = [wantRow(1), wantRow(2)];
    expect(fitWants(["a"], held, true, [rs])).toEqual({
      add: [],
      skipped: 0,
      overLimit: 0,
      turn: [1, 2].map((id) => ({ id, version: rs })),
      turned: 1,
    });
    expect(fitWants(["a"], held, false, [rs])).toMatchObject({
      add: [{ slug: "a", version: rs, ratio: null }],
      turned: 1,
    });
  });

  test("the other version is added beside", () => {
    expect(fitWants(["a"], [wantRow(1, rs, 3)], true, ["original"])).toEqual({
      add: [{ slug: "a", version: "original", ratio: 3 }],
      skipped: 0,
      overLimit: 0,
    });
  });

  test("Any adds nothing beside an exact version, with Skip duplicates off too", () => {
    for (const skipDups of [true, false]) {
      expect(fitWants(["a"], [wantRow(1, rs)], skipDups, [null])).toEqual({
        add: [],
        skipped: 1,
        overLimit: 0,
      });
      expect(fitWants(["a", "a"], [], skipDups, [null, rs])).toEqual({
        add: [{ slug: "a", version: rs, ratio: null }],
        skipped: 1,
        overLimit: 0,
      });
    }
  });

  test("the limit covers the versions together", () => {
    const held = times(20, (i) => wantRow(i + 1, rs));
    expect(fitWants(["a"], held, false, ["original"])).toMatchObject({ add: [], overLimit: 1 });
  });
});

describe("fitWants topUp", () => {
  const rs = "reprint" as const;
  const times3 = ["a", "a", "a"];
  const topUp = (slugs: string[], held: Parameters<typeof fitWants>[1], versions: Version[] = []) =>
    fitWants(slugs, held, true, versions, true);
  const plain = { slug: "a", ratio: null };
  const nothing = { add: [], skipped: 1, overLimit: 0 };

  test("wanted 1 and needed 2 adds one", () => {
    expect(topUp(["a", "a"], [wantRow(1)])).toEqual({ add: [plain], skipped: 0, overLimit: 0 });
  });

  test("wanted 5 and needed 1 lowers nothing", () => {
    const held = times(5, (i) => wantRow(i + 1));
    expect(topUp(["a"], held)).toEqual(nothing);
  });

  test("not wanted and needed 3 adds three, and again nothing", () => {
    expect(topUp(times3, []).add).toEqual([plain, plain, plain]);
    const held = times(3, (i) => wantRow(i + 1));
    expect(topUp(times3, held)).toEqual(nothing);
  });

  test("a collection that gained is not skipped, beside one that did not", () => {
    const fit = topUp(["a", "a", "b", "b"], [wantRow(1), wantRow(2), wantRow(3, null, null, "b")]);
    expect(fit).toMatchObject({ add: [{ slug: "b" }], skipped: 1 });
  });

  test("Any beside an exact version adds nothing", () => {
    expect(topUp(times3, [wantRow(1, rs)])).toEqual(nothing);
  });

  test("Original over an Any turns it, then adds the rest", () => {
    const original = "original" as const;
    expect(topUp(["a", "a"], [wantRow(1)], [original, original])).toEqual({
      add: [{ ...plain, version: original }],
      skipped: 0,
      overLimit: 0,
      turn: [{ id: 1, version: original }],
      turned: 1,
    });
  });

  test("a turned collection that needs no more is told as changed only", () => {
    expect(topUp(["a"], [wantRow(1), wantRow(2)], [rs])).toMatchObject({
      add: [],
      skipped: 0,
      turned: 1,
    });
  });

  test("the other version is counted on its own", () => {
    expect(topUp(["a", "a"], [wantRow(1, rs), wantRow(2, rs)], ["original", "original"])).toEqual({
      add: times(2, () => ({ ...plain, version: "original" as const })),
      skipped: 0,
      overLimit: 0,
    });
  });

  test("the limit of 20 covers both versions", () => {
    const held = times(19, (i) => wantRow(i + 1, "original"));
    expect(topUp(times3, held, [rs, rs, rs])).toMatchObject({
      add: [{ version: rs }],
      skipped: 0,
      overLimit: 2,
    });
    const full = times(20, (i) => wantRow(i + 1, "original"));
    expect(topUp(["a"], full, [rs])).toEqual({ add: [], skipped: 0, overLimit: 1 });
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

describe("receivedRows by version", () => {
  type V = "original" | "reprint" | null;
  const leg = (version?: V) => ({ userId: "me", slug: "a", verifiedAt: 10, version });
  const row = (id: number, version: V) => ({
    id,
    userId: "me",
    listId: 1,
    slug: "a",
    createdAt: id,
    version,
  });

  test("the want of the exact version goes first, then Any", () => {
    const rows = [row(1, null), row(2, "reprint")];
    expect(receivedRows([leg("reprint")], rows)).toEqual([2]);
    expect(receivedRows([leg("reprint"), leg("reprint")], rows)).toEqual([2, 1]);
  });

  test("the other version stays", () => {
    expect(receivedRows([leg("reprint")], [row(1, "original")])).toEqual([]);
  });

  test("an undecided copy lowers Any only", () => {
    expect(receivedRows([leg(null)], [row(1, "original"), row(2, "reprint")])).toEqual([]);
    expect(receivedRows([leg(null)], [row(1, "original"), row(2, null)])).toEqual([2]);
  });

  test("two legs of two versions lower one each", () => {
    const rows = [row(1, "original"), row(2, "reprint"), row(3, "reprint")];
    expect(receivedRows([leg("reprint"), leg("original")], rows)).toEqual([2, 1]);
  });
});

describe("stillWantedRows", () => {
  const row = (
    entryId: number,
    version: "original" | "reprint" | null,
    copy: "original" | "reprint" | null,
    before = true,
  ) => ({ listId: 1, collectionSlug: "a", entryId, version, copy, before });

  test("only the version received, with its own count", () => {
    const rows = [
      row(1, "original", "reprint"),
      row(2, "reprint", "reprint"),
      row(3, "reprint", "reprint", false),
    ];
    expect(stillWantedRows(rows)).toMatchObject([{ version: "reprint", count: 2 }]);
  });

  test("no line for the other version", () => {
    expect(stillWantedRows([row(1, "original", "reprint")])).toEqual([]);
  });

  test("Any counts once over two legs", () => {
    const rows = [row(1, null, "original"), row(1, null, "reprint")];
    expect(stillWantedRows(rows)).toMatchObject([{ version: null, count: 1 }]);
  });

  test("two legs of two versions give a line each", () => {
    const rows = [
      row(1, "original", "original"),
      row(1, "original", "reprint"),
      row(2, "reprint", "original"),
      row(2, "reprint", "reprint"),
    ];
    expect(stillWantedRows(rows).map((line) => line.version)).toEqual(["original", "reprint"]);
  });
});

describe("the note of a want tile", () => {
  const noted = (id: number, note: string | null, version: Version = null) => ({
    ...wantRow(id, version),
    note,
  });
  const notesOf = (rows: { note?: string | null }[]) => rows.map((row) => row.note);

  test("Set note writes every row of the tile, and no other tile", () => {
    const rows = [wantRow(1, "reprint"), wantRow(2, "original"), wantRow(3, "reprint")];
    expect(sameTileIds(rows, new Set([3]))).toEqual([1, 3]);
    expect(sameTileIds([...rows, wantRow(4, null, null, "b")], new Set([2, 4]))).toEqual([2, 4]);
  });

  test("a raised count gives new rows the tile's oldest note", () => {
    const rows = [noted(1, null), noted(2, "first"), noted(3, "second")];
    expect(notesOf(countChange(rows, ["a"], 5).add)).toEqual(["first", "first"]);
  });

  test("adding again without skipping takes the oldest note of that version", () => {
    const held = [noted(1, "og", "original"), noted(2, "rs", "reprint")];
    expect(notesOf(fitWants(["a", "a"], held, false, ["reprint", "reprint"]).add)).toEqual([
      "rs",
      "rs",
    ]);
    expect(notesOf(fitWants(["a"], [noted(1, "x")], false).add)).toEqual(["x"]);
  });

  test("a tile an add makes has no note", () => {
    const fit = fitWants(["a"], [noted(1, "og", "original")], false, ["reprint"]);
    expect(fit.add).toEqual([{ slug: "a", ratio: null, version: "reprint" }]);
  });

  test("a lowered count writes no note on the rows kept", () => {
    const rows = [noted(1, "x"), noted(2, "x")];
    expect(countChange(rows, ["a"], 1)).toEqual({ missing: [], removeIds: [2], add: [] });
  });

  test("a delivery takes a row and writes no note", () => {
    const rows = [1, 2].map((id) => ({
      id,
      userId: "u",
      listId: 1,
      slug: "a",
      createdAt: id,
      note: "x",
    }));
    expect(receivedRows([{ userId: "u", slug: "a", verifiedAt: 9 }], rows)).toEqual([1]);
  });

  test("two tiles made one keep their notes, and a row without takes the oldest", () => {
    const rows = [
      noted(1, null, "original"),
      noted(2, "sealed", "original"),
      noted(3, "any", "reprint"),
    ];
    expect(versionChange(rows, ["a"], { version: null }).update).toEqual([
      { id: 1, version: null, note: "sealed" },
      { id: 2, version: null },
      { id: 3, version: null },
    ]);
    expect(versionChange(rows, ["a"], { version: "original" }).update).toEqual([
      { id: 1, version: "original", note: "sealed" },
      { id: 3, version: "original" },
    ]);
  });

  test("Both from one tile gives both its note", () => {
    const change = versionChange([noted(1, "sealed")], ["a"], { original: 1, reprint: 2 });
    expect(change.update).toEqual([{ id: 1, version: "original" }]);
    expect(notesOf(change.add)).toEqual(["sealed", "sealed"]);
  });

  test("Both onto two tiles leaves each its own note, also for a row that moves", () => {
    const rows = [
      noted(1, "og", "original"),
      noted(2, "og", "original"),
      noted(3, "rs", "reprint"),
    ];
    const change = versionChange(rows, ["a"], { original: 1, reprint: 3 });
    expect(change.update).toEqual([{ id: 2, version: "reprint", note: "rs" }]);
    expect(notesOf(change.add)).toEqual(["rs"]);
  });

  test("a row that moves to a tile with no note loses the one of the tile it left", () => {
    const rows = [
      noted(1, "og", "original"),
      noted(2, "og", "original"),
      noted(3, null, "reprint"),
    ];
    const change = versionChange(rows, ["a"], { original: 1, reprint: 2 });
    expect(change.update).toEqual([{ id: 2, version: "reprint", note: null }]);
  });
});
