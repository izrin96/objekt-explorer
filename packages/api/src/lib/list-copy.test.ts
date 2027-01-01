import { describe, expect, test } from "bun:test";

import type { ListRuleDef } from "../schemas/list-rule";
import {
  type CopyRow,
  type CopySourceEntry,
  buildCopyRows,
  heldCopiesBySlug,
  heldTokens,
  type OwnedCopy,
  rulesNotHeld,
  countSets,
  setsCarried,
  withoutHeld,
} from "./list-copy";

const entry = (
  slug: string | null,
  objektId: string | null = null,
  extra: Partial<CopySourceEntry> = {},
): CopySourceEntry => ({
  collectionSlug: slug,
  objektId,
  price: null,
  isQyop: false,
  note: null,
  ratio: null,
  version: null,
  sourceSetId: null,
  ...extra,
});

describe("buildCopyRows", () => {
  test("rows keeps order and duplicates", () => {
    const out = buildCopyRows("rows", [entry("a"), entry("b"), entry("a")], new Set(), false);
    expect(out.rows.map((r) => r.collectionSlug)).toEqual(["a", "b", "a"]);
    expect(out).toMatchObject({ carried: 3, leftOut: 0 });
  });

  describe("rows to a want list", () => {
    const copyTo = (target: "want" | "general", count: number) =>
      buildCopyRows(
        "rows",
        [entry("b"), ...Array.from({ length: count }, () => entry("a"))],
        new Set(),
        false,
        false,
        target,
      );

    test("carries how many copies are wanted", () => {
      const out = copyTo("want", 3);
      expect(out.rows.map((r) => r.collectionSlug)).toEqual(["b", "a", "a", "a"]);
      expect(out).toMatchObject({ carried: 4, leftOut: 0 });
    });

    test("leaves out what is past the limit of 20", () => {
      expect(copyTo("want", 25)).toMatchObject({ carried: 21, leftOut: 5 });
    });

    test("another list type takes them all", () => {
      expect(copyTo("general", 25)).toMatchObject({ carried: 26, leftOut: 0 });
    });
  });

  test("distinct-collections collapses duplicates in first-seen order", () => {
    const entries = [entry("b", "1"), entry("a", "2"), entry("b", "3")];
    const out = buildCopyRows("distinct-collections", entries, new Set(), false);
    expect(out.rows.map((r) => [r.collectionSlug, r.objektId])).toEqual([
      ["b", null],
      ["a", null],
    ]);
    expect(out).toMatchObject({ carried: 2, leftOut: 0 });
  });

  test("tokens drops copies no longer owned and keeps order", () => {
    const entries = [entry("a", "1"), entry("b", "2"), entry("c", "3")];
    const out = buildCopyRows("tokens", entries, new Set(["3", "1"]), false);
    expect(out.rows.map((r) => r.objektId)).toEqual(["1", "3"]);
    expect(out).toMatchObject({ carried: 2, leftOut: 1 });
  });

  test("expand adds every owned copy sorted by serial and counts unowned collections", () => {
    const owned = new Map<string, OwnedCopy[]>([
      [
        "a",
        [
          { id: "9", serial: 40 },
          { id: "8", serial: 12 },
        ],
      ],
    ]);
    const entries = [entry("a"), entry("b"), entry("c"), entry("a")];
    const out = buildCopyRows("expand", entries, owned, false);
    expect(out.rows.map((r) => r.objektId)).toEqual(["8", "9"]);
    expect(out).toMatchObject({ carried: 1, leftOut: 2 });
  });

  test("prices go with rows and tokens when carried", () => {
    const priced = { price: 5, isQyop: true, note: "n" };
    const rows = buildCopyRows("rows", [entry("a", null, priced)], new Set(), true);
    expect(rows.rows[0]).toMatchObject(priced);
    const tokens = buildCopyRows("tokens", [entry("a", "1", priced)], new Set(["1"]), true);
    expect(tokens.rows[0]).toMatchObject(priced);
  });

  test("prices are dropped when not carried, and the note stays", () => {
    const priced = { price: 5, isQyop: true, note: "n" };
    const out = buildCopyRows("rows", [entry("a", null, priced)], new Set(), false);
    expect(out.rows[0]).toMatchObject({ price: null, isQyop: false, note: "n" });
  });

  test("expand and distinct-collections never carry prices", () => {
    const priced = { price: 5, isQyop: true, note: "n" };
    const owned = new Map([["a", [{ id: "1", serial: 1 }]]]);
    const expand = buildCopyRows("expand", [entry("a", "1", priced)], owned, true);
    expect(expand.rows[0]).toMatchObject({ price: null, isQyop: false, note: "n" });
    const distinct = buildCopyRows(
      "distinct-collections",
      [entry("a", "1", priced)],
      new Set(),
      true,
    );
    expect(distinct.rows[0]).toMatchObject({ price: null, isQyop: false, note: "n" });
  });

  test("an entry with no collection is left out in every mode", () => {
    const entries = [entry(null, "1"), entry("a", "2")];
    const owned = new Map([["a", [{ id: "2", serial: 1 }]]]);
    expect(buildCopyRows("rows", entries, new Set(), false)).toMatchObject({
      carried: 1,
      leftOut: 1,
    });
    expect(buildCopyRows("tokens", entries, new Set(["1", "2"]), false)).toMatchObject({
      carried: 1,
      leftOut: 1,
    });
    expect(buildCopyRows("distinct-collections", entries, new Set(), false)).toMatchObject({
      carried: 1,
      leftOut: 1,
    });
    expect(buildCopyRows("expand", entries, owned, false)).toMatchObject({
      carried: 1,
      leftOut: 1,
    });
  });

  describe("ratios", () => {
    const owned = new Map<string, OwnedCopy[]>([
      [
        "a",
        [
          { id: "1", serial: 1 },
          { id: "2", serial: 2 },
        ],
      ],
    ]);
    const entries = [entry("a", "1", { ratio: 2 }), entry("a", "2", { ratio: 3 })];

    test("go with every mode when carried, a folded collection taking its highest", () => {
      expect(
        buildCopyRows("rows", entries, new Set(), false, true).rows.map((r) => r.ratio),
      ).toEqual([2, 3]);
      expect(
        buildCopyRows("tokens", entries, new Set(["1", "2"]), false, true).rows.map((r) => r.ratio),
      ).toEqual([2, 3]);
      expect(
        buildCopyRows("distinct-collections", entries, new Set(), false, true).rows.map(
          (r) => r.ratio,
        ),
      ).toEqual([3]);
      expect(buildCopyRows("expand", entries, owned, false, true).rows.map((r) => r.ratio)).toEqual(
        [3, 3],
      );
    });

    test("are dropped in every mode when not carried", () => {
      for (const [mode, held] of [
        ["rows", new Set<string>()],
        ["tokens", new Set(["1", "2"])],
        ["distinct-collections", new Set<string>()],
        ["expand", owned],
      ] as const) {
        const out = buildCopyRows(mode, entries, held, false, false);
        expect(out.rows.length).toBeGreaterThan(0);
        expect(out.rows.every((r) => r.ratio === null)).toBe(true);
      }
    });
  });
});

describe("withoutHeld", () => {
  const row = (collectionSlug: string, objektId: string | null = null): CopyRow => ({
    collectionSlug,
    objektId,
    price: null,
    isQyop: false,
    note: null,
    ratio: null,
  });

  test("skips a copy the target holds", () => {
    const result = withoutHeld(
      [row("a", "1"), row("a", "2")],
      [{ collectionSlug: "a", objektId: "1" }],
    );
    expect(result.rows).toEqual([row("a", "2")]);
    expect(result.skipped).toBe(1);
  });

  test("skips a collection the target holds by collection", () => {
    const result = withoutHeld([row("a")], [{ collectionSlug: "a", objektId: null }]);
    expect(result).toEqual({ rows: [], skipped: 1 });
  });

  test("keeps a collection the target holds only as a copy", () => {
    const result = withoutHeld([row("a")], [{ collectionSlug: "a", objektId: "1" }]);
    expect(result).toEqual({ rows: [row("a")], skipped: 0 });
  });

  test("keeps the input's order", () => {
    const result = withoutHeld(
      [row("c"), row("b"), row("a")],
      [{ collectionSlug: "b", objektId: null }],
    );
    expect(result.rows.map((r) => r.collectionSlug)).toEqual(["c", "a"]);
  });

  test("keeps everything when nothing is held", () => {
    const rows = [row("a"), row("b", "9")];
    expect(withoutHeld(rows, [])).toEqual({ rows, skipped: 0 });
  });
});

describe("rulesNotHeld", () => {
  const rule = (collectionNo: string, extra: Partial<ListRuleDef> = {}): ListRuleDef => ({
    kind: "collection",
    artist: "artms",
    season: "Atom01",
    collectionNo,
    class: null,
    editions: [],
    members: [],
    prio: [],
    skipOwned: true,
    version: null,
    ...extra,
  });

  test("skips a rule whose definition the target holds", () => {
    expect(rulesNotHeld([rule("101"), rule("102")], [rule("101")])).toEqual([rule("102")]);
  });

  test("copying the same rules twice adds them once", () => {
    const first = rulesNotHeld([rule("101")], []);
    expect(rulesNotHeld([rule("101")], first)).toEqual([]);
  });

  test("a difference in skip owned is another rule", () => {
    expect(rulesNotHeld([rule("101", { skipOwned: false })], [rule("101")])).toHaveLength(1);
  });

  test("keeps one of two identical source rules", () => {
    expect(rulesNotHeld([rule("101"), rule("101")], [])).toHaveLength(1);
  });

  test("a difference in version is another rule", () => {
    const rs = rule("101", { version: "reprint" });
    expect(rulesNotHeld([rs, rule("101", { version: "original" })], [rule("101")])).toHaveLength(2);
  });
});

describe("the copies a bound target can hold", () => {
  const token = (id: string, transferable: boolean) => ({ id, transferable });
  const copy = (id: string, slug: string, serial: number, transferable: boolean) => ({
    id,
    slug,
    serial,
    transferable,
  });

  test("tokens mode holds only transferable tokens, so the rest is left out", () => {
    const held = heldTokens([token("1", true), token("2", false)]);
    expect([...held]).toEqual(["1"]);
    const out = buildCopyRows("tokens", [entry("a", "1"), entry("a", "2")], held, false);
    expect(out.rows.map((r) => r.objektId)).toEqual(["1"]);
    expect(out.leftOut).toBe(1);
  });

  test("expand mode takes only transferable copies of a collection", () => {
    const held = heldCopiesBySlug([
      copy("1", "a", 3, true),
      copy("2", "a", 1, false),
      copy("3", "a", 2, true),
    ]);
    const out = buildCopyRows("expand", [entry("a")], held, false);
    expect(out.rows.map((r) => r.objektId)).toEqual(["3", "1"]);
    expect(out).toMatchObject({ carried: 1, leftOut: 0 });
  });

  test("expand mode leaves out a collection whose copies are all untransferable", () => {
    const held = heldCopiesBySlug([copy("1", "a", 1, false), copy("2", "b", 1, true)]);
    expect([...held.keys()]).toEqual(["b"]);
    const out = buildCopyRows("expand", [entry("a"), entry("b")], held, false);
    expect(out.rows.map((r) => r.objektId)).toEqual(["2"]);
    expect(out).toMatchObject({ carried: 1, leftOut: 1 });
  });
});

describe("setsCarried", () => {
  const inSet = (objektId: string, sourceSetId: number | null = null) =>
    entry("a", objektId, { sourceSetId });
  const set = (id: number, size: number) => ({ id, size, price: null, asks: null });
  const tokens = (entries: CopySourceEntry[], held: string[]) =>
    buildCopyRows("tokens", entries, new Set(held), false).rows;
  const carried = (result: ReturnType<typeof setsCarried<CopyRow>>) => ({
    sets: result.groups.map((group) => [group.set.id, group.rows.map((row) => row.objektId)]),
    loosened: result.loosened,
  });
  const three = [inSet("1", 7), inSet("2", 7), inSet("3", 7), inSet("4")];

  test("a whole set stays together, and loose rows count for nothing", () => {
    const rows = tokens(three, ["1", "2", "3", "4"]);
    expect(carried(setsCarried(rows, [set(7, 3)], 500))).toEqual({
      sets: [[7, ["1", "2", "3"]]],
      loosened: 0,
    });
  });

  test("one not held leaves the rest of its set loose", () => {
    const rows = tokens(three, ["1", "2", "4"]);
    expect(carried(setsCarried(rows, [set(7, 3)], 500))).toEqual({ sets: [], loosened: 2 });
  });

  test("a set already missing an objekt is not carried", () => {
    const rows = tokens(three, ["1", "2", "3"]);
    expect(carried(setsCarried(rows, [set(7, 4)], 500))).toEqual({ sets: [], loosened: 3 });
  });

  test("one already in the target leaves the other three loose", () => {
    const four = ["1", "2", "3", "4"].map((id) => inSet(id, 7));
    const { rows } = withoutHeld(tokens(four, ["1", "2", "3", "4"]), [
      { collectionSlug: "a", objektId: "2" },
    ]);
    expect(carried(setsCarried(rows, [set(7, 4)], 500))).toEqual({ sets: [], loosened: 3 });
  });

  test("of two sets, only the whole one is carried", () => {
    const entries = [inSet("1", 7), inSet("2", 7), inSet("3", 8), inSet("4", 8)];
    const rows = tokens(entries, ["1", "2", "3"]);
    expect(carried(setsCarried(rows, [set(7, 2), set(8, 2)], 500))).toEqual({
      sets: [[7, ["1", "2"]]],
      loosened: 1,
    });
  });

  test("with room for one of three, the lowest source set is carried", () => {
    const entries = [9, 9, 7, 7, 8, 8].map((id, i) => inSet(String(i), id));
    const rows = tokens(entries, ["0", "1", "2", "3", "4", "5"]);
    const sets = [set(9, 2), set(7, 2), set(8, 2)];
    expect(carried(setsCarried(rows, sets, 1))).toEqual({ sets: [[7, ["2", "3"]]], loosened: 4 });
    expect(carried(setsCarried(rows, sets, -1))).toEqual({ sets: [], loosened: 6 });
  });

  test("every other mode carries none", () => {
    const entries = [inSet("1", 7), inSet("2", 7)];
    const owned = new Map([
      [
        "a",
        [
          { id: "1", serial: 1 },
          { id: "2", serial: 2 },
        ],
      ],
    ]);
    for (const [mode, held] of [
      ["rows", new Set<string>()],
      ["distinct-collections", new Set<string>()],
      ["expand", owned],
    ] as const) {
      const { rows } = buildCopyRows(mode, entries, held, false);
      expect(rows.length).toBeGreaterThan(0);
      expect(carried(setsCarried(rows, [set(7, 2)], 500))).toEqual({ sets: [], loosened: 0 });
      expect(countSets(rows, [set(7, 2)], 500)).toBeUndefined();
    }
  });

  test("a copy with no row out of a set says nothing of sets", () => {
    expect(countSets(tokens([inSet("1")], ["1"]), [], 500)).toBeUndefined();
    expect(countSets(tokens(three, ["1", "2"]), [set(7, 3)], 500)).toEqual({
      sets: 0,
      loosened: 2,
    });
  });
});

describe("versions in a copy", () => {
  const priced = { price: 12, note: "mint" };
  const versions = { reprintTokens: new Set(["3"]), versioned: new Set(["a"]) };
  const unbound = [
    entry("a", null, { ...priced, version: "original" }),
    entry("a", null, { price: 5, version: "reprint" }),
  ];
  const said = (rows: CopyRow[]) => rows.map((row) => [row.objektId, row.version ?? null]);

  test("between unbound sale lists, each row keeps its version and ask", () => {
    const { rows } = buildCopyRows("rows", unbound, new Set(), true, false, "sale", versions);
    expect(said(rows)).toEqual([
      [null, "original"],
      [null, "reprint"],
    ]);
    expect(rows.map((row) => row.price)).toEqual([12, 5]);
  });

  test("to a list that takes no version, none goes along", () => {
    for (const type of ["general", "want", "have"] as const) {
      const { rows } = buildCopyRows("rows", unbound, new Set(), false, false, type);
      expect(said(rows)).toEqual([
        [null, null],
        [null, null],
      ]);
    }
  });

  test("from a bound list, a collection's originals and reprints give one row each", () => {
    const source = [entry("a", "1"), entry("a", "2"), entry("a", "3"), entry("b", "3")];
    const out = buildCopyRows(
      "distinct-collections",
      source,
      new Set(),
      false,
      false,
      "sale",
      versions,
    );
    expect(out.rows.map((row) => [row.collectionSlug, row.version ?? null, row.price])).toEqual([
      ["a", null, null],
      ["a", "reprint", null],
      ["b", null, null],
    ]);
    expect(out.carried).toBe(2);
  });

  const owned = (...reprint: boolean[]) =>
    new Map([["a", reprint.map((rs, i) => ({ id: String(i + 1), serial: i + 1, reprint: rs }))]]);
  const toBound = (source: CopySourceEntry[], held: Map<string, OwnedCopy[]>) =>
    buildCopyRows("expand", source, held, false, false, "sale");

  test("to a bound list, only copies of the versions named go", () => {
    const rs = [entry("a", null, { version: "reprint" })];
    const original = [entry("a", null, { version: "original" })];
    expect(said(toBound(rs, owned(false, true)).rows)).toEqual([["2", null]]);
    expect(said(toBound(original, owned(false, true)).rows)).toEqual([["1", null]]);
  });

  test("a collection the profile holds no named version of is left out", () => {
    const rs = [entry("a", null, { version: "reprint" })];
    expect(toBound(rs, owned(false))).toEqual({ rows: [], carried: 0, leftOut: 1 });
  });

  test("every copy goes when one entry of the collection names no version", () => {
    const source = [entry("a", null, { version: "reprint" }), entry("a")];
    expect(toBound(source, owned(false, true)).rows.map((row) => row.objektId)).toEqual(["1", "2"]);
  });
});

describe("versions of a want list in a copy", () => {
  const versions = { reprintTokens: new Set<string>(), versioned: new Set<string>() };
  const source = [
    entry("a", null, { version: "original" }),
    entry("a", null, { version: "reprint" }),
    entry("a"),
    entry("b"),
  ];
  const said = (rows: CopyRow[]) => rows.map((row) => [row.collectionSlug, row.version ?? null]);
  const held = (version: "original" | "reprint" | null, count = 1) =>
    Array.from({ length: count }, () => ({ collectionSlug: "a", objektId: null, version }));
  const { rows } = buildCopyRows("rows", source, new Set(), false, false, "want", versions);

  test("keeps each version, and no Any beside an exact one", () => {
    expect(said(rows)).toEqual([
      ["a", "original"],
      ["a", "reprint"],
      ["b", null],
    ]);
  });

  test("into a list, skips what is there as that version or Any", () => {
    expect(said(withoutHeld(rows, held("reprint"), "want").rows)).toEqual([
      ["a", "original"],
      ["b", null],
    ]);
    expect(withoutHeld(rows, held(null), "want")).toMatchObject({ skipped: 2 });
  });

  test("adds no Any beside an exact version on the list", () => {
    const any = buildCopyRows("rows", [entry("a")], new Set(), false, false, "want").rows;
    expect(withoutHeld(any, held("original"), "want")).toEqual({ rows: [], skipped: 1 });
  });

  test("leaves out what takes the versions together past 20", () => {
    expect(withoutHeld(rows, held("original", 20), "want")).toMatchObject({
      skipped: 1,
      overLimit: 1,
    });
  });
});

describe("notes in a copy", () => {
  const noted = (note: string | null, objektId: string | null = null, extra = {}) =>
    entry("a", objektId, { note, ...extra });
  const held = new Map([
    [
      "a",
      [
        { id: "1", serial: 1, reprint: false },
        { id: "2", serial: 2, reprint: true },
      ],
    ],
  ]);
  const notes = (out: { rows: CopyRow[] }) => out.rows.map((row) => row.note);
  const expand = (entries: CopySourceEntry[]) =>
    notes(buildCopyRows("expand", entries, held, false));
  const distinct = (entries: CopySourceEntry[]) =>
    notes(buildCopyRows("distinct-collections", entries, new Set(), false));
  const rowsTo = (type: "general" | "have" | "want" | "sale", entries: CopySourceEntry[]) =>
    notes(buildCopyRows("rows", entries, new Set(), false, false, type));

  test("one entry to one entry keeps it", () => {
    const entries = [noted("x", "1"), noted(null, "2")];
    expect(notes(buildCopyRows("tokens", entries, new Set(["1", "2"]), false))).toEqual([
      "x",
      null,
    ]);
    expect(rowsTo("general", [noted("x"), noted("y")])).toEqual(["x", "y"]);
    expect(rowsTo("have", [noted("x")])).toEqual(["x"]);
  });

  test("one entry to several copies gives each its note", () => {
    expect(expand([noted("x")])).toEqual(["x", "x"]);
  });

  test("each copy takes the note of its own version's entry", () => {
    const entries = [
      noted("first print", null, { version: "original" }),
      noted("new", null, { version: "reprint" }),
    ];
    expect(expand(entries)).toEqual(["first print", "new"]);
    expect(expand([noted("either")])).toEqual(["either", "either"]);
  });

  test("an entry that names no version does not change the note of one that does", () => {
    const entries = [noted("x", null, { version: "original" }), noted("y")];
    expect(expand(entries)).toEqual(["x", "y"]);
  });

  test("each version of a bound list keeps its own note on an unbound sale list", () => {
    const entries = [noted("og", "1"), noted("rs", "2"), noted("rs", "3")];
    const versions = { reprintTokens: new Set(["2", "3"]), versioned: new Set(["a"]) };
    const out = buildCopyRows(
      "distinct-collections",
      entries,
      new Set(),
      false,
      false,
      "sale",
      versions,
    );
    expect(notes(out)).toEqual(["og", "rs"]);
  });

  test("notes that differ only by spaces around them are the same", () => {
    expect(distinct([noted("sealed", "1"), noted("sealed ", "2")])).toEqual(["sealed"]);
    expect(distinct([noted("", "1"), noted(null, "2")])).toEqual([null]);
  });

  test("several to one keeps the note they all had, else none", () => {
    expect(distinct([noted("x", "1"), noted("x", "2")])).toEqual(["x"]);
    expect(distinct([noted("x", "1"), noted("y", "2")])).toEqual([null]);
    expect(distinct([noted("x", "1"), noted(null, "2")])).toEqual([null]);
  });

  test("a want tile takes the note all its entries had, else none", () => {
    expect(rowsTo("want", [noted("x"), noted("x")])).toEqual(["x", "x"]);
    expect(rowsTo("want", [noted("a"), noted("b")])).toEqual([null, null]);
    expect(rowsTo("want", [noted("a"), noted(null)])).toEqual([null, null]);
  });

  test("an unbound sale list takes one note per ask from another type", () => {
    expect(rowsTo("sale", [noted("a"), noted("b"), entry("b", null, { note: "c" })])).toEqual([
      null,
      null,
      "c",
    ]);
  });
});
