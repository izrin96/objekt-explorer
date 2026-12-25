import { describe, expect, test } from "bun:test";

import { setNameParts } from "@repo/api/schemas/set-name";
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

const slugOf = (number: number) => `atom02-lynn-${number}z`;
const lynn = (number: number) =>
  ({
    artist: "triples",
    season: "Atom02",
    member: "Lynn",
    collectionNo: `${number}Z`,
    slug: slugOf(number),
  }) as const;
const objekt = (number: number) => fromPartial<ValidObjekt>(lynn(number));

const feed = (extra: Partial<FeedSet> = {}): FeedSet => ({
  id: 1,
  size: 2,
  name: setNameParts([slugOf(1), slugOf(2)]),
  slugs: [slugOf(1), slugOf(2)],
  matched: 0,
  ...extra,
});

const context = { collections: { [slugOf(1)]: objekt(1) }, currency: "USD", near: undefined };

describe("feedSetViews", () => {
  test("labels the set and names each objekt, known or not", () => {
    const [view] = feedSetViews([feed({ price: 9 })], context);

    expect(view).toMatchObject({
      id: 1,
      name: "Lynn A2 1Z–2Z",
      label: "Set of 2 · $9.00",
      price: 9,
      rest: 0,
    });
    expect(view!.objekts).toEqual([
      { slug: slugOf(1), objekt: objekt(1) },
      { slug: slugOf(2), objekt: undefined },
    ]);
  });

  test("counts the objekts a post leaves unnamed", () => {
    expect(feedSetViews([feed({ size: 60, asks: 70 })], context)[0]).toMatchObject({
      label: "Set of 60 · wants 70",
      rest: 58,
    });
  });

  test("says how many of its first objekts match", () => {
    expect(feedSetViews([feed({ matched: 1, ringed: true })], context)[0]).toMatchObject({
      matched: 1,
      ringed: true,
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
    ...lynn(entryId),
    ...(set && { set: { size: 2, price: null, asks: null, missing: 0, ...set } }),
  });

const sale = { currency: "USD", swaps: null };
const swap = { currency: null, swaps: { listRatio: null } };

describe("entrySetViews", () => {
  test("whole sets only, newest set first, objekts in the order of the name", () => {
    const entries = [
      entry(1, { id: 5 }),
      entry(2, { id: 5 }),
      entry(3, { id: 8, price: 9 }),
      entry(4, { id: 8, price: 9 }),
      entry(5, { id: 9, missing: 1 }),
      entry(6),
    ];
    const { sets, more } = entrySetViews(entries, sale);

    expect(sets.map((set) => [set.id, set.label, set.objekts.map((o) => o.slug)])).toEqual([
      [8, "Set of 2 · $9.00", [slugOf(3), slugOf(4)]],
      [5, "Set of 2", [slugOf(1), slugOf(2)]],
    ]);
    expect(more).toBe(0);
  });

  test("the preview reads as the post will", () => {
    const numbers = [103, 101, 102];
    const slugs = numbers.map(slugOf);
    const preview = (terms: Partial<Set>, ratio: number | null = null) =>
      entrySetViews(
        numbers.map((id) => ({ ...entry(id, { id: 1, size: 3, ...terms }), ratio })),
        terms.price === undefined ? swap : sale,
      ).sets[0]!;
    const post = (terms: Partial<FeedSet>) =>
      feedSetViews([feed({ size: 3, slugs, name: setNameParts(slugs), ...terms })], {
        collections: Object.fromEntries(numbers.map((id) => [slugOf(id), objekt(id)])),
        currency: terms.price === undefined ? null : "USD",
        near: undefined,
      })[0]!;
    const text = ({ name, label }: ReturnType<typeof post>) => [name, label];

    expect(text(preview({ price: 9 }))).toEqual(text(post({ price: 9 })));
    expect(text(preview({ asks: 5 }))).toEqual(text(post({ asks: 5 })));
    expect(text(preview({}, 2))).toEqual(text(post({ asks: 6 })));
    expect(text(post({ asks: 6 }))).toEqual(["Lynn A2 101Z–103Z", "Set of 3 · wants 6"]);
  });

  test("shows four sets and counts the rest", () => {
    const entries = [1, 2, 3, 4, 5, 6].map((id) => entry(id, { id, size: 1 }));
    const { sets, more } = entrySetViews(entries, swap);

    expect(sets.map((set) => set.id)).toEqual([6, 5, 4, 3]);
    expect(more).toBe(2);
  });

  test("names 24 objekts of a set and counts the rest", () => {
    const entries = Array.from({ length: 30 }, (_, i) => entry(i + 1, { id: 1, size: 30 }));
    const [set] = entrySetViews(entries, swap).sets;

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
