import { describe, expect, test } from "bun:test";

import type { GridObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { compareSupply, filterObjekts, sortObjekts } from "./filter-utils";
import { filterSearchSchema } from "./search-schema";

const NOW = 1_800_000_000;
const DAY = 86_400;

function row(slug: string, extra: Record<string, unknown> = {}) {
  return fromPartial<GridObjekt>({ slug, ...extra });
}

describe("filterObjekts member and colour", () => {
  const slugs = (list: GridObjekt[]) => list.map((r) => r.slug);

  test("a row with no members filters by its member", () => {
    const rows = [
      row("solo", { member: "JiWoo", members: [] }),
      row("unit", { member: "a X b", members: ["SeoYeon", "JiWoo"] }),
      row("other", { member: "HyeRin", members: ["HyeRin"] }),
    ];
    expect(slugs(filterObjekts({ member: ["jiwoo"] }, rows, NOW))).toEqual(["solo", "unit"]);
  });

  test("a colour near the target passes and an unparsable one never does", () => {
    const rows = [
      row("near", { backgroundColor: "#ff0000" }),
      row("far", { backgroundColor: "#0000ff" }),
      row("bad", { backgroundColor: "not a colour" }),
    ];
    const filters = { color: "#fe0101", colorSensitivity: 10 };
    expect(slugs(filterObjekts(filters, rows, NOW))).toEqual(["near"]);
    expect(slugs(filterObjekts(filters, rows, NOW))).toEqual(["near"]);
  });
});

describe("filterObjekts listed window", () => {
  const rows = [
    row("a", { listedAt: NOW - DAY / 2, floorPrice: 3 }),
    row("b", { listedAt: NOW - 3 * DAY, floorPrice: 1 }),
    row("c", { listedAt: NOW - 40 * DAY, floorPrice: 2 }),
    row("d", { listedAt: NOW - DAY / 2, floorPrice: null }),
  ];
  const slugs = (list: GridObjekt[]) => list.map((r) => r.slug);

  test("narrows by window and never grows as it shrinks", () => {
    const d30 = filterObjekts({ listed: "30d" }, rows, NOW);
    const d7 = filterObjekts({ listed: "7d" }, rows, NOW);
    const h24 = filterObjekts({ listed: "24h" }, rows, NOW);
    expect(slugs(d30)).toEqual(["a", "b", "d"]);
    expect(slugs(d7)).toEqual(["a", "b", "d"]);
    expect(slugs(h24)).toEqual(["a", "d"]);
  });

  test("composes with priced and a floor range", () => {
    expect(slugs(filterObjekts({ listed: "24h", priced: true }, rows, NOW))).toEqual(["a"]);
    expect(slugs(filterObjekts({ listed: "7d", floor_max: 2 }, rows, NOW))).toEqual(["b"]);
  });

  test("a row without listedAt passes", () => {
    expect(filterObjekts({ listed: "24h" }, [row("x")], NOW)).toHaveLength(1);
  });

  test("an unreadable window is dropped by the schema", () => {
    expect(filterSearchSchema.parse({ listed: "1y" }).listed).toBeUndefined();
    expect(filterSearchSchema.parse({ listed: "7d" }).listed).toBe("7d");
  });
});

describe("filterObjekts floor range of two floors", () => {
  const two = row("two", {
    floorPrice: 2,
    floorLines: [{ floorPrice: 5 }, { floorPrice: 2 }],
  });
  const kept = (floor_min: number, floor_max: number) =>
    filterObjekts({ floor_min, floor_max }, [two], NOW).length === 1;

  test("keeps the row when either floor is in the range", () => {
    expect(kept(4, 6)).toBe(true);
    expect(kept(1, 3)).toBe(true);
  });

  test("drops it between the floors and around neither", () => {
    expect(kept(3, 4)).toBe(false);
    expect(kept(6, 9)).toBe(false);
    expect(kept(0, 1)).toBe(false);
  });

  test("a floor of QYOP is in no range", () => {
    const qyop = row("qyop", {
      floorPrice: 2,
      floorLines: [{ floorPrice: null }, { floorPrice: 2 }],
    });
    expect(filterObjekts({ floor_max: 3 }, [qyop], NOW)).toHaveLength(1);
    expect(filterObjekts({ floor_min: 3 }, [qyop], NOW)).toHaveLength(0);
  });
});

describe("filterObjekts version", () => {
  const rows = [
    row("reprint", { serial: 1270, transferable: true, reprint: true, tags: ["jiwoo"] }),
    row("original", { serial: 12, transferable: true, tags: ["jiwoo"] }),
    row("hidden-reprint", { entryId: 1, transferable: true, reprint: true, tags: ["seoyeon"] }),
    row("hidden-original", { entryId: 2, transferable: true, tags: ["seoyeon"] }),
    row("collection", { tags: ["jiwoo"] }),
    row("counted", { copies: 3, minSerial: 12, tags: ["jiwoo"] }),
  ];
  const slugs = (filters: Parameters<typeof filterObjekts>[0], from = rows) =>
    filterObjekts(filters, from, NOW).map((r) => r.slug);

  test("each version takes its copies, and a row that is no copy matches neither", () => {
    expect(slugs({ version: "reprint" })).toEqual(["reprint", "hidden-reprint"]);
    expect(slugs({ version: "original" })).toEqual(["original", "hidden-original"]);
    expect(slugs({})).toHaveLength(6);
  });

  test("combines with transferable and a search", () => {
    const locked = row("locked-reprint", {
      serial: 1271,
      transferable: false,
      reprint: true,
      tags: ["jiwoo"],
    });
    const all = [...rows, locked];
    expect(slugs({ version: "reprint", search: "jiwoo" }, all)).toEqual([
      "reprint",
      "locked-reprint",
    ]);
    expect(slugs({ version: "reprint", search: "jiwoo", transferable: true }, all)).toEqual([
      "reprint",
    ]);
    expect(slugs({ version: "original", search: "jiwoo", transferable: true }, all)).toEqual([
      "original",
    ]);
  });

  test("an unknown version in the URL counts as All", () => {
    expect(slugs(filterSearchSchema.parse({ version: "first" }))).toHaveLength(6);
    expect(slugs(filterSearchSchema.parse({ version: "reprint" }))).toEqual([
      "reprint",
      "hidden-reprint",
    ]);
  });
});

describe("compareSupply", () => {
  const sort = (dir: "asc" | "desc", rows: GridObjekt[]) =>
    rows.toSorted(compareSupply(dir)).map((r) => r.slug);

  test("equal counts go cheapest first, in both directions", () => {
    const rows = [
      row("two", { listingCount: 3, floorPrice: 2 }),
      row("one", { listingCount: 3, floorPrice: 1 }),
    ];
    expect(sort("desc", rows)).toEqual(["one", "two"]);
    expect(sort("asc", rows)).toEqual(["one", "two"]);
  });

  test("unpriced goes last among equal counts", () => {
    const rows = [
      row("qyop", { listingCount: 5, floorPrice: null }),
      row("priced", { listingCount: 5, floorPrice: 9 }),
    ];
    expect(sort("desc", rows)).toEqual(["priced", "qyop"]);
    expect(sort("asc", rows)).toEqual(["priced", "qyop"]);
  });

  test("then newest listing, then slug", () => {
    const rows = [
      row("b", { listingCount: 2, floorPrice: 1, listedAt: 10 }),
      row("a", { listingCount: 2, floorPrice: 1, listedAt: 10 }),
      row("c", { listingCount: 2, floorPrice: 1, listedAt: 20 }),
    ];
    expect(sort("desc", rows)).toEqual(["c", "a", "b"]);
    expect(sort("asc", rows)).toEqual(["c", "a", "b"]);
  });

  test("the count follows the direction", () => {
    const rows = [row("few", { listingCount: 1 }), row("many", { listingCount: 4 })];
    expect(sort("desc", rows)).toEqual(["many", "few"]);
    expect(sort("asc", rows)).toEqual(["few", "many"]);
  });
});

describe("sortObjekts", () => {
  const MEMBERS = ["SeoYeon", "HyeRin", "JiWoo"];
  const SEASONS = ["Atom01", "Binary01", "Cream01"];
  const compareMember = (a: string, b: string) => MEMBERS.indexOf(a) - MEMBERS.indexOf(b);
  const compareSeason = (a: string, b: string) => SEASONS.indexOf(a) - SEASONS.indexOf(b);
  const card = (slug: string, member: string, season: string, collectionNo: string, extra = {}) =>
    row(slug, { member, season, collectionNo, ...extra });
  const rows = [
    card("a", "JiWoo", "Binary01", "101Z", { entryId: 3 }),
    card("b", "SeoYeon", "Binary01", "101Z", { entryId: 1 }),
    card("c", "HyeRin", "Atom01", "110Z", { entryId: 5 }),
    card("d", "SeoYeon", "Cream01", "101Z", { entryId: 2 }),
    card("e", "JiWoo", "Atom01", "101A", { entryId: 4 }),
    card("f", "SeoYeon", "Atom01", "110Z", { entryId: 6 }),
    card("g", "HyeRin", "Binary01", "101Z", { entryId: 7 }),
  ];
  const order = (filters: Record<string, unknown>, rarity?: Map<string, number>) =>
    sortObjekts(rows, filters, compareMember, compareSeason, rarity).map((r) => r.slug);

  test("date runs newest first by default, oldest first ascending", () => {
    expect(order({})).toEqual(["g", "f", "c", "e", "a", "d", "b"]);
    expect(order({ sort: "date", sort_dir: "asc" })).toEqual(["b", "d", "a", "e", "c", "f", "g"]);
  });

  test("a sort with no direction runs the way the sort menu names it", () => {
    expect(order({ sort: "season" })).toEqual(order({ sort: "season", sort_dir: "asc" }));
    expect(order({ sort: "member" })).toEqual(order({ sort: "member", sort_dir: "asc" }));
  });

  test("rare leads with the fewest copies and breaks ties by date", () => {
    const rarity = new Map([
      ["a", 5],
      ["b", 1],
      ["c", 5],
      ["d", 1],
    ]);
    expect(order({ sort: "rare", sort_dir: "asc" }, rarity)).toEqual([
      "b",
      "d",
      "a",
      "c",
      "e",
      "f",
      "g",
    ]);
    expect(order({ sort: "rare", sort_dir: "desc" }, rarity)).toEqual([
      "g",
      "f",
      "e",
      "c",
      "a",
      "d",
      "b",
    ]);
    expect(order({ sort: "rare" })).toEqual([]);
  });

  test("season sorts by season, then collection number, then member", () => {
    expect(order({ sort: "season", sort_dir: "asc" })).toEqual(["e", "f", "c", "b", "g", "a", "d"]);
    expect(order({ sort: "season", sort_dir: "desc" })).toEqual([
      "d",
      "b",
      "g",
      "a",
      "f",
      "c",
      "e",
    ]);
  });

  test("collection number sorts by number, then member", () => {
    expect(order({ sort: "collectionNo", sort_dir: "asc" })).toEqual([
      "e",
      "b",
      "d",
      "g",
      "a",
      "f",
      "c",
    ]);
    expect(order({ sort: "collectionNo", sort_dir: "desc" })).toEqual([
      "f",
      "c",
      "b",
      "d",
      "g",
      "a",
      "e",
    ]);
  });

  test("member sorts by member, then season, then collection number", () => {
    expect(order({ sort: "member", sort_dir: "asc" })).toEqual(["f", "b", "d", "c", "g", "e", "a"]);
    expect(order({ sort: "member", sort_dir: "desc" })).toEqual([
      "e",
      "a",
      "c",
      "g",
      "f",
      "b",
      "d",
    ]);
  });

  test("price sorts an objekt of a set as one with no price", () => {
    const set = { id: 1, size: 2, price: 9, asks: null, missing: 0 };
    const priced = [
      row("set", { price: 1, set }),
      row("dear", { price: 5 }),
      row("cheap", { price: 3 }),
    ];
    const by = (sort_dir: "asc" | "desc") =>
      sortObjekts(priced, { sort: "price", sort_dir }, compareMember, compareSeason).map(
        (r) => r.slug,
      );

    expect(by("asc")).toEqual(["cheap", "dear", "set"]);
    expect(by("desc")).toEqual(["dear", "cheap", "set"]);
  });

  test("keeps the input order on a full tie and leaves the input alone", () => {
    const twins = [card("x", "SeoYeon", "Atom01", "101Z"), card("y", "SeoYeon", "Atom01", "101Z")];
    const sorted = sortObjekts(twins, { sort: "member" }, compareMember, compareSeason);
    expect(sorted.map((r) => r.slug)).toEqual(["x", "y"]);
    expect(sorted).not.toBe(twins);
  });
});
