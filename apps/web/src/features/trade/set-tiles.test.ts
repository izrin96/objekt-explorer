import { describe, expect, test } from "bun:test";

import { previewSide } from "@repo/api/lib/trade-feed";
import { setNameParts } from "@repo/api/schemas/set-name";
import { PREVIEW_LIMIT } from "@repo/api/schemas/trade";
import type { ListObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { isReprint } from "@/features/objekt/reprint";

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
  test("marks one tile for each reprint of a collection the set holds twice", () => {
    const slugs = [slugOf(1), slugOf(1), slugOf(2)];
    const [view] = feedSetViews([feed({ size: 3, slugs, reprints: [slugOf(1)] })], context);

    expect(view!.objekts.map(({ objekt }) => objekt !== undefined && isReprint(objekt))).toEqual([
      true,
      false,
      false,
    ]);
  });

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

const sale = { kind: "sale", currency: "USD" } as const;
const swap = { kind: "swap", listRatio: null } as const;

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
    const own = { id: 1, size: 3, price: null, asks: null };
    const texts = (
      terms: { price?: number; asks?: number },
      ratios: { ratio?: number; listRatio?: number } = {},
    ) => {
      const onSale = terms.price !== undefined;
      const { ratio = null, listRatio = null } = ratios;
      const [preview] = entrySetViews(
        numbers.map((id) => ({ ...entry(id, { ...own, ...terms }), ratio })),
        onSale ? sale : { kind: "swap", listRatio },
      ).sets;
      const side = previewSide(
        numbers.map((id) => ({
          id,
          slug: slugOf(id),
          objektId: null,
          ratio: ratio ?? listRatio ?? undefined,
          set: { ...own, ...terms },
        })),
        null,
        PREVIEW_LIMIT,
        null,
        !onSale,
      );
      const [post] = feedSetViews(side.sets!, {
        collections: Object.fromEntries(numbers.map((id) => [slugOf(id), objekt(id)])),
        currency: onSale ? "USD" : null,
        near: undefined,
      });
      return [preview!, post!].map(({ name, label }) => [name, label]);
    };
    const both = (label: string) => Array(2).fill(["Lynn A2 101Z–103Z", label]);

    expect(texts({ price: 9 })).toEqual(both("Set of 3 · $9.00"));
    expect(texts({ asks: 5 })).toEqual(both("Set of 3 · wants 5"));
    expect(texts({})).toEqual(both("Set of 3"));
    expect(texts({}, { ratio: 2 })).toEqual(both("Set of 3 · wants 6"));
    expect(texts({}, { listRatio: 3 })).toEqual(both("Set of 3 · wants 9"));
    expect(texts({}, { ratio: 2, listRatio: 3 })).toEqual(both("Set of 3 · wants 6"));
    expect(texts({ asks: 4 }, { listRatio: 3 })).toEqual(both("Set of 3 · wants 4"));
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
