import { describe, expect, test } from "bun:test";

import type { ListObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { tickActions } from "./tick-actions";

const loose = fromPartial<ListObjekt>({});
const member = (id: number) => fromPartial<ListObjekt>({ set: { id } });

describe("tickActions", () => {
  test("loose ticks take a price or ratio, and two or more can be grouped", () => {
    expect(tickActions([], true)).toEqual({
      priceOrRatio: true,
      group: false,
      edit: false,
      ungroup: false,
    });
    expect(tickActions([loose, loose], true)).toEqual({
      priceOrRatio: true,
      group: true,
      edit: false,
      ungroup: false,
    });
  });

  test("ticks inside one set take no price or ratio", () => {
    expect(tickActions([member(1), member(1)], true)).toEqual({
      priceOrRatio: false,
      group: false,
      edit: true,
      ungroup: true,
    });
  });

  test("two sets, or a set and a loose objekt, can only be ungrouped", () => {
    for (const ticked of [
      [member(1), member(2)],
      [member(1), loose],
    ]) {
      expect(tickActions(ticked, true)).toMatchObject({ group: false, edit: false, ungroup: true });
    }
    expect(tickActions([member(1), loose], true).priceOrRatio).toBe(true);
  });

  test("a list that takes no sets", () => {
    expect(tickActions([loose, loose], false)).toMatchObject({ group: false, ungroup: false });
  });
});
