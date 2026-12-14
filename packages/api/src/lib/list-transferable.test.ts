import { describe, expect, test } from "bun:test";

import { keepTransferable } from "./list-transferable";

const copy = (id: string, transferable: boolean) => ({ id, transferable });

describe("keepTransferable", () => {
  test("keeps order and counts the rest", () => {
    const out = keepTransferable([copy("a", true), copy("b", false), copy("c", true)]);
    expect(out.kept.map((c) => c.id)).toEqual(["a", "c"]);
    expect(out.untransferable).toBe(1);
  });

  test("empty input", () => {
    expect(keepTransferable([])).toEqual({ kept: [], untransferable: 0 });
  });

  test("all untransferable", () => {
    const out = keepTransferable([copy("a", false), copy("b", false)]);
    expect(out.kept).toEqual([]);
    expect(out.untransferable).toBe(2);
  });
});
