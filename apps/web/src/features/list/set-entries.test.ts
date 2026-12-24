import { describe, expect, test } from "bun:test";

import type { ListObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import {
  canGroup,
  looseOf,
  priceTargets,
  ratioCopies,
  setIdsOf,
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

  test("ratioCopies leaves out the members of a set with a number", () => {
    expect(ratioCopies([loose, member, broken])).toEqual([loose, member]);
  });

  test("wholeSetsOnly leaves out every objekt of a set missing one", () => {
    expect(wholeSetsOnly([loose, member, broken])).toEqual([loose, member]);
  });
});
