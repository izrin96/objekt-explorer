import { describe, expect, test } from "bun:test";

import type { ListObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import {
  entrySetViews,
  type FeedSet,
  feedSetViews,
  hasMoreMatches,
  looseCopies,
  moreSetsText,
  setOfferLabel,
} from "./set-tiles";

const feed = (extra: Partial<FeedSet> = {}): FeedSet => ({
  id: 1,
  size: 2,
  slugs: ["a", "b"],
  ...extra,
});

const objekt = (slug: string) => fromPartial<ValidObjekt>({ slug });
const context = { collections: { a: objekt("a") }, currency: "USD", near: undefined };

describe("feedSetViews", () => {
  test("labels the set and names each objekt, known or not", () => {
    const [view] = feedSetViews([feed({ price: 9 })], context);

    expect(view).toMatchObject({ id: 1, label: "Set of 2 · $9.00", rest: 0 });
    expect(view!.objekts).toEqual([
      { slug: "a", objekt: objekt("a") },
      { slug: "b", objekt: undefined },
    ]);
  });

  test("counts the objekts a post leaves unnamed", () => {
    expect(feedSetViews([feed({ size: 60, asks: 4 })], context)[0]).toMatchObject({
      label: "Set of 60 for 4",
      rest: 58,
    });
  });

  test("a near set takes the side's verb", () => {
    const near = feed({ near: [3] });

    expect(feedSetViews([near], { ...context, near: "sell" })[0]!.near).toBe("sell");
    expect(feedSetViews([feed()], { ...context, near: "sell" })[0]!.near).toBeUndefined();
  });
});

type Set = NonNullable<ListObjekt["set"]>;

const entry = (entryId: number, set?: Partial<Set>) =>
  fromPartial<ListObjekt>({
    entryId,
    slug: `slug-${entryId}`,
    ...(set && { set: { size: 2, price: null, asks: null, missing: 0, ...set } }),
  });

describe("entrySetViews", () => {
  test("whole sets only, newest set and newest objekt first", () => {
    const entries = [
      entry(1, { id: 5 }),
      entry(2, { id: 5 }),
      entry(3, { id: 8, price: 9 }),
      entry(4, { id: 8, price: 9 }),
      entry(5, { id: 9, missing: 1 }),
      entry(6),
    ];
    const { sets, more } = entrySetViews(entries, "USD");

    expect(sets.map((set) => [set.id, set.label, set.objekts.map((o) => o.slug)])).toEqual([
      [8, "Set of 2 · $9.00", ["slug-4", "slug-3"]],
      [5, "Set of 2", ["slug-2", "slug-1"]],
    ]);
    expect(more).toBe(0);
  });

  test("a set with no number carries its objekts' highest ratio, on a side that swaps", () => {
    const entries = [
      { ...entry(1, { id: 5 }), ratio: 3 },
      entry(2, { id: 5 }),
      { ...entry(3, { id: 8, asks: 4 }), ratio: 3 },
      entry(4, { id: 8, asks: 4 }),
    ];
    const ratios = (swaps: { listRatio: number | null } | null) =>
      entrySetViews(entries, null, swaps).sets.map((set) => set.ratio);

    expect(ratios({ listRatio: 2 })).toEqual([undefined, 3]);
    expect(ratios(null)).toEqual([undefined, undefined]);
  });

  test("shows four sets and counts the rest", () => {
    const entries = [1, 2, 3, 4, 5, 6].map((id) => entry(id, { id, size: 1 }));
    const { sets, more } = entrySetViews(entries, null);

    expect(sets.map((set) => set.id)).toEqual([6, 5, 4, 3]);
    expect(more).toBe(2);
  });

  test("names 24 objekts of a set and counts the rest", () => {
    const entries = Array.from({ length: 30 }, (_, i) => entry(i + 1, { id: 1, size: 30 }));
    const [set] = entrySetViews(entries, null).sets;

    expect(set!.objekts).toHaveLength(24);
    expect(set!.rest).toBe(6);
  });
});

describe("setOfferLabel", () => {
  test("a sale set says its price", () => {
    expect(setOfferLabel("sale", { price: 9 }, "USD")).toBe("Buy for $9.00");
  });

  test("with no price, a price of 0 or no currency, the buyer names one", () => {
    expect(setOfferLabel("sale", {}, "USD")).toBe("Name your price");
    expect(setOfferLabel("sale", { price: 0 }, "USD")).toBe("Name your price");
    expect(setOfferLabel("sale", { price: 9 }, null)).toBe("Name your price");
  });

  test("a have set takes an offer", () => {
    expect(setOfferLabel("have", {}, null)).toBe("Make offer for this set");
  });
});

test("moreSetsText counts one apart", () => {
  expect(moreSetsText(1)).toBe("1 more set");
  expect(moreSetsText(171)).toBe("171 more sets");
});

test("looseCopies leaves out rule and set objekts", () => {
  expect(looseCopies({ copyCount: 9, setCopies: 4, rules: [] })).toBe(5);
  expect(looseCopies({ copyCount: 9, rules: [{ count: 2 }] })).toBe(7);
});

describe("hasMoreMatches", () => {
  const page = { hasNextPage: true, ringedItems: 2, ringedSets: 1, matched: 3 };

  test("stops once ringed objekts and sets make the count", () => {
    expect(hasMoreMatches(page)).toBe(false);
    expect(hasMoreMatches({ ...page, matched: 4 })).toBe(true);
    expect(hasMoreMatches({ ...page, matched: 4, hasNextPage: false })).toBe(false);
  });
});
