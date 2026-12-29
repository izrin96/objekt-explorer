import { describe, expect, test } from "bun:test";

import type { CandidateItem } from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { NO_PICKER_FILTERS } from "@/features/filters/picker-filters";

import { itemLabel } from "./format";
import { member, partnerSet } from "./set-fixture";
import { picksOfSet } from "./set-picks";
import {
  partnerSetLabel,
  partnerSetName,
  pickedSetView,
  setObjekts,
  itemsInNameOrder,
  visibleSets,
} from "./set-view";

const collection = (slug: string, name: string, collectionNo: string) =>
  fromPartial<ValidObjekt>({
    id: slug,
    slug,
    artist: "triples",
    member: name,
    members: [name],
    season: "Atom01",
    class: "First",
    collectionNo,
    onOffline: "online",
  });
const collections = {
  lynn: collection("lynn", "Lynn", "101Z"),
  mayu: collection("mayu", "Mayu", "201Z"),
};

const marked = (items: readonly CandidateItem[], wanted: readonly string[]) =>
  items.map((item) =>
    wanted.includes(item.collectionSlug) ? { ...item, wanted: true as const } : item,
  );

describe("visibleSets", () => {
  const both = partnerSet(1, ["lynn:1", "mayu:2"]);
  const mayus = partnerSet(2, ["mayu:3", "mayu:4"]);
  const none = { ...NO_PICKER_FILTERS, matchOnly: false };
  const idsFor = (filters: Partial<typeof none>, wanted: string[] = []) =>
    visibleSets(
      [both, mayus].map((set) => ({ ...set, items: marked(set.items, wanted) })),
      { ...none, ...filters },
      collections,
    ).map((set) => set.id);

  test("every set with no filter", () => {
    expect(idsFor({})).toEqual([1, 2]);
  });

  test("one objekt that passes the search or a filter shows its set", () => {
    expect(idsFor({ search: "lynn" })).toEqual([1]);
    expect(idsFor({ member: ["Mayu"] })).toEqual([1, 2]);
    expect(idsFor({ collection: ["101Z"] })).toEqual([1]);
  });

  test("the same objekt has to pass both", () => {
    expect(idsFor({ search: "lynn", member: ["Mayu"] })).toEqual([]);
  });

  test("Only what I want keeps sets with a wanted objekt", () => {
    expect(idsFor({ matchOnly: true }, ["lynn"])).toEqual([1]);
    expect(idsFor({ matchOnly: true })).toEqual([]);
  });
});

describe("setObjekts", () => {
  test("two copies of a hidden collection get their own ids and no serial", () => {
    const objekts = setObjekts([member("lynn"), member("lynn")], collections);
    expect(objekts.map((objekt) => objekt.id)).toEqual(["lynn:0", "lynn:1"]);
    expect(objekts.some((objekt) => "serial" in objekt)).toBe(false);
  });

  test("a shown copy brings its serial, and an unknown collection is left out", () => {
    const objekts = setObjekts([member("mayu", "9", { serial: 12 }), member("gone")], collections);
    expect(objekts).toEqual([expect.objectContaining({ id: "9", serial: 12, member: "Mayu" })]);
  });
});

describe("partnerSetLabel", () => {
  const set = partnerSet(1, ["lynn:1", "mayu:2"], { price: 9 });

  test("the price reads in its list's currency, and waits for it", () => {
    expect(partnerSetLabel(set, { currency: "USD", objekts: {}, any: {} })).toBe(
      "Set of 2 · $9.00",
    );
    expect(partnerSetLabel(set, undefined)).toBe("Set of 2");
  });

  test("a set with no number wants what its objekts' ratios add up to", () => {
    const blank = partnerSet(1, ["lynn:1", "mayu:2"], { ownRatioSum: 5 });
    expect(partnerSetLabel(blank, undefined)).toBe("Set of 2 · wants 5");
    expect(partnerSetLabel({ ...blank, asks: 2 }, undefined)).toBe("Set of 2");
  });
});

test("partnerSetName starts with the first objekt by name", () => {
  expect(partnerSetName(partnerSet(1, ["mayu:2", "lynn:1"]), collections)).toBe("Lynn A101Z +1");
});

describe("itemsInNameOrder", () => {
  const items = [member("mayu", "3"), member("lynn", "1"), member("nien", "2")];
  const slugs = (wanted: string[] = []) =>
    itemsInNameOrder(marked(items, wanted), true).map((item) => item.collectionSlug);

  test("name order, with the wanted ones first", () => {
    expect(slugs()).toEqual(["lynn", "mayu", "nien"]);
    expect(slugs(["nien"])).toEqual(["nien", "lynn", "mayu"]);
    expect(slugs(["nien", "mayu"])).toEqual(["mayu", "nien", "lynn"]);
    expect(slugs([])).toEqual(["lynn", "mayu", "nien"]);
  });
});

describe("pickedSetView", () => {
  const number = (no: number) => `atom01-lynn-${no}z`;
  const lynns = Object.fromEntries(
    [101, 102, 103, 104].map((no) => [number(no), collection(number(no), "Lynn", `${no}Z`)]),
  );
  const four = partnerSet(
    7,
    [101, 102, 103, 104].map((no) => `${number(no)}:${no}`),
    { price: 9 },
  );
  const priced = (set: typeof four) =>
    partnerSetLabel(set, { currency: "USD", objekts: {}, any: {} });
  const text = (set: typeof four) => pickedSetView(set, picksOfSet(four), lynns, priced);

  test("a set as it was picked has its own name and label, a new price included", () => {
    expect(text(four)).toMatchObject({ name: "Lynn A101Z–104Z", label: "Set of 4 · $9.00" });
    expect(text({ ...four, price: 12 }).label).toBe("Set of 4 · $12.00");
  });

  test("kept with fewer objekts, it reads as what was picked, with no price", () => {
    const three = { ...four, size: 3, price: 7, items: four.items.slice(0, 3) };
    expect(text(three)).toMatchObject({ name: "Lynn A101Z–104Z", label: "Set of 4" });
  });

  test("where serials are hidden, two copies in one pick count as two", () => {
    const both = partnerSet(8, [number(101), number(102), number(101)]);
    const fewer = partnerSet(8, [number(101), number(102)]);
    expect(pickedSetView(fewer, picksOfSet(both), lynns, priced)).toMatchObject({
      name: "Lynn A101Z–102Z +1",
      label: "Set of 3",
    });
  });

  test("where serials are hidden, a set of both versions names each as it is", () => {
    const [original, reprint] = [member(number(101)), member(number(101), null, { reprint: true })];
    const set = partnerSet(9, [], { size: 2, items: [original, reprint] });
    const { items } = pickedSetView(set, picksOfSet(set), lynns, priced);
    expect(items.map((item) => itemLabel(item, lynns))).toEqual([
      "Lynn A101Z · any serial",
      "Lynn A101Z (Reprint) · any serial",
    ]);
  });

  test("a set that grew since names only what was picked", () => {
    const grown = { ...four, size: 5, items: [...four.items, member(number(104), "105")] };
    expect(pickedSetView(grown, picksOfSet(four), lynns, priced).items).toHaveLength(4);
  });
});
