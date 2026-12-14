import { describe, expect, test } from "bun:test";

import { collectionAddCounts, tokenAddCounts } from "./list-add-counts";

const held = (...entries: [string, boolean][]) =>
  new Map(entries.map(([id, transferable]) => [id, { transferable }]));

describe("tokenAddCounts", () => {
  test("all added", () => {
    expect(
      tokenAddCounts({
        requested: 2,
        tokenIds: ["a", "b"],
        held: held(["a", true], ["b", true]),
        inserted: 2,
      }),
    ).toEqual({ skipped: 0, unowned: 0, untransferable: 0 });
  });

  test("a token already in the list is skipped", () => {
    expect(
      tokenAddCounts({
        requested: 2,
        tokenIds: ["a", "b"],
        held: held(["a", true], ["b", true]),
        inserted: 1,
      }),
    ).toEqual({ skipped: 1, unowned: 0, untransferable: 0 });
  });

  test("a token held by someone else is unowned", () => {
    expect(
      tokenAddCounts({ requested: 2, tokenIds: ["a", "x"], held: held(["a", true]), inserted: 1 }),
    ).toEqual({ skipped: 0, unowned: 1, untransferable: 0 });
  });

  test("a repeated token sent twice counts as skipped once the list holds it", () => {
    expect(
      tokenAddCounts({ requested: 2, tokenIds: ["a", "a"], held: held(["a", true]), inserted: 1 }),
    ).toEqual({ skipped: 1, unowned: 0, untransferable: 0 });
  });

  test("an untransferable token is counted as untransferable only", () => {
    expect(
      tokenAddCounts({
        requested: 2,
        tokenIds: ["a", "g"],
        held: held(["a", true], ["g", false]),
        inserted: 1,
      }),
    ).toEqual({ skipped: 0, unowned: 0, untransferable: 1 });
  });

  test("an untransferable token sent twice is not also skipped", () => {
    expect(
      tokenAddCounts({ requested: 2, tokenIds: ["g", "g"], held: held(["g", false]), inserted: 0 }),
    ).toEqual({ skipped: 0, unowned: 0, untransferable: 2 });
  });

  test("an untransferable token already in the list is not also skipped", () => {
    expect(
      tokenAddCounts({ requested: 1, tokenIds: ["g"], held: held(["g", false]), inserted: 0 }),
    ).toEqual({ skipped: 0, unowned: 0, untransferable: 1 });
  });

  test("every reason together", () => {
    expect(
      tokenAddCounts({
        requested: 6,
        tokenIds: ["new", "old", "g", "g", "x", "y"],
        held: held(["new", true], ["old", true], ["g", false]),
        inserted: 1,
      }),
    ).toEqual({ skipped: 1, unowned: 2, untransferable: 2 });
  });
});

describe("collectionAddCounts", () => {
  const copy = (slug: string, transferable: boolean) => ({ slug, transferable });

  test("added, skipped and unowned collections", () => {
    expect(
      collectionAddCounts({
        slugs: ["a", "b", "c"],
        copies: [copy("a", true), copy("b", true)],
        addedSlugs: new Set(["a"]),
      }),
    ).toEqual({ skipped: 1, unowned: 1, untransferable: 0 });
  });

  test("one untransferable copy among three is counted and the rest added", () => {
    expect(
      collectionAddCounts({
        slugs: ["a"],
        copies: [copy("a", true), copy("a", false), copy("a", true)],
        addedSlugs: new Set(["a"]),
      }),
    ).toEqual({ skipped: 0, unowned: 0, untransferable: 1 });
  });

  test("a collection of untransferable copies only is neither skipped nor unowned", () => {
    expect(
      collectionAddCounts({
        slugs: ["a"],
        copies: [copy("a", false), copy("a", false)],
        addedSlugs: new Set(),
      }),
    ).toEqual({ skipped: 0, unowned: 0, untransferable: 2 });
  });

  test("transferable copies already in the list plus an untransferable one", () => {
    expect(
      collectionAddCounts({
        slugs: ["a"],
        copies: [copy("a", true), copy("a", false)],
        addedSlugs: new Set(),
      }),
    ).toEqual({ skipped: 1, unowned: 0, untransferable: 1 });
  });

  test("no copies at all", () => {
    expect(collectionAddCounts({ slugs: ["a", "b"], copies: [], addedSlugs: new Set() })).toEqual({
      skipped: 0,
      unowned: 2,
      untransferable: 0,
    });
  });
});
