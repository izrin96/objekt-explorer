import { describe, expect, test } from "bun:test";

import { listCsv } from "@repo/api/lib/list-csv";
import type { ListType } from "@repo/api/schemas/list";
import { IMPORT_ROWS_MAX } from "@repo/api/schemas/list-import";

import { type Cell, importRows } from "./import-rows";
import { parseCsv } from "./parse-csv";

function run(cells: Cell[][], listType: ListType = "sale", isProfileBind = false) {
  const result = importRows(cells, { listType, isProfileBind });
  if (!result.ok) throw new Error(result.reason);
  return result;
}

function one(values: Record<string, Cell>, listType: ListType = "sale", isProfileBind = false) {
  const header = ["collection_slug", ...Object.keys(values)];
  const result = run([header, ["a", ...Object.values(values)]], listType, isProfileBind);
  return result.rows[0] ?? result.problems[0]!.reason;
}

const row = (extra: object = {}) => ({ row: 2, slug: "a", ...extra });

describe("header and identifiers", () => {
  test("headers are read trimmed, in any case, with spaces and hyphens as underscores", () => {
    const { rows } = run([
      [" Collection ID ", "My notes"],
      ["Atom01 JinSoul 101Z", "x"],
    ]);
    expect(rows).toEqual([{ row: 2, slug: "atom01-jinsoul-101z" }]);
    expect(run([["TOKEN-ID"], ["5"]]).rows).toEqual([{ row: 2, tokenId: "5" }]);
  });

  test("a run of spaces in a header is one underscore", () => {
    expect(run([["Collection  ID"], ["Atom01 JinSoul 101Z"]]).rows).toHaveLength(1);
  });

  test("the label names what the row adds when its identifiers disagree", () => {
    const header = ["collection_slug", "collection_id"];
    const labels = (slug: string) => run([header, [slug, "Atom01 JinSoul 101Z"]]).labels.get(2);
    expect(labels("atom01-jinsoul-101z")).toBe("Atom01 JinSoul 101Z");
    expect(labels("atom01-heejin-101z")).toBe("atom01-heejin-101z");
  });

  test("a slug is read in any case", () => {
    expect(run([["collection_slug"], ["Atom01-JinSoul-101Z"]]).rows).toEqual([
      { row: 2, slug: "atom01-jinsoul-101z" },
    ]);
  });

  test("a price the column can't hold is not read", () => {
    expect(one({ price: 1e39 })).toBe("bad_price");
    expect(one({ price: 1e-50 })).toBe("bad_price");
  });

  test("the first of two equal headers wins", () => {
    expect(
      run([
        ["collection_slug", "Collection Slug"],
        ["first", "second"],
      ]).rows,
    ).toEqual([{ row: 2, slug: "first" }]);
  });

  test("season, member and number make the slug", () => {
    expect(
      run([
        ["season", "member", "collection_no"],
        ["Ever01", "JooBin", "353Z"],
      ]).rows,
    ).toEqual([{ row: 2, slug: "ever01-joobin-353z" }]);
  });

  test("the first identifier filled wins", () => {
    const header = ["season", "member", "collection_no", "collection_id", "collection_slug"];
    const cells = [
      [...header, "token_id"],
      ["Ever01", "JooBin", "353Z", "Atom01 JinSoul 101Z", "picked", "7"],
      ["Ever01", "JooBin", "353Z", "Atom01 JinSoul 101Z", "picked", ""],
      ["Ever01", "JooBin", "353Z", "Atom01 JinSoul 101Z", "", ""],
      ["Ever01", "JooBin", "353Z", "  ", "", ""],
      ["Ever01", "", "", "", "", "7"],
    ];
    expect(run(cells).rows).toEqual([
      { row: 2, tokenId: "7", slug: "picked" },
      { row: 3, slug: "picked" },
      { row: 4, slug: "atom01-jinsoul-101z" },
      { row: 5, slug: "ever01-joobin-353z" },
      { row: 6, tokenId: "7" },
    ]);
  });

  test("a row naming no objekt is a problem", () => {
    const { rows, problems } = run([
      ["season", "member", "collection_no", "note"],
      ["Ever01", "JooBin", "", ""],
      ["", "", "", "hello"],
    ]);
    expect(rows).toEqual([]);
    expect(problems).toEqual([
      { row: 2, reason: "no_objekt" },
      { row: 3, reason: "no_objekt" },
    ]);
  });

  test("an identifier that can't name a collection is no_objekt, never a request refused", () => {
    const header = ["collection_slug", "collection_id"];
    const { rows, problems } = run([
      header,
      ["", "???"],
      ["x".repeat(256), ""],
      [new Date(0), "Atom01 JinSoul 101Z"],
    ]);
    expect(rows).toEqual([]);
    expect(problems.map((p) => p.reason)).toEqual(["no_objekt", "no_objekt", "no_objekt"]);
  });

  test.each(["12a", "-1", "1.5", "1e5", "9".repeat(256), new Date(0)])(
    "token_id %p is bad_token, whatever else names the objekt",
    (token) => {
      expect(one({ token_id: token })).toBe("bad_token");
    },
  );

  test("a token id keeps its text, and a number cell becomes text", () => {
    expect(one({ token_id: "0012" })).toEqual(row({ tokenId: "0012" }));
    expect(one({ token_id: 12345678 })).toEqual(row({ tokenId: "12345678" }));
  });
});

describe("values", () => {
  test.each([
    ["5000", 5000],
    ["5,000", 5000],
    ["5000.50", 5000.5],
    ["1,250,000.5", 1250000.5],
    [" 10 ", 10],
    [1250.5, 1250.5],
  ])("price %p is %p", (price, expected) => {
    expect(one({ price })).toEqual(row({ price: expected }));
  });

  test.each(["", "  ", "0", "0.00", 0, null])("price %p is no price", (price) => {
    expect(one({ price })).toEqual(row());
  });

  test.each(["5,50", "RM5", "5000 KRW", "ask me", "-5", -5, ".5", "5.", "1,00,000", "1e3"])(
    "price %p can't be read",
    (price) => {
      expect(one({ price })).toBe("bad_price");
    },
  );

  test("a price too long to be a number, a boolean and a date can't be read", () => {
    for (const price of ["9".repeat(400), true, new Date(0)]) {
      expect(one({ price })).toBe("bad_price");
    }
  });

  test.each(["true", "TRUE", " True ", true])(
    "is_qyop %p clears the price, which must be readable",
    (qyop) => {
      expect(one({ is_qyop: qyop, price: "5" })).toEqual(row({ isQyop: true }));
      expect(one({ is_qyop: qyop, price: "ask me" })).toBe("bad_price");
    },
  );

  test.each(["false", "FALSE", "", false])("is_qyop %p keeps the price", (qyop) => {
    expect(one({ is_qyop: qyop, price: "5" })).toEqual(row({ price: 5 }));
  });

  test("any other is_qyop can't be read", () => {
    for (const qyop of ["yes", 1, new Date(0)]) expect(one({ is_qyop: qyop })).toBe("bad_qyop");
  });

  test.each(["=1+1", "+a", "-a", "@a", "\ta", "\ra"])(
    "the note %j loses the one apostrophe the export adds",
    (note) => {
      expect(one({ note: ` '${note} ` })).toEqual(row({ note }));
    },
  );

  test("other apostrophes stay, and a blank note is none", () => {
    expect(one({ note: "'tis" })).toEqual(row({ note: "'tis" }));
    expect(one({ note: "''=x" })).toEqual(row({ note: "''=x" }));
    expect(one({ note: "  " })).toEqual(row());
    expect(one({ note: 42 })).toEqual(row({ note: "42" }));
  });

  test("a note takes 255 characters, counted after the apostrophe", () => {
    const note = `=${"x".repeat(254)}`;
    expect(one({ note: `'${note}` })).toEqual(row({ note }));
    expect(one({ note: "x".repeat(256) })).toBe("bad_note");
    expect(one({ note: "a\0b" })).toBe("bad_note");
    expect(one({ note: new Date(0) })).toBe("bad_note");
  });

  test.each(["1", 1, "2", 3, "20", "99"])("ratio %p is read", (ratio) => {
    expect(one({ ratio }, "have")).toEqual(row({ ratio: Number(ratio) }));
    expect(one({ ratio }, "want")).toEqual(row({ ratio: Number(ratio) }));
  });

  test.each([""])("ratio %p follows", (ratio) => {
    expect(one({ ratio }, "have")).toEqual(row());
  });

  test.each(["0", "100", "2.5", "1:2", "x", new Date(0)])("ratio %p can't be read", (ratio) => {
    expect(one({ ratio }, "have")).toBe("bad_ratio");
  });

  test("a serial is read on a bound list", () => {
    expect(one({ serial: "0012" }, "general", true)).toEqual(row({ serial: 12 }));
    expect(one({ serial: 7 }, "general", true)).toEqual(row({ serial: 7 }));
    expect(one({ serial: "" }, "general", true)).toEqual(row());
  });

  test.each(["0", "-1", "1.5", "#12", "2147483648", new Date(0)])(
    "serial %p can't be read on a bound list, and is ignored on another",
    (serial) => {
      expect(one({ serial }, "general", true)).toBe("bad_serial");
      expect(one({ serial }, "general")).toEqual(row());
    },
  );

  test("beside a token id, the unknown serial an export writes is no serial", () => {
    for (const serial of ["0", "'-1", -1]) {
      expect(one({ token_id: "9", serial }, "general", true)).toEqual(row({ tokenId: "9" }));
    }
    expect(one({ token_id: "9", serial: "x" }, "general", true)).toBe("bad_serial");
    expect(one({ token_id: "9", serial: "12" }, "general", true)).toEqual(
      row({ tokenId: "9", serial: 12 }),
    );
  });

  test("a value is checked only where the list's type uses its column", () => {
    const junk = { price: "x", is_qyop: "x", note: "x".repeat(300), ratio: "x", serial: "x" };
    expect(one({ ...junk, note: "" }, "general")).toEqual(row());
    expect(one({ price: "x" }, "have")).toEqual(row());
    expect(one({ ratio: "x" }, "sale")).toEqual(row());
  });
});

test.each(["general", "have", "want"] as const)("a %s list reads the note", (listType) => {
  expect(one({ note: "small dent" }, listType)).toEqual(row({ note: "small dent" }));
  expect(one({ note: "x".repeat(300) }, listType)).toBe("bad_note");
});

describe("version", () => {
  test.each([
    ["original", "original"],
    [" Original ", "original"],
    ["reprint", "reprint"],
    ["REPRINT", "reprint"],
    ["rs", "reprint"],
    ["RS", "reprint"],
  ])("%p is %p", (version, expected) => {
    expect(one({ version })).toEqual(row({ version: expected }));
  });

  test("an empty cell, or no column, is no version", () => {
    expect(one({ version: "  " })).toEqual(row());
    expect(one({ price: "5" })).toEqual(row({ price: 5 }));
  });

  test.each(["first", "originals", 1, new Date(0)])("%p can't be read", (version) => {
    expect(one({ version })).toBe("bad_version");
  });

  test.each([
    ["sale", true],
    ["general", false],
    ["have", false],
  ] as const)("a %s list (bound: %p) leaves it out and names it once", (listType, bound) => {
    const cells = [
      ["collection_slug", "version"],
      ["a", "first"],
      ["a", "rs"],
    ];
    const result = run(cells, listType, bound);
    expect(result.rows).toEqual([row(), { row: 3, slug: "a" }]);
    expect(result.problems).toEqual([]);
    expect(result.unusedColumns).toEqual(["version"]);
  });
});

test("a want list reads the version beside the ratio", () => {
  expect(one({ version: "RS", ratio: "2" }, "want")).toEqual(row({ version: "reprint", ratio: 2 }));
});

describe("unused columns", () => {
  const header = ["collection_slug", "price", "is_qyop", "note", "ratio", "serial", "artist"];
  const cells = [header, ["a", "5", "true", "hi", "2", "3", "triples"]];

  test.each([
    ["general", ["price", "is_qyop", "ratio"]],
    ["sale", ["ratio"]],
    ["have", ["price", "is_qyop"]],
    ["want", ["price", "is_qyop"]],
  ] as const)("a %s list leaves out %p", (listType, unused) => {
    expect(run(cells, listType).unusedColumns).toEqual([...unused]);
  });

  test("empty columns, a false is_qyop, rule lines and blank rows report nothing", () => {
    const result = run(
      [
        [...header, "rule"],
        ["a", "", "false", " ", null, "", "", ""],
        ["", "", "", "", "3", "", "", "any tripleS"],
        ["", "", "", "", "", "", "", ""],
      ],
      "general",
    );
    expect(result.unusedColumns).toEqual([]);
  });

  test("an is_qyop that is neither blank nor false counts as filled", () => {
    const cells = [
      ["collection_slug", "is_qyop"],
      ["a", "yes"],
    ];
    expect(run(cells, "want").unusedColumns).toEqual(["is_qyop"]);
  });

  test("a problem row still counts its filled columns", () => {
    expect(
      run(
        [
          ["collection_slug", "price"],
          ["", "5"],
        ],
        "want",
      ).unusedColumns,
    ).toEqual(["price"]);
  });
});

describe("rows, numbers and refusals", () => {
  test("blank rows are skipped and still numbered", () => {
    const { rows, problems } = run([
      ["collection_slug", "price"],
      ["", ""],
      ["a", ""],
      [],
      [null, "  "],
      ["", "5"],
    ]);
    expect(rows).toEqual([{ row: 3, slug: "a" }]);
    expect(problems).toEqual([{ row: 6, reason: "no_objekt" }]);
  });

  test("a filled rule with no identifier is a rule line", () => {
    const result = run(
      [
        ["collection_slug", "season", "member", "collection_no", "rule", "ratio"],
        ["", "", "", "", "any CC366", "9"],
        ["", "Cream02", "", "", "any CC366", ""],
        ["a", "", "", "", "any CC366", ""],
      ],
      "want",
    );
    expect(result.ruleRows).toBe(2);
    expect(result.rows).toEqual([{ row: 4, slug: "a" }]);
    expect(result.problems).toEqual([]);
    expect([...result.labels.keys()]).toEqual([4]);
  });

  test("a file of rule lines alone is not empty", () => {
    expect(
      run(
        [
          ["collection_slug", "rule"],
          ["", "any CC366"],
        ],
        "want",
      ),
    ).toMatchObject({
      rows: [],
      problems: [],
      ruleRows: 1,
    });
  });

  test("labels name each row as the file does", () => {
    const header = ["token_id", "collection_slug", "season", "member", "collection_no"];
    const { labels } = run([
      [...header, "collection_id", "price"],
      ["1", "ever01-joobin-353z", "Ever01", "JooBin", "353Z", "Ever01 JooBin 353Z", ""],
      ["1", "ever01-joobin-353z", "Ever01", "JooBin", "353Z", "", ""],
      ["1", "s", "Ever01", "", "353Z", "", ""],
      ["x", "", "", "", "", "", ""],
      ["", "", "", "", "", "", "5"],
    ]);
    expect([...labels]).toEqual([
      [2, "Ever01 JooBin 353Z"],
      [3, "Ever01 JooBin 353Z"],
      [4, "s"],
      [5, "x"],
    ]);
  });

  const refusal = (cells: Cell[][]) =>
    importRows(cells, { listType: "general", isProfileBind: false });

  test("no column that names an objekt", () => {
    for (const header of [["price", "note"], ["season", "member"], ["Token"]]) {
      expect(refusal([header, ["1", "2"]])).toEqual({ ok: false, reason: "no_columns" });
    }
    expect(refusal([[], ["a"]])).toEqual({ ok: false, reason: "no_columns" });
  });

  test("nothing under the header is empty", () => {
    for (const cells of [[], [[""]], [["token_id"]], [["token_id"], [""], [null]]]) {
      expect(refusal(cells)).toEqual({ ok: false, reason: "empty" });
    }
  });

  test("the limit counts objekt rows, problems included, not blank rows or rule lines", () => {
    const header = ["collection_slug", "rule"];
    const full = [
      header,
      ["", ""],
      ["", "any CC366"],
      ["", "x".repeat(3)],
      ...Array.from({ length: IMPORT_ROWS_MAX - 1 }, () => ["a", ""]),
      ["x".repeat(256), ""],
    ];
    const result = run(full, "general");
    expect(result.rows.length + result.problems.length).toBe(IMPORT_ROWS_MAX);
    expect(result.ruleRows).toBe(2);
    expect(refusal([...full, ["a", ""]])).toEqual({ ok: false, reason: "too_many_rows" });
  });
});

describe("the export's own file", () => {
  type Entry = Parameters<typeof listCsv>[0][number];

  const entry: Entry = {
    slug: "cream02-yooyeon-201z",
    collectionId: "Cream02 YooYeon 201Z",
    season: "Cream02",
    member: "YooYeon",
    artist: "triples",
    class: "Special",
    collectionNo: "201Z",
    onOffline: "online",
    price: null,
    isQyop: false,
    note: null,
    ratio: null,
  };
  const other: Entry = {
    ...entry,
    slug: "atom01-jinsoul-101z",
    collectionId: "Atom01 JinSoul 101Z",
    season: "Atom01",
    member: "JinSoul",
    collectionNo: "101Z",
  };
  const rule = {
    kind: "set",
    artist: "tripleS",
    season: null,
    collectionNo: null,
    class: null,
    editions: [],
    members: [],
    prio: [],
    skipOwned: false,
    version: null,
    ratio: 4,
  } satisfies Parameters<typeof listCsv>[1][number];

  const NO_RATIO = { ratio: null, post: null };

  const read = (csv: string, listType: ListType, isProfileBind: boolean) =>
    run(parseCsv(csv) as string[][], listType, isProfileBind);

  test("general: the same collections, each as many times", () => {
    const result = read(listCsv([entry, other, entry], [], NO_RATIO), "general", false);
    expect(result.rows).toEqual([
      { row: 2, slug: entry.slug },
      { row: 3, slug: other.slug },
      { row: 4, slug: entry.slug },
    ]);
    expect(result).toMatchObject({ problems: [], ruleRows: 0, unusedColumns: [] });
  });

  test("sale: the same copies, prices and notes", () => {
    const note = '=1+1, "quoted"\nsecond line';
    const csv = listCsv(
      [
        { ...entry, serial: 12, tokenId: "4001", transferable: true, price: 1250.5, note },
        { ...other, serial: 0, tokenId: "4002", transferable: true, price: 5000 },
        { ...other, serial: -1, tokenId: "4003", transferable: false, isQyop: true, note: "-1" },
      ],
      [],
      NO_RATIO,
    );
    const result = read(csv, "sale", true);
    expect(result.rows).toEqual([
      { row: 2, slug: entry.slug, tokenId: "4001", serial: 12, price: 1250.5, note },
      { row: 3, slug: other.slug, tokenId: "4002", price: 5000 },
      { row: 4, slug: other.slug, tokenId: "4003", isQyop: true, note: "-1" },
    ]);
    expect(result).toMatchObject({ problems: [], unusedColumns: [] });
  });

  test("have: the same copies, notes and ratios, the list's ratio filled in", () => {
    const csv = listCsv(
      [
        { ...entry, serial: 1, tokenId: "1", note: "small dent" },
        { ...other, serial: 2, tokenId: "2", ratio: 3 },
      ],
      [],
      { ratio: 2, post: null },
    );
    const result = read(csv, "have", true);
    expect(result.rows).toEqual([
      { row: 2, slug: entry.slug, tokenId: "1", serial: 1, note: "small dent", ratio: 2 },
      { row: 3, slug: other.slug, tokenId: "2", serial: 2, ratio: 3 },
    ]);
    expect(result).toMatchObject({ problems: [], unusedColumns: [] });
  });

  test("unbound sale: both versions come back with their prices and notes", () => {
    const csv = listCsv(
      [
        { ...entry, price: 12, version: "original" },
        { ...entry, price: 5, note: "mint", version: "reprint" },
        { ...other, price: 3 },
      ],
      [],
      NO_RATIO,
    );
    const result = read(csv, "sale", false);
    expect(result.rows).toEqual([
      { row: 2, slug: entry.slug, price: 12, version: "original" },
      { row: 3, slug: entry.slug, price: 5, note: "mint", version: "reprint" },
      { row: 4, slug: other.slug, price: 3 },
    ]);
    expect(result).toMatchObject({ problems: [], unusedColumns: [] });
  });

  test("want: each version comes back", () => {
    const csv = listCsv(
      [{ ...entry, version: "original" }, { ...entry, version: "reprint" }, other],
      [],
      NO_RATIO,
    );
    const result = read(csv, "want", false);
    expect(result.rows).toEqual([
      { row: 2, slug: entry.slug, version: "original" },
      { row: 3, slug: entry.slug, version: "reprint" },
      { row: 4, slug: other.slug },
    ]);
    expect(result).toMatchObject({ problems: [], unusedColumns: [] });
  });

  test("want: rules counted and left out, ratios kept", () => {
    const csv = listCsv([{ ...entry, ratio: 5 }, other, other], [rule, rule], NO_RATIO);
    const result = read(csv, "want", false);
    expect(result.rows).toEqual([
      { row: 4, slug: entry.slug, ratio: 5 },
      { row: 5, slug: other.slug },
      { row: 6, slug: other.slug },
    ]);
    expect(result).toMatchObject({ problems: [], ruleRows: 2, unusedColumns: [] });
  });
});
