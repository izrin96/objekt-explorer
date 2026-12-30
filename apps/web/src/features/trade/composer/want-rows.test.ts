import { describe, expect, test } from "bun:test";

import { wantRows } from "./want-rows";

const rows = [{ slug: "a" }, { slug: "b" }];

describe("wantRows", () => {
  test("leaves out a held row and keeps one not held", () => {
    expect(wantRows(rows, new Set(["a"]))).toEqual({ rows: [{ slug: "b" }], allHeld: false });
  });

  test("says when every row is held", () => {
    expect(wantRows(rows, new Set(["a", "b"]))).toEqual({ rows: [], allHeld: true });
  });

  test("does not call an empty input all held", () => {
    expect(wantRows([], new Set(["a"]))).toEqual({ rows: [], allHeld: false });
  });
});
