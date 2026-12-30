import { describe, expect, test } from "bun:test";

import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { unobtainableSlugs } from "@/lib/unobtainables";

import {
  catalogueTotals,
  floorPercent,
  memberRows,
  memberTable,
  percentLabel,
  seasonClassTable,
  listedMembers,
  withHeld,
} from "./shape-progress";

const [unobtainable = ""] = unobtainableSlugs;

type Fields = Partial<{
  slug: string;
  member: string;
  members: string[];
  season: string;
  class: string;
  collectionNo: string;
  copies: number;
}>;

const objekt = (slug: string, fields: Fields = {}) =>
  ({
    slug,
    member: "SeoYeon",
    members: ["SeoYeon"],
    season: "Atom01",
    class: "First",
    collectionNo: "101Z",
    ...fields,
  }) as unknown as GridObjekt & ValidObjekt;

const chart = (...names: string[]) => names.map((name) => ({ name, color: `#${name}` }));

const byName = (a: string, b: string) => a.localeCompare(b);
const newestFirst = (a: string, b: string) => b.localeCompare(a);
const comparators = { compareNewestSeason: newestFirst, compareClass: byName };

const facts = (rows: ReturnType<typeof memberRows>) =>
  rows.map(({ member, collected, total, percent, held }) => ({
    member,
    collected,
    total,
    percent,
    held,
  }));

describe("floorPercent", () => {
  test("rounds down", () => {
    expect(floorPercent(2999, 3000, 1)).toBe(99.9);
    expect(floorPercent(3000, 3000, 1)).toBe(100);
  });

  test("keeps an exact percent", () => {
    expect(floorPercent(23, 40, 1)).toBe(57.5);
    expect(floorPercent(29, 50, 0)).toBe(58);
  });

  test("is nothing when nothing counts", () => {
    expect(floorPercent(0, 0, 1)).toBeUndefined();
    expect(floorPercent(0, 0, 0)).toBeUndefined();
  });
});

describe("memberRows", () => {
  test("counts a unit objekt in each of its members", () => {
    const unit = objekt("u", { member: "A x B x C", members: ["A", "B", "C"] });
    expect(facts(memberRows([unit], [unit], chart("A", "B", "C")))).toEqual(
      ["A", "B", "C"].map((member) => ({ member, collected: 1, total: 1, percent: 100, held: 1 })),
    );
  });

  test("falls back to the member when members is empty", () => {
    const one = objekt("a", { members: [] });
    expect(memberRows([one], [one], chart("SeoYeon"))[0]?.collected).toBe(1);
  });

  test("counts copies as held and the collection once", () => {
    const one = objekt("a");
    const [row] = memberRows([one], [one, one, one], chart("SeoYeon"));
    expect(row).toMatchObject({ collected: 1, held: 3 });
  });

  test("counts every copy a counted row stands for", () => {
    const [row] = memberRows([objekt("a")], [objekt("a", { copies: 900 })], chart("SeoYeon"));
    expect(row).toMatchObject({ collected: 1, held: 900 });
  });

  test("holds Welcome and Zero without collecting them", () => {
    const all = [objekt("a"), objekt("w", { class: "Welcome" }), objekt("z", { class: "Zero" })];
    const [row] = memberRows(all, all, chart("SeoYeon"));
    expect(row).toMatchObject({ collected: 1, total: 1, held: 3 });
  });

  test("leaves an unobtainable one out of both sides, held or not", () => {
    const all = [objekt("a"), objekt(unobtainable)];
    for (const owned of [all, [objekt("a")]]) {
      const [row] = memberRows(all, owned, chart("SeoYeon"));
      expect(row).toMatchObject({ collected: 1, total: 1, held: owned.length });
    }
  });

  test("lists a member of only unobtainable ones with no percent", () => {
    const [row] = memberRows([objekt(unobtainable)], [], chart("SeoYeon"));
    expect(row).toMatchObject({ collected: 0, total: 0, percent: undefined });
  });

  test("leaves out a member with nothing in scope, Welcome included", () => {
    const welcome = objekt("w", { member: "B", members: ["B"], class: "Welcome" });
    const rows = memberRows([objekt("a"), welcome], [welcome], chart("SeoYeon", "B", "C"));
    expect(rows.map((row) => row.member)).toEqual(["SeoYeon"]);
  });

  test("lists a former member only when picked", () => {
    const members = chart("SeoYeon", "MinGyeol");
    const catalogue = [objekt("a"), objekt("m", { member: "MinGyeol", members: ["MinGyeol"] })];
    const names = (picked?: string[]) =>
      memberRows(catalogue, [], listedMembers(members, picked)).map((row) => row.member);
    expect(names()).toEqual(["SeoYeon"]);
    expect(names(["mingyeol"])).toEqual(["MinGyeol"]);
    expect(names(["mingyeol", "SeoYeon"])).toEqual(["SeoYeon", "MinGyeol"]);
  });

  test("goes best first, then by the larger total, then by member order", () => {
    const of = (member: string, slug: string) => objekt(slug, { member, members: [member] });
    const catalogue = [
      of("A", "a1"),
      of("A", "a2"),
      of("B", "b1"),
      of("B", "b2"),
      of("B", "b3"),
      of("B", "b4"),
      of("C", "c1"),
      of("C", "c2"),
      of("D", "d1"),
    ];
    const owned = [of("A", "a1"), of("B", "b1"), of("B", "b2"), of("C", "c1"), of("D", "d1")];
    expect(memberRows(catalogue, owned, chart("A", "B", "C", "D")).map((r) => r.member)).toEqual([
      "D",
      "B",
      "A",
      "C",
    ]);
  });
});

describe("memberTable", () => {
  const catalogue = [
    objekt("a2", { collectionNo: "102Z" }),
    objekt("a1", { collectionNo: "101Z" }),
    objekt("d", { season: "Binary01", class: "Double" }),
    objekt(unobtainable, { season: "Binary01", class: "Special" }),
    objekt("w", { class: "Welcome" }),
    objekt("o", { member: "B", members: ["B"], season: "Cream01" }),
  ];
  const owned = [catalogue[1]!, catalogue[1]!, catalogue[3]!, catalogue[4]!];
  const table = memberTable(catalogue, owned, "SeoYeon", comparators);

  test("has a row per season, newest first, and a column per counted class", () => {
    expect(table.seasons.map((row) => row.season)).toEqual(["Binary01", "Atom01"]);
    expect(table.classes.map((column) => column.class)).toEqual(["Double", "First", "Special"]);
  });

  test("gives a cell its objekts by collection number", () => {
    const cell = table.cell({ season: "Atom01", class: "First" });
    expect(cell).toMatchObject({ collected: 1, total: 2 });
    expect(cell?.items.map((item) => [item.objekt.slug, item.owned])).toEqual([
      ["a1", true],
      ["a2", false],
    ]);
  });

  test("lists a cell of only unobtainable ones as 0 of 0", () => {
    const cell = table.cell({ season: "Binary01", class: "Special" });
    expect(cell).toMatchObject({ collected: 0, total: 0 });
    expect(cell?.items).toEqual([{ objekt: catalogue[3]!, owned: true, unobtainable: true }]);
  });

  test("has no cell where the member has no collection", () => {
    expect(table.cell({ season: "Atom01", class: "Double" })).toBeUndefined();
    expect(table.cell({ season: "Atom99", class: "First" })).toBeUndefined();
  });

  test("totals equal the member's row", () => {
    const [row] = memberRows(catalogue, owned, chart("SeoYeon"));
    expect(table.total).toEqual({ collected: row!.collected, total: row!.total });
    for (const parts of [table.seasons, table.classes]) {
      expect(parts.reduce((sum, part) => sum + part.collected, 0)).toBe(row!.collected);
      expect(parts.reduce((sum, part) => sum + part.total, 0)).toBe(row!.total);
    }
  });
});

describe("seasonClassTable", () => {
  test("counts an objekt of several members once, and adds up to the overall count", () => {
    const unit = objekt("u", { member: "A", members: ["A", "B"], class: "Unit" });
    const catalogue = [
      unit,
      objekt("a"),
      objekt("b", { season: "Binary01" }),
      objekt(unobtainable, { season: "Binary01" }),
      objekt("w", { class: "Welcome" }),
    ];
    const { seasons, classes, total } = seasonClassTable(catalogue, [unit, unit], comparators);
    expect(seasons).toEqual([
      { season: "Binary01", collected: 0, total: 1 },
      { season: "Atom01", collected: 1, total: 2 },
    ]);
    expect(classes).toEqual([
      { class: "First", collected: 0, total: 2 },
      { class: "Unit", collected: 1, total: 1 },
    ]);
    expect(total).toEqual(catalogueTotals(catalogue, new Set(["u"])));
  });
});

describe("withHeld", () => {
  const catalogue = [
    objekt("a"),
    objekt("b", { season: "Binary01" }),
    objekt("d", { season: "Divine01" }),
    objekt("w", { season: "Cream01", class: "Welcome" }),
  ];
  const owned = [objekt("a"), objekt("b", { season: "Binary01", copies: 3 }), catalogue[3]!];
  const { seasons } = seasonClassTable(catalogue, owned, comparators);
  const rows = withHeld(seasons, owned, newestFirst);

  test("adds every copy held to its season, newest first", () => {
    expect(rows.map(({ season, held }) => [season, held])).toEqual([
      ["Divine01", 0],
      ["Cream01", 1],
      ["Binary01", 3],
      ["Atom01", 1],
    ]);
  });

  test("lists a season with only Welcome held as 0 of 0", () => {
    expect(rows[1]).toEqual({ season: "Cream01", collected: 0, total: 0, held: 1 });
  });
});

describe("percentLabel", () => {
  test("writes the percent, or a dash where nothing counts", () => {
    expect(percentLabel(0, 8, 1)).toBe("0.0%");
    expect(percentLabel(29, 50, 0)).toBe("58%");
    expect(percentLabel(0, 0, 1)).toBe("—");
  });
});
