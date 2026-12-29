import { describe, expect, test } from "bun:test";

import { wantedListIds } from "./wanted-list-ids";

const wanted = { a: [1], "a#original": [2], "a#reprint": [3] };
const copy = { slug: "a", mintedAt: "2026-01-01T00:00:00Z" };
const since = Date.parse("2026-12-01T00:00:00Z");

describe("wantedListIds", () => {
  test("Any and the copy's own version", () => {
    expect(wantedListIds(wanted, copy, since)).toEqual([1, 2]);
    expect(wantedListIds(wanted, { ...copy, reprint: true }, since)).toEqual([1, 3]);
  });

  test("a copy too new to be marked answers Any only", () => {
    expect(wantedListIds(wanted, { ...copy, mintedAt: "2026-12-02T00:00:00Z" }, since)).toEqual([
      1,
    ]);
  });
});
