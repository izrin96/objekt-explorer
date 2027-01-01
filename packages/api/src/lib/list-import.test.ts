import { describe, expect, test } from "bun:test";

import type { ListType } from "../schemas/list";
import type { ImportRow } from "../schemas/list-import";
import type { ListPost } from "../schemas/trade-ratio";
import { type ImportCopy, type ImportFound, planImport } from "./list-import";

type HandAdded = Parameters<typeof planImport>[3];

const SLUGS = new Set(["a", "b", "c"]);

const sheet = (...rows: Omit<ImportRow, "row">[]): ImportRow[] =>
  rows.map((row, i) => Object.assign({ row: i + 2 }, row));

const times = <T>(n: number, value: T) => Array.from({ length: n }, () => value);

const copy = (id: string, serial: number, extra: Partial<ImportCopy> = {}): ImportCopy => ({
  id,
  slug: "a",
  serial,
  transferable: true,
  ...extra,
});

const listedCopy = (objektId: string, collectionSlug = "a") => ({ collectionSlug, objektId });
const listedCollection = (collectionSlug: string) => ({ collectionSlug, objektId: null });

const reasons = (plan: ReturnType<typeof planImport>) =>
  plan.problems.map(({ row, reason }) => [row, reason]);

describe("a bound list", () => {
  const plan = (
    rows: ImportRow[],
    copies: ImportCopy[],
    handAdded: HandAdded = [],
    listType: ListType = "have",
  ) =>
    planImport(
      { listType, ratio: null, post: null },
      rows,
      { bound: true, slugs: SLUGS, copies },
      handAdded,
    );
  const added = (result: ReturnType<typeof plan>) => result.entries.map((e) => e.objektId);
  const picked = (result: ReturnType<typeof plan>) =>
    result.pins.map((pin) => [pin.row, pin.copy.id]);

  const three = [copy("1", 12), copy("2", 2041), copy("3", 340)];

  test("a token id takes its copy, whatever the row's slug and serial say", () => {
    const result = plan(sheet({ tokenId: "1", slug: "b", serial: 340 }), three);
    expect(result.entries).toEqual([
      {
        collectionSlug: "a",
        objektId: "1",
        price: null,
        isQyop: false,
        note: null,
        ratio: null,
      },
    ]);
    expect(result.pins).toEqual([]);
  });

  test("a serial takes a copy of the collection with it, and the copy is returned to pin", () => {
    const result = plan(sheet({ slug: "a", serial: 340 }), three);
    expect(added(result)).toEqual(["3"]);
    expect(picked(result)).toEqual([[2, "3"]]);
  });

  test("a collection alone takes the highest serials first", () => {
    const result = plan(sheet({ slug: "a" }, { slug: "a" }), three);
    expect(added(result)).toEqual(["2", "3"]);
    expect(picked(result)).toEqual([
      [2, "2"],
      [3, "3"],
    ]);
  });

  test("copies with no known serial come last", () => {
    const copies = [copy("1", 0), copy("2", 5), copy("3", -1)];
    expect(added(plan(sheet(...times(3, { slug: "a" })), copies))).toEqual(["2", "1", "3"]);
  });

  test("rows that name a copy get it before rows that don't, whatever their order", () => {
    const rows = sheet({ slug: "a" }, { slug: "a", serial: 340 }, { tokenId: "2" });
    const result = plan(rows, three);
    expect(added(result)).toEqual(["1", "3", "2"]);
    expect(result.problems).toEqual([]);
  });

  test("a token id gets its copy before a row with the same serial", () => {
    const copies = [copy("1", 7), copy("2", 7)];
    expect(added(plan(sheet({ slug: "a", serial: 7 }, { tokenId: "1" }), copies))).toEqual([
      "2",
      "1",
    ]);
  });

  test("a repeated serial gives each row a copy of its own", () => {
    const copies = [copy("1", 7), copy("2", 7)];
    const result = plan(sheet(...times(3, { slug: "a", serial: 7 })), copies);
    expect(added(result)).toEqual(["1", "2"]);
    expect(reasons(result)).toEqual([[4, "same_copy"]]);
  });

  test("a copy both reads found counts once", () => {
    const result = plan(sheet({ slug: "a" }, { tokenId: "1" }), [copy("1", 5), copy("1", 5)]);
    expect(added(result)).toEqual(["1"]);
    expect(reasons(result)).toEqual([[2, "not_held"]]);
  });

  describe("copies already listed", () => {
    test("a token id or serial of one is already on the list", () => {
      const rows = sheet({ tokenId: "1" }, { slug: "a", serial: 340 });
      const result = plan(rows, three, [listedCopy("1"), listedCopy("3")]);
      expect(result).toEqual({
        entries: [],
        onListRows: [2, 3],
        problems: [],
        pins: [],
        asks: [],
        repriced: [],
        overruled: [],
      });
    });

    test("a row that names no copy uses one up before it takes a free one", () => {
      const result = plan(sheet({ slug: "a" }, { slug: "a" }), three, [listedCopy("1")]);
      expect(result.onListRows).toEqual([2]);
      expect(added(result)).toEqual(["2"]);
    });

    test("one used by a row that names it isn't used again", () => {
      const result = plan(sheet({ slug: "a" }, { tokenId: "1" }), three, [listedCopy("1")]);
      expect(result.onListRows).toEqual([3]);
      expect(added(result)).toEqual(["2"]);
    });

    test("a repeated serial uses up the listed copy first", () => {
      const copies = [copy("1", 7), copy("2", 7)];
      const result = plan(sheet(...times(2, { slug: "a", serial: 7 })), copies, [listedCopy("2")]);
      expect(result.onListRows).toEqual([2]);
      expect(added(result)).toEqual(["1"]);
    });

    test("one that can't be transferred is still already on the list", () => {
      const copies = [copy("1", 12, { transferable: false })];
      for (const row of [{ tokenId: "1" }, { slug: "a", serial: 12 }, { slug: "a" }]) {
        const result = plan(sheet(row), copies, [listedCopy("1")]);
        expect(result.onListRows).toEqual([2]);
        expect(result.problems).toEqual([]);
      }
    });

    test("one the profile no longer holds is already on the list by its token id", () => {
      expect(plan(sheet({ tokenId: "9" }), [], [listedCopy("9")]).onListRows).toEqual([2]);
    });
  });

  describe("reasons", () => {
    test("unknown: no such collection", () => {
      const rows = sheet({ slug: "nope" }, { slug: "nope", serial: 1 });
      expect(reasons(plan(rows, three))).toEqual([
        [2, "unknown"],
        [3, "unknown"],
      ]);
    });

    test("not held: a token id, a serial, a collection, or more rows than copies", () => {
      const rows = sheet(
        { tokenId: "9", slug: "a" },
        { slug: "a", serial: 77 },
        { slug: "b" },
        ...times(4, { slug: "a" }),
      );
      const result = plan(rows, three);
      expect(added(result)).toEqual(["2", "3", "1"]);
      expect(reasons(result)).toEqual([
        [2, "not_held"],
        [3, "not_held"],
        [4, "not_held"],
        [8, "not_held"],
      ]);
    });

    test("not transferable: named, by serial, or the only copy left", () => {
      const copies = [copy("1", 12, { transferable: false }), copy("2", 5)];
      const rows = sheet({ tokenId: "1" }, { slug: "a", serial: 12 }, { slug: "a" }, { slug: "a" });
      const result = plan(rows, copies);
      expect(added(result)).toEqual(["2"]);
      expect(reasons(result)).toEqual([
        [2, "not_transferable"],
        [3, "not_transferable"],
        [5, "not_transferable"],
      ]);
    });

    test("same copy: a second row with the token id or its serial", () => {
      const rows = sheet({ tokenId: "1" }, { tokenId: "1" }, { slug: "a", serial: 12 });
      const result = plan(rows, three);
      expect(added(result)).toEqual(["1"]);
      expect(reasons(result)).toEqual([
        [3, "same_copy"],
        [4, "same_copy"],
      ]);
    });
  });

  test("planning a file again with its result listed adds nothing", () => {
    const copies = [
      ...three,
      copy("4", 7),
      copy("5", 7),
      copy("6", 9, { transferable: false }),
      copy("7", 1, { slug: "b" }),
      copy("8", 2, { slug: "b" }),
    ];
    const rows = sheet(
      { slug: "a" },
      { slug: "a", serial: 7 },
      { tokenId: "1" },
      { tokenId: "1" },
      { tokenId: "6" },
      { slug: "b" },
      { slug: "nope" },
    );
    const first = plan(rows, copies);
    expect(added(first)).toEqual(["2", "4", "1", "8"]);
    const second = plan(rows, copies, first.entries);
    expect(second.entries).toEqual([]);
    expect(second.onListRows).toEqual([2, 3, 4, 5, 7]);
  });
});

describe("an unbound list", () => {
  const plan = (rows: ImportRow[], handAdded: HandAdded = [], listType: ListType = "general") => {
    const found: ImportFound<ImportCopy> = {
      bound: false,
      slugs: SLUGS,
      slugByToken: new Map([["1", "a"]]),
    };
    return planImport({ listType, ratio: null, post: null }, rows, found, handAdded);
  };
  const added = (result: ReturnType<typeof plan>) => result.entries.map((e) => e.collectionSlug);

  test("repeated rows of a sale list add an entry each, all with the last one's ask", () => {
    const rows = sheet({ slug: "a", price: 5000 }, { slug: "a", price: 6000, note: "signed" });
    const base = { collectionSlug: "a", objektId: null, isQyop: false, ratio: null };
    expect(plan(rows, [], "sale")).toEqual({
      entries: [
        { ...base, price: 6000, note: "signed" },
        { ...base, price: 6000, note: "signed" },
      ],
      onListRows: [],
      problems: [],
      pins: [],
      asks: [],
      repriced: [],
      overruled: [2],
    });
  });

  test("a collection listed before the import skips all its rows", () => {
    const rows = sheet({ slug: "a" }, { slug: "b" }, { slug: "a" });
    const result = plan(rows, [listedCollection("a")]);
    expect(result.onListRows).toEqual([2, 4]);
    expect(added(result)).toEqual(["b"]);
  });

  test("a token id gives its collection, over the slug", () => {
    expect(added(plan(sheet({ tokenId: "1", slug: "b" })))).toEqual(["a"]);
  });

  test("a token id or slug that doesn't exist is unknown", () => {
    const result = plan(sheet({ tokenId: "9", slug: "a" }, { slug: "nope" }));
    expect(result.entries).toEqual([]);
    expect(reasons(result)).toEqual([
      [2, "unknown"],
      [3, "unknown"],
    ]);
  });

  test("a want list takes 20 of a collection, by slug and token id together", () => {
    const rows = sheet(...times(20, { slug: "a" }), { tokenId: "1" }, { slug: "a" }, { slug: "b" });
    const result = plan(rows, [], "want");
    expect(result.entries).toHaveLength(21);
    expect(reasons(result)).toEqual([
      [22, "over_limit"],
      [23, "over_limit"],
    ]);
    expect(plan(rows).entries).toHaveLength(23);
  });

  test("a collection not added by hand is added", () => {
    expect(added(plan(sheet({ slug: "a" }), [listedCollection("b")], "want"))).toEqual(["a"]);
  });

  test("planning a file again with its result listed adds nothing", () => {
    const rows = sheet(...times(22, { slug: "a" }), { tokenId: "1" }, { slug: "b" });
    const again = plan(rows, plan(rows, [], "want").entries, "want");
    expect(again).toMatchObject({ entries: [], problems: [] });
    expect(again.onListRows).toHaveLength(24);
  });
});

describe("values", () => {
  const valuesOf = (
    listType: ListType,
    ratio: number | null,
    row: Partial<ImportRow>,
    post: ListPost = null,
  ) => {
    const found = { bound: false, slugs: SLUGS, slugByToken: new Map() } as const;
    const { entries } = planImport(
      { listType, ratio, post },
      sheet({ slug: "a", ...row }),
      found,
      [],
    );
    const { price, isQyop, note, ratio: own } = entries[0]!;
    return { price, isQyop, note, ratio: own };
  };
  const none = { price: null, isQyop: false, note: null, ratio: null };
  const all = { price: 5, isQyop: false, note: "n", ratio: 3 };

  test("a list's type decides the columns it keeps", () => {
    expect(valuesOf("sale", null, all)).toEqual({ ...none, price: 5, note: "n" });
    expect(valuesOf("have", null, all)).toEqual({ ...none, note: "n", ratio: 3 });
    expect(valuesOf("want", null, all)).toEqual({ ...none, note: "n", ratio: 3 });
    expect(valuesOf("general", null, all)).toEqual({ ...none, note: "n" });
    expect(valuesOf("want", null, { isQyop: true })).toEqual(none);
  });

  test("a price of 0 is no price, and quote your own price clears it", () => {
    expect(valuesOf("sale", null, { price: 0 })).toEqual(none);
    expect(valuesOf("sale", null, { price: 5, isQyop: true })).toEqual({ ...none, isQyop: true });
  });

  test("a note is trimmed, and a blank one is none", () => {
    expect(valuesOf("sale", null, { note: " mint " }).note).toBe("mint");
    expect(valuesOf("sale", null, { note: "  " }).note).toBeNull();
  });

  test("a ratio equal to the list's follows the list", () => {
    expect(valuesOf("have", 2, { ratio: 2 }).ratio).toBeNull();
    expect(valuesOf("have", 2, { ratio: 20 }).ratio).toBe(20);
    expect(valuesOf("have", 2, {}).ratio).toBeNull();
  });

  test("in a post that said its ratio, the list's own number is not one to follow", () => {
    const post = { onTrade: true, says: { give: 3, get: 1 } };
    expect(valuesOf("have", 2, { ratio: 2 }, post).ratio).toBe(2);
    expect(valuesOf("have", 2, { ratio: 2 }, { onTrade: true, says: "none" }).ratio).toBe(2);
    expect(valuesOf("have", 2, { ratio: 2 }, { onTrade: true, says: null }).ratio).toBeNull();
    expect(valuesOf("have", 2, { ratio: 2 }, { ...post, onTrade: false }).ratio).toBeNull();
  });

  test("a 1 is kept only beside a ratio it replaces", () => {
    const post = { onTrade: true, says: { give: 3, get: 1 } };
    expect(valuesOf("have", null, { ratio: 1 }).ratio).toBeNull();
    expect(valuesOf("have", 2, { ratio: 1 }).ratio).toBe(1);
    expect(valuesOf("want", null, { ratio: 1 }, post).ratio).toBe(1);
    expect(valuesOf("want", 2, { ratio: 1 }, { onTrade: true, says: "none" }).ratio).toBeNull();
    expect(valuesOf("have", 2, { ratio: 3 }).ratio).toBe(3);
    expect(valuesOf("have", 2, {}).ratio).toBeNull();
  });
});

describe("an unbound sale list", () => {
  const found: ImportFound<ImportCopy> = {
    bound: false,
    slugs: SLUGS,
    slugByToken: new Map([["1", "c"]]),
    versioned: new Set(["a", "b"]),
  };
  const plan = (rows: ImportRow[], handAdded: HandAdded = []) =>
    planImport({ listType: "sale", ratio: null, post: null }, rows, found, handAdded);
  type Version = "original" | "reprint" | null;
  const held = (
    id: number,
    version: Version,
    price: number | null,
    note: string | null = null,
    slug = "a",
  ) => ({ collectionSlug: slug, objektId: null, id, version, price, isQyop: false, note });
  const entered = (result: ReturnType<typeof plan>) =>
    result.entries.map((e) => [e.collectionSlug, e.version ?? null, e.price, e.note]);
  const rs = { slug: "a", version: "reprint" } as const;
  const original = { slug: "a", version: "original" } as const;

  test("both versions of a collection come in with their own asks", () => {
    const result = plan(sheet({ ...original, price: 12 }, { ...rs, price: 5 }));
    expect(entered(result)).toEqual([
      ["a", "original", 12, null],
      ["a", "reprint", 5, null],
    ]);
    expect(result.overruled).toEqual([]);
  });

  test("a file with no versions gives entries with none", () => {
    expect(entered(plan(sheet({ slug: "a", price: 3 })))).toEqual([["a", null, 3, null]]);
  });

  test("a version on a collection with one version is a problem, named by token too", () => {
    const result = plan(sheet({ slug: "c", version: "original" }, { tokenId: "1", ...rs }));
    expect(result.entries).toEqual([]);
    expect(reasons(result)).toEqual([
      [2, "one_version"],
      [3, "one_version"],
    ]);
  });

  test("rows of one version share the last ask, part by part", () => {
    const result = plan(sheet({ ...rs, price: 5, note: "mint" }, { ...rs, price: 6 }));
    expect(entered(result)).toEqual([
      ["a", "reprint", 6, "mint"],
      ["a", "reprint", 6, "mint"],
    ]);
    expect(result.overruled).toEqual([2]);
  });

  test("a price in one row and a note in another are both used", () => {
    const result = plan(sheet({ ...rs, price: 5 }, { ...rs, note: "mint" }));
    expect(entered(result)[0]).toEqual(["a", "reprint", 5, "mint"]);
    expect(result.overruled).toEqual([]);
  });

  test("a row with no version counts as Original beside an Original row", () => {
    const result = plan(sheet({ slug: "a", price: 8 }, { ...original, price: 9 }));
    expect(entered(result)).toEqual([
      ["a", "original", 9, null],
      ["a", "original", 9, null],
    ]);
  });

  test("a new ask for a version on the list changes it and adds nothing", () => {
    const list = [held(1, "reprint", 5, "mint"), held(2, "reprint", 5, "mint")];
    const result = plan(sheet({ ...rs, price: 6 }), list);
    expect(result.entries).toEqual([]);
    expect(result.onListRows).toEqual([]);
    expect(result.repriced).toEqual([{ row: 2, rows: [2], price: 6, isQyop: false, note: "mint" }]);
    expect(result.asks).toEqual([
      { slug: "a", reprint: true, original: false, price: 6, isQyop: false, note: "mint" },
    ]);
  });

  test("a version on the list takes its ask from several rows", () => {
    const result = plan(sheet({ ...rs, price: 6 }, { ...rs, note: "new" }), [
      held(1, "reprint", 5),
    ]);
    expect(result.repriced).toEqual([
      { row: 3, rows: [2, 3], price: 6, isQyop: false, note: "new" },
    ]);
  });

  test("a row with no price and no note changes nothing", () => {
    const result = plan(sheet(rs), [held(1, "reprint", 5)]);
    expect(result).toMatchObject({ entries: [], onListRows: [2], repriced: [], asks: [] });
  });

  test("the other version is added", () => {
    const result = plan(sheet({ ...rs, price: 5 }), [held(1, "original", 12)]);
    expect(entered(result)).toEqual([["a", "reprint", 5, null]]);
    expect(result.repriced).toEqual([]);
  });

  test("an unversioned row is skipped when only the Original side is there", () => {
    expect(plan(sheet({ slug: "a" }), [held(1, "reprint", 5)]).entries).toHaveLength(1);
    expect(plan(sheet({ slug: "a" }), [held(1, "original", 5)]).onListRows).toEqual([2]);
  });

  test("an export of old rows with two asks changes nothing", () => {
    const list = [held(1, null, 12), held(2, null, 5)];
    const result = plan(sheet({ slug: "a", price: 12 }, { slug: "a", price: 5 }), list);
    expect(result).toMatchObject({
      entries: [],
      onListRows: [2, 3],
      repriced: [],
      asks: [],
      overruled: [],
    });
  });

  test("a list's own export changes nothing when its notes differ too", () => {
    const list = [held(1, null, 12, "mint"), held(2, null, 5)];
    const rows = sheet({ slug: "a", price: 12, note: "mint" }, { slug: "a", price: 5 });
    expect(plan(rows, list)).toMatchObject({ onListRows: [2, 3], asks: [], overruled: [] });
    expect(plan(sheet({ slug: "a", price: 6 }), list).asks).toHaveLength(1);
  });

  test("an old note saved with spaces around it is the same note", () => {
    const list = [held(1, null, 12, "mint "), held(2, null, 5, "")];
    const rows = sheet({ slug: "a", price: 12, note: "mint" }, { slug: "a", price: 5 });
    expect(plan(rows, list)).toMatchObject({ onListRows: [2, 3], asks: [], overruled: [] });
  });

  test("changes no price for a tab whose preview can't show it", () => {
    const rows = sheet({ ...rs, price: 9 }, { slug: "b", price: 4 });
    const result = planImport(
      { listType: "sale", ratio: null, post: null },
      rows,
      found,
      [held(1, "reprint", 5)],
      false,
    );
    expect(result).toMatchObject({ onListRows: [2], asks: [], repriced: [] });
    expect(result.entries).toHaveLength(1);
  });

  test("a stored price is matched at the column's precision", () => {
    const stored = [held(1, "reprint", 1234567.9)];
    expect(plan(sheet({ ...rs, price: 1234567.89 }), stored).onListRows).toEqual([2]);
  });

  test("planning a file again with its result listed changes nothing", () => {
    const rows = sheet({ ...original, price: 12 }, { ...rs, price: 5 }, { slug: "b", price: 2 });
    const listed = plan(rows).entries.map((e, i) =>
      held(i + 1, e.version ?? null, e.price, e.note, e.collectionSlug),
    );
    expect(plan(rows, listed)).toMatchObject({
      entries: [],
      onListRows: [2, 3, 4],
      repriced: [],
      asks: [],
    });
  });

  test("other lists ignore the version", () => {
    const rows = sheet({ slug: "c", version: "reprint" });
    for (const listType of ["general", "have"] as const) {
      const result = planImport({ listType, ratio: null, post: null }, rows, found, []);
      expect(result.entries).toHaveLength(1);
      expect(result.entries[0]).not.toHaveProperty("version");
      expect(result.problems).toEqual([]);
    }
  });
});

describe("versions on a want list", () => {
  const found = {
    bound: false,
    slugs: SLUGS,
    slugByToken: new Map([["1", "c"]]),
    versioned: new Set(["a", "b"]),
  } as const;
  type Version = "original" | "reprint" | undefined;
  const wanted = (rows: ImportRow[], held: Parameters<typeof planImport>[3] = []) =>
    planImport({ listType: "want", ratio: null, post: null }, rows, found, held);
  const said = (result: ReturnType<typeof wanted>) =>
    result.entries.map((e) => [e.collectionSlug, e.version ?? null]);
  const held = (version: Version) => [
    { collectionSlug: "a", objektId: null, version: version ?? null },
  ];
  const a = (version?: Version) => ({ slug: "a", version });

  test("an export into an empty list gives the same versions and counts", () => {
    const rows = sheet(a("original"), a("reprint"), a("reprint"), { slug: "b" });
    expect(said(wanted(rows))).toEqual([
      ["a", "original"],
      ["a", "reprint"],
      ["a", "reprint"],
      ["b", null],
    ]);
  });

  test("a row already there as that version or Any is skipped, and Any by either", () => {
    expect(wanted(sheet(a("reprint")), held(undefined)).onListRows).toEqual([2]);
    expect(wanted(sheet(a("reprint"), a()), held("reprint")).onListRows).toEqual([2, 3]);
    expect(said(wanted(sheet(a("original")), held("reprint")))).toEqual([["a", "original"]]);
  });

  test("an Any row is left out where the file names a version", () => {
    const result = wanted(sheet(a(), a("original")));
    expect(said(result)).toEqual([["a", "original"]]);
    expect(result.onListRows).toEqual([2]);
  });

  test("the limit covers the versions on the list and in the file", () => {
    const list = times(19, held("original")[0]!);
    const result = wanted(sheet(a("reprint"), a("reprint")), list);
    expect(said(result)).toEqual([["a", "reprint"]]);
    expect(reasons(result)).toEqual([[3, "over_limit"]]);
  });

  test("a version on a collection with one version is a problem", () => {
    const result = wanted(sheet({ tokenId: "1", version: "reprint" }));
    expect(reasons(result)).toEqual([[2, "one_version"]]);
  });
});

describe("notes on lists that aren't sale lists", () => {
  const found: ImportFound<ImportCopy> = { bound: false, slugs: SLUGS, slugByToken: new Map() };
  const plan = (listType: ListType, rows: ImportRow[], handAdded: HandAdded = []) =>
    planImport({ listType, ratio: null, post: null }, rows, found, handAdded);
  const notes = (result: ReturnType<typeof plan>) => result.entries.map((e) => e.note);
  const three = sheet({ slug: "a", note: "a" }, { slug: "a", note: "b" }, { slug: "a" });

  test("a want tile takes the last note given, and the rows not used are listed", () => {
    const result = plan("want", three);
    expect(notes(result)).toEqual(["b", "b", "b"]);
    expect(result.overruled).toEqual([2]);
  });

  test("a general list keeps each row's own", () => {
    const result = plan("general", three);
    expect(notes(result)).toEqual(["a", "b", null]);
    expect(result.overruled).toEqual([]);
  });

  test("a row for what the list holds is skipped whatever its note", () => {
    for (const type of ["have", "want", "general"] as const) {
      const result = plan(type, sheet({ slug: "a", note: "sealed" }), [listedCollection("a")]);
      expect(result).toMatchObject({ entries: [], onListRows: [2], asks: [], overruled: [] });
    }
  });
});
