import { describe, expect, test } from "bun:test";

import { stripTileTitle } from "./strip-tile-title";

describe("stripTileTitle", () => {
  test("joins the name and the ratio", () => {
    expect(stripTileTitle("Yeonji E101", "1:2 for yours")).toBe("Yeonji E101 · 1:2 for yours");
  });

  test("falls back to whichever half exists", () => {
    expect(stripTileTitle("Yeonji E101", undefined)).toBe("Yeonji E101");
    expect(stripTileTitle(undefined, "1:2")).toBe("1:2");
    expect(stripTileTitle(undefined, undefined)).toBeUndefined();
  });
});
