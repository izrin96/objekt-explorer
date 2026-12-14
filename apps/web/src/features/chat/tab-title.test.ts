import { describe, expect, test } from "bun:test";

import { tabBase, tabCount, tabTitle } from "./tab-title";

describe("tabTitle", () => {
  test("no prefix at zero", () => {
    expect(tabTitle(0, "Objekt Tracker")).toBe("Objekt Tracker");
  });

  test("prefixes the count", () => {
    expect(tabTitle(2, "Inbox · Objekt Tracker")).toBe("(2) Inbox · Objekt Tracker");
  });

  test("caps at 99+", () => {
    expect(tabTitle(99, "T")).toBe("(99) T");
    expect(tabTitle(100, "T")).toBe("(99+) T");
    expect(tabCount(5000)).toBe("99+");
  });
});

describe("tabBase", () => {
  test("a page title is its own base", () => {
    expect(tabBase(1, "Trade · Objekt Tracker")).toBe("Trade · Objekt Tracker");
    expect(tabBase(0, "Trade")).toBe("Trade");
  });

  test("drops our prefix from a title someone else wrote around it", () => {
    expect(tabBase(1, "X (1) Trade")).toBe("X Trade");
    expect(tabTitle(1, tabBase(1, "X (1) Trade"))).toBe("(1) X Trade");
    expect(tabBase(100, "X (99+) Trade")).toBe("X Trade");
  });
});
