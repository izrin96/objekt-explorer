import { describe, expect, test } from "bun:test";

import {
  followedRatio,
  listRatioInForce,
  listRatioSchema,
  ownRatioOf,
  postRatioOf,
  postRatioSchema,
  tradeRatioSchema,
} from "./trade-ratio";

const row = (ratioGive: number | null, ratioGet: number | null, matchHave = true) => ({
  ratioGive,
  ratioGet,
  matchHave,
});

describe("ranges", () => {
  test("an own ratio is 1 to 99, a list's 2 to 99", () => {
    const takes = (schema: typeof tradeRatioSchema) =>
      [0, 1, 2, 99, 100, 2.5].filter((n) => schema.safeParse(n).success);
    expect(takes(tradeRatioSchema)).toEqual([1, 2, 99]);
    expect(takes(listRatioSchema)).toEqual([2, 99]);
    expect(postRatioSchema.safeParse({ give: 99, get: 1 }).success).toBe(true);
    expect(postRatioSchema.safeParse({ give: 0, get: 1 }).success).toBe(false);
    expect(postRatioSchema.safeParse({ give: 3 }).success).toBe(false);
  });
});

describe("postRatioOf", () => {
  test("never said, said none, and a pair as typed", () => {
    expect(postRatioOf(row(null, null), "have")).toBeNull();
    expect(postRatioOf(row(1, 1), "have")).toBe("none");
    expect(postRatioOf(row(6, 2), "have")).toEqual({ give: 6, get: 2 });
    expect(postRatioOf(row(4, 4), "want")).toEqual({ give: 4, get: 4 });
  });

  test("a Sell or Buy post says none, whatever its columns hold", () => {
    expect(postRatioOf(row(3, 1), "sale")).toBeNull();
    expect(postRatioOf(row(1, 1), "sale")).toBeNull();
    expect(postRatioOf(row(3, 1, false), "want")).toBeNull();
  });

  test("a have-led post keeps its ratio when its Want only buys", () => {
    expect(postRatioOf(row(3, 1, false), "have")).toEqual({ give: 3, get: 1 });
  });
});

describe("listRatioInForce", () => {
  test("sleeps only on Trade in a post that said its ratio, or none", () => {
    expect(listRatioInForce(3, { onTrade: true, says: { give: 2, get: 1 } })).toBeNull();
    expect(listRatioInForce(3, { onTrade: true, says: "none" })).toBeNull();
    expect(listRatioInForce(3, { onTrade: true, says: null })).toBe(3);
    expect(listRatioInForce(3, { onTrade: false, says: { give: 2, get: 1 } })).toBe(3);
    expect(listRatioInForce(3, null)).toBe(3);
    expect(listRatioInForce(null, null)).toBeNull();
  });
});

describe("followedRatio", () => {
  test("the post's ratio, nothing when it said none, else the list's", () => {
    const pair = { give: 2, get: 1 };
    expect(followedRatio(3, { onTrade: true, says: pair })).toEqual(pair);
    expect(followedRatio(3, { onTrade: true, says: "none" })).toBeNull();
    expect(followedRatio(3, { onTrade: true, says: null })).toBe(3);
    expect(followedRatio(3, { onTrade: false, says: pair })).toBe(3);
    expect(followedRatio(null, null)).toBeNull();
  });
});

describe("ownRatioOf", () => {
  test("drops a 1 with nothing to follow, and keeps it beside a ratio", () => {
    expect(ownRatioOf(1, null)).toBeNull();
    expect(ownRatioOf(1, 3)).toBe(1);
    expect(ownRatioOf(1, { give: 3, get: 1 })).toBe(1);
    expect(ownRatioOf(2, null)).toBe(2);
    expect(ownRatioOf(null, 3)).toBeNull();
  });
});
