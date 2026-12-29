import { describe, expect, test } from "bun:test";

import { formatCell, OVERALL, openView } from "./open-view";

const rows = (...members: string[]) => members.map((member) => ({ member }));
const all = rows("SeoYeon", "JiWoo", "Kaede");
const cell = { season: "Binary02", class: "First" };
const shared = { open: "SeoYeon", cell: "Binary02-First" };

describe("open member and cell on the address", () => {
  test("a shared link opens the member and the cell", () => {
    expect(openView(shared, all)).toEqual({
      overall: false,
      member: "SeoYeon",
      cell,
      locked: false,
      openedByAddress: true,
    });
  });

  test("a formatted cell reads back, hyphen in the class or not", () => {
    for (const key of [cell, { season: "Spring25", class: "Two-Part" }]) {
      expect(openView({ open: "SeoYeon", cell: formatCell(key) }, all).cell).toEqual(key);
    }
  });

  test("nothing is open without them", () => {
    expect(openView({}, all)).toEqual({
      overall: false,
      member: undefined,
      cell: undefined,
      locked: false,
      openedByAddress: false,
    });
  });

  test("a member is named in any letter case", () => {
    expect(openView({ ...shared, open: "seoyeon" }, all).member).toBe("SeoYeon");
  });
});

describe("an address that names something not shown", () => {
  test("a member hidden by a filter shows again once the filter lets it", () => {
    const picked = ["JiWoo", "Kaede"];
    expect(openView(shared, rows("JiWoo", "Kaede"), picked).member).toBeUndefined();
    expect(openView(shared, rows("JiWoo", "Kaede"), picked).cell).toBeUndefined();
    expect(openView(shared, all)).toEqual({
      overall: false,
      member: "SeoYeon",
      cell,
      locked: false,
      openedByAddress: true,
    });
  });

  test("a cell the filters hide is still looked for, for the table to miss", () => {
    expect(openView(shared, all).cell).toEqual(cell);
  });

  test("a member that does not exist opens nothing", () => {
    expect(openView({ ...shared, open: "Nobody" }, all)).toEqual({
      overall: false,
      member: undefined,
      cell: undefined,
      locked: false,
      openedByAddress: false,
    });
  });

  test("a cell that does not exist is split for the table to miss", () => {
    expect(openView({ ...shared, cell: "Atom99-First" }, all).cell).toEqual({
      season: "Atom99",
      class: "First",
    });
  });

  test("a cell with no hyphen opens no cell", () => {
    expect(openView({ ...shared, cell: "Binary02" }, all)).toEqual({
      overall: false,
      member: "SeoYeon",
      cell: undefined,
      locked: false,
      openedByAddress: true,
    });
  });

  test("a cell is split at the first hyphen", () => {
    expect(openView({ ...shared, cell: "Binary02-A-B" }, all).cell).toEqual({
      season: "Binary02",
      class: "A-B",
    });
  });

  test("a cell counts only for the member named beside it", () => {
    expect(openView(shared, rows("JiWoo"), ["JiWoo"])).toEqual({
      overall: false,
      member: "JiWoo",
      cell: undefined,
      locked: true,
      openedByAddress: false,
    });
    expect(openView({ cell: "Binary02-First" }, rows("JiWoo"), ["JiWoo"]).cell).toBeUndefined();
  });
});

describe("Member filter narrows the list", () => {
  test("one picked member is open and cannot be closed", () => {
    expect(openView({}, rows("SeoYeon"), ["SeoYeon"])).toEqual({
      overall: false,
      member: "SeoYeon",
      cell: undefined,
      locked: true,
      openedByAddress: false,
    });
  });

  test("one picked member wins over the address, and keeps its own cell", () => {
    expect(openView(shared, rows("SeoYeon"), ["seoyeon"])).toEqual({
      overall: false,
      member: "SeoYeon",
      cell,
      locked: true,
      openedByAddress: true,
    });
  });

  test("one picked member with no row opens nothing", () => {
    expect(openView(shared, [], ["SeoYeon"]).member).toBeUndefined();
  });

  test("several picked open nothing by themselves", () => {
    expect(openView({}, rows("SeoYeon", "JiWoo"), ["SeoYeon", "JiWoo"])).toEqual({
      overall: false,
      member: undefined,
      cell: undefined,
      locked: false,
      openedByAddress: false,
    });
  });

  test("clearing the filter closes a table no cell was opened in", () => {
    expect(openView({}, all).member).toBeUndefined();
  });
});

describe("Overall on the address", () => {
  test("opens Overall and no member or cell", () => {
    expect(openView({ open: OVERALL, cell: "Binary02-First" }, all)).toEqual({
      overall: true,
      member: undefined,
      cell: undefined,
      locked: false,
      openedByAddress: true,
    });
  });

  test("gives way to one picked member, whose list has no Overall row", () => {
    const view = openView({ open: OVERALL }, rows("SeoYeon"), ["SeoYeon"]);
    expect(view).toMatchObject({ overall: false, member: "SeoYeon", openedByAddress: false });
  });

  test("opens nothing with no member listed", () => {
    expect(openView({ open: OVERALL }, []).overall).toBe(false);
  });
});
