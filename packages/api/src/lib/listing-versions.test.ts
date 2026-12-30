import { expect, test } from "bun:test";

import { listingMarks } from "./listing-versions";

test("marks every copy, and one too new or not indexed as unknown", () => {
  const found = new Map([
    ["marked", "reprint"],
    ["unmarked", "original"],
    ["too-new", null],
  ] as const);
  expect(listingMarks(["marked", "unmarked", "too-new", "not-indexed"], found)).toEqual({
    tokens: ["marked", "unmarked", "too-new", "not-indexed"],
    versions: ["reprint", "original", "unknown", "unknown"],
  });
});

test("names a copy listed twice once", () => {
  expect(listingMarks(["a", "a"], new Map([["a", "reprint"]]))).toEqual({
    tokens: ["a"],
    versions: ["reprint"],
  });
});
