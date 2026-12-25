import { describe, expect, test } from "bun:test";

import type { ListObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import {
  canGroup,
  looseOf,
  priceTargets,
  setIdsOf,
  setMembersOf,
  setsBroken,
  setsToFix,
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

  test("canGroup needs two or more, all loose", () => {
    expect(canGroup([loose])).toBe(false);
    expect(canGroup([loose, entry(5, "d")])).toBe(true);
    expect(canGroup([loose, entry(5, "d"), member])).toBe(false);
  });

  test("priceTargets takes a tile's loose copy where its lead is in a set", () => {
    expect(priceTargets([member], [member, loose])).toEqual([loose]);
    expect(priceTargets([loose, member], [loose, member])).toEqual([loose]);
  });

  test("priceTargets drops a tile with no loose copy", () => {
    expect(priceTargets([other, loose], [other, loose, member])).toEqual([loose]);
    expect(priceTargets([member], [member])).toEqual([]);
  });

  test("wholeSetsOnly leaves out every objekt of a set missing one", () => {
    expect(wholeSetsOnly([loose, member, broken])).toEqual([loose, member]);
  });
});

describe("setMembersOf", () => {
  const entries = [loose, member, other, broken];

  test("takes the whole set of one objekt", () => {
    expect(setMembersOf(entries, [member])).toEqual([member, other]);
  });

  test("takes every set the objekts touch, and none for loose ones", () => {
    expect(setMembersOf(entries, [other, loose, broken])).toEqual([member, other, broken]);
    expect(setMembersOf(entries, [loose])).toEqual([]);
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
