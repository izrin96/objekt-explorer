import { describe, expect, test } from "bun:test";

import type { ListObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import {
  canGroup,
  hasCutSet,
  hasSet,
  looseOf,
  partlyTicked,
  setIdsOf,
  setsBroken,
  setsOf,
  setsToFix,
  splitSets,
  wholeSetsOnly,
} from "./set-entries";

type Set = NonNullable<ListObjekt["set"]>;

const set = (id: number, extra: Partial<Set> = {}): Set => ({
  id,
  size: 2,
  price: null,
  asks: null,
  missing: 0,
  ...extra,
});

const entry = (entryId: number, collectionId: string, extra: Partial<ListObjekt> = {}) =>
  fromPartial<ListObjekt>({ entryId, collectionId, ...extra });

const loose = entry(1, "a");
const member = entry(2, "a", { set: set(7) });
const other = entry(3, "b", { set: set(7) });
const broken = entry(4, "c", { set: set(8, { asks: 3, missing: 1 }) });

describe("set entries", () => {
  test("looseOf keeps those in no set", () => {
    expect(looseOf([loose, member, broken])).toEqual([loose]);
  });

  test("setIdsOf names each set once", () => {
    expect(setIdsOf([loose, member, other, broken])).toEqual([7, 8]);
  });

  test("hasSet is false only once the list was read without it", () => {
    expect(hasSet([loose, member], 7)).toBe(true);
    expect(hasSet([loose, broken], 7)).toBe(false);
    expect(hasSet([], 7)).toBe(false);
    expect(hasSet(undefined, 7)).toBe(true);
  });

  test("canGroup needs two or more, all loose", () => {
    expect(canGroup([loose])).toBe(false);
    expect(canGroup([loose, entry(5, "d")])).toBe(true);
    expect(canGroup([loose, entry(5, "d"), member])).toBe(false);
  });

  test("wholeSetsOnly leaves out every objekt of a set missing one", () => {
    expect(wholeSetsOnly([loose, member, broken])).toEqual([loose, member]);
  });
});

describe("setsOf", () => {
  const entries = [loose, member, other, broken];

  test("takes the whole set of one objekt", () => {
    expect(setsOf(entries, [member])).toEqual([{ id: 7, members: [member, other] }]);
  });

  test("takes every set the objekts touch, and none for loose ones", () => {
    expect(setsOf(entries, [other, loose, broken])).toEqual([
      { id: 8, members: [broken] },
      { id: 7, members: [member, other] },
    ]);
    expect(setsOf(entries, [loose])).toEqual([]);
  });
});

describe("setsToFix", () => {
  const of = (id: number, size: number, missing: number) => set(id, { size, missing });

  test("lists each set missing an objekt once, with what is left", () => {
    const b = [entry(1, "a", { set: of(9, 4, 1) }), entry(2, "b", { set: of(9, 4, 1) })];
    const a = [entry(3, "c", { set: of(5, 2, 1) })];

    expect(setsToFix([...b, ...a, entry(4, "d")])).toEqual([
      { set: of(5, 2, 1), left: 1, objekts: a },
      { set: of(9, 4, 1), left: 3, objekts: b },
    ]);
  });

  test("leaves out a whole set and one with nothing left", () => {
    expect(
      setsToFix([entry(1, "a", { set: of(1, 2, 0) }), entry(2, "b", { set: of(2, 2, 2) })]),
    ).toEqual([]);
  });
});

describe("setsBroken", () => {
  const four = [1, 2, 3, 4].map((id) => entry(id, `c${id}`, { set: set(1, { size: 4 }) }));
  const two = [5, 6].map((id) => entry(id, `c${id}`, { set: set(2) }));
  const list = [...four, ...two, entry(7, "c7")];
  const ids = (...entryIds: number[]) => entryIds.map((entryId) => ({ entryId }));

  test("counts a set losing part of its objekts", () => {
    expect(setsBroken(ids(3, 7), list)).toBe(1);
  });

  test("a set removed whole is not counted", () => {
    expect(setsBroken(ids(1, 2, 3, 4), list)).toBe(0);
  });

  test("counts each of two sets", () => {
    expect(setsBroken(ids(1, 5), list)).toBe(2);
    expect(setsBroken(ids(1, 2, 3, 4, 5), list)).toBe(1);
  });

  test("a set already missing one counts by what is still on the list", () => {
    const short = [1, 2, 3].map((id) =>
      entry(id, `c${id}`, { set: set(1, { size: 4, missing: 1 }) }),
    );
    expect(setsBroken(ids(1), short)).toBe(1);
    expect(setsBroken(ids(1, 2, 3), short)).toBe(0);
  });

  test("nothing in a set", () => {
    expect(setsBroken(ids(7), list)).toBe(0);
  });
});

describe("splitSets", () => {
  const four = set(7, { size: 4 });
  const [a, b, c, d] = [
    entry(1, "a", { set: four }),
    entry(2, "b", { set: four }),
    entry(3, "c", { set: four }),
    entry(4, "d", { set: four }),
  ];
  const looseB = entry(5, "b");
  const looseE = entry(6, "e");
  const newer = [entry(7, "f", { set: set(9) }), entry(8, "g", { set: set(9) })];
  const list = [a, looseB, b, ...newer, c, looseE, d];
  const whole = { id: 7, members: [a, b, c, d] };
  const of = (...ids: string[]) =>
    splitSets(list, ({ collectionId }) => ids.includes(collectionId));

  test("one of four passes: the set is whole", () => {
    expect(of("c")).toEqual({ sets: [whole], loose: [] });
  });

  test("none passes", () => {
    expect(of("z")).toEqual({ sets: [], loose: [] });
  });

  test("all pass: the newest set first, the loose ones in their own order", () => {
    expect(splitSets(list, () => true)).toEqual({
      sets: [{ id: 9, members: newer }, whole],
      loose: [looseB, looseE],
    });
  });

  test("a loose copy of a set's collection stays loose", () => {
    expect(of("b")).toEqual({ sets: [whole], loose: [looseB] });
  });

  test("a set missing one shows to its owner, with the gone one, and not to a visitor", () => {
    const short = set(3, { size: 3, missing: 1 });
    const gone = entry(1, "a", { set: { ...short, gone: true } });
    const left = [entry(2, "b", { set: short }), entry(3, "c", { set: short })];
    const entries = [gone, ...left, looseE];

    expect(splitSets(entries, () => true).sets).toEqual([{ id: 3, members: [gone, ...left] }]);
    expect(splitSets(wholeSetsOnly(entries), () => true)).toEqual({ sets: [], loose: [looseE] });
  });

  test("near ones: the set of a near objekt is whole, and a loose near one beside it", () => {
    const near = new Set(["f", "e"]);
    expect(splitSets(list, ({ collectionId }) => near.has(collectionId))).toEqual({
      sets: [{ id: 9, members: newer }],
      loose: [looseE],
    });
  });
});

describe("partlyTicked", () => {
  const list = [loose, member, other, broken];
  const of = (...ids: number[]) => partlyTicked(list, ({ entryId }) => ids.includes(entryId));

  test("names what is ticked of a set that is not ticked whole", () => {
    expect(of(1, 2)).toEqual([member]);
  });

  test("a whole set, one with all it has left, and loose ones stay ticked", () => {
    expect(of(1, 2, 3, 4)).toEqual([]);
    expect(of()).toEqual([]);
  });

  test("grouped again another way, each new set is looked at alone", () => {
    const again = [1, 2, 3, 4, 5].map((id) => entry(id, `c${id}`, { set: set(id < 4 ? 20 : 21) }));
    const ticked = new Set([1, 2, 3, 4]);
    expect(partlyTicked(again, ({ entryId }) => ticked.has(entryId))).toEqual([again[3]!]);
  });
});

describe("hasCutSet", () => {
  const of = (count: number, extra: Partial<Set>) =>
    Array.from({ length: count }, (_, i) => entry(i + 1, `c${i}`, { set: set(1, extra) }));

  test("a set with fewer entries than it has left was cut", () => {
    expect(hasCutSet([loose, ...of(3, { size: 4 })])).toBe(true);
    expect(hasCutSet([loose, ...of(4, { size: 4 })])).toBe(false);
  });

  test("one missing is not a cut, and a gone one does not make up for it", () => {
    expect(hasCutSet(of(3, { size: 4, missing: 1 }))).toBe(false);
    const gone = entry(9, "z", { set: set(1, { size: 4, missing: 1, gone: true }) });
    expect(hasCutSet([gone, ...of(2, { size: 4, missing: 1 })])).toBe(true);
    expect(hasCutSet([gone, ...of(3, { size: 4, missing: 1 })])).toBe(false);
  });

  test("to a visitor, who never sees it, a set missing one is no cut", () => {
    const cut = [loose, ...of(2, { size: 4, missing: 1 })];
    expect(hasCutSet(cut)).toBe(true);
    expect(hasCutSet(wholeSetsOnly(cut))).toBe(false);
    expect(hasCutSet(wholeSetsOnly([...cut, ...of(3, { id: 2, size: 4 })]))).toBe(true);
  });

  test("no set, no cut", () => {
    expect(hasCutSet([loose])).toBe(false);
  });
});
