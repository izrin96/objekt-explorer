import { describe, expect, test } from "bun:test";

import type { ValidObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { NO_PICKER_FILTERS } from "@/features/filters/picker-filters";

import { member, partnerSet } from "./set-fixture";
import {
  partnerSetLabel,
  partnerSetName,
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

describe("visibleSets", () => {
  const both = partnerSet(1, ["lynn:1", "mayu:2"]);
  const mayus = partnerSet(2, ["mayu:3", "mayu:4"]);
  const none = { ...NO_PICKER_FILTERS, matchOnly: false };
  const idsFor = (filters: Partial<typeof none>, wanted: string[] = []) =>
    visibleSets(
      [both, mayus],
      { ...none, ...filters },
      { collections, wanted: new Set(wanted) },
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
  const slugs = (wanted?: string[]) =>
    itemsInNameOrder(items, wanted && new Set(wanted)).map((item) => item.collectionSlug);

  test("name order, with the wanted ones first", () => {
    expect(slugs()).toEqual(["lynn", "mayu", "nien"]);
    expect(slugs(["nien"])).toEqual(["nien", "lynn", "mayu"]);
    expect(slugs(["nien", "mayu"])).toEqual(["mayu", "nien", "lynn"]);
    expect(slugs([])).toEqual(["lynn", "mayu", "nien"]);
  });
});
