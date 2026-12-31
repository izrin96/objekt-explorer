import { expect, test } from "bun:test";

import { listingMarks, versionsField } from "./listing-versions";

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

test("gives the figures apart unless every listing is an original", () => {
  expect(versionsField(true, 5, 0)).toEqual({});
  expect(versionsField(false, 5, 0)).toEqual({ versions: { original: 5, reprint: 0 } });
});
