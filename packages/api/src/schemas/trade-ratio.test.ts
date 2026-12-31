import { describe, expect, test } from "bun:test";

import {
  entryRatioOf,
  followedRatio,
  listPostOf,
  listRatioInForce,
  listRatioSchema,
  ownRatioOf,
  postOfListIn,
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

  test("1 for 1 is 1 and null, apart from a stored 1 and 1", () => {
    expect(postRatioOf(row(1, null), "have")).toEqual({ give: 1, get: 1 });
    expect(postRatioOf(row(1, null), "want")).toEqual({ give: 1, get: 1 });
  });

  test("a Sell or Buy post says none, whatever its columns hold", () => {
    expect(postRatioOf(row(3, 1), "sale")).toBeNull();
    expect(postRatioOf(row(1, 1), "sale")).toBeNull();
    expect(postRatioOf(row(1, null), "sale")).toBeNull();
    expect(postRatioOf(row(1, null, false), "want")).toBeNull();
    expect(postRatioOf(row(3, 1, false), "want")).toBeNull();
  });

  test("a have-led post keeps its ratio when its Want only buys", () => {
    expect(postRatioOf(row(3, 1, false), "have")).toEqual({ give: 3, get: 1 });
  });
});

describe("listPostOf", () => {
  const of = (onTrade: boolean, leadType: string, give: number, matchHave = true) => ({
    ...row(give, 1, matchHave),
    onTrade,
    leadType,
  });

  test("the row the list is on Trade in, else the first", () => {
    expect(listPostOf([])).toBeNull();
    expect(listPostOf([of(false, "have", 2), of(true, "have", 3)])).toEqual({
      onTrade: true,
      swap: true,
      says: { give: 3, get: 1 },
    });
    expect(listPostOf([of(false, "have", 2), of(false, "have", 3)])?.says).toEqual({
      give: 2,
      get: 1,
    });
  });

  test("a Sell or Buy post is no swap and says nothing", () => {
    const none = { onTrade: true, swap: false, says: null };
    expect(listPostOf([of(true, "sale", 3)])).toEqual(none);
    expect(listPostOf([of(true, "want", 3, false)])).toEqual(none);
    expect(listPostOf([of(true, "want", 3)])?.swap).toBe(true);
  });
});

describe("listRatioInForce", () => {
  test("sleeps only on Trade in a post that said its ratio, or none", () => {
    expect(listRatioInForce(3, { onTrade: true, says: { give: 2, get: 1 } })).toBeNull();
    expect(listRatioInForce(3, { onTrade: true, says: { give: 1, get: 1 } })).toBeNull();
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
    expect(followedRatio(3, { onTrade: true, says: { give: 1, get: 1 } })).toEqual({
      give: 1,
      get: 1,
    });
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
    expect(ownRatioOf(1, { give: 1, get: 1 })).toBe(1);
    expect(ownRatioOf(2, null)).toBe(2);
    expect(ownRatioOf(null, 3)).toBeNull();
  });
});

describe("entryRatioOf", () => {
  const post = { onTrade: true, says: { give: 3, get: 1 } };

  test("its own, else its list's while that counts, never the post's", () => {
    expect(entryRatioOf(null, { ratio: 4, post: null })).toBe(4);
    expect(entryRatioOf(2, { ratio: 4, post: null })).toBe(2);
    expect(entryRatioOf(null, { ratio: 4, post })).toBeNull();
    expect(entryRatioOf(null, { ratio: 4, post: { ...post, says: "none" } })).toBeNull();
    expect(entryRatioOf(1, { ratio: null, post })).toBe(1);
    expect(entryRatioOf(1, { ratio: 4, post: { ...post, says: "none" } })).toBeNull();
  });
});

describe("postOfListIn", () => {
  const at = (leadListId: number, wantListId: number | null, ratioGive: number, on = true) => ({
    leadListId,
    wantListId,
    leadOnTrade: on,
    wantOnTrade: on,
    leadType: "have",
    ...row(ratioGive, 1),
  });

  test("the row the list is on Trade in, on either side", () => {
    const rows = [at(1, 9, 2, false), at(2, 9, 3)];
    expect(postOfListIn(rows, 9)).toMatchObject({ onTrade: true, says: { give: 3, get: 1 } });
    expect(postOfListIn(rows, 1)).toMatchObject({ onTrade: false, says: { give: 2, get: 1 } });
    expect(postOfListIn(rows, 5)).toBeNull();
  });
});
