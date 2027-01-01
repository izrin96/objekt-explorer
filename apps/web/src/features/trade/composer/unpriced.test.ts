import { describe, expect, test } from "bun:test";

import type { ListObjekt } from "@repo/lib/types/objekt";
import { fromPartial } from "@total-typescript/shoehorn";

import { unpricedIds } from "./unpriced";

const set = fromPartial<NonNullable<ListObjekt["set"]>>({ id: 1 });
const entries = [
  { entryId: 1, price: null, isQyop: false },
  { entryId: 2, price: 5, isQyop: false },
  { entryId: 3, price: null, isQyop: true },
  { entryId: 4, price: null, isQyop: false, set },
  { entryId: 5, price: null, isQyop: false },
];

describe("unpricedIds", () => {
  test("leaves out priced, QYOP and a set's objekts", () => {
    expect(unpricedIds(entries, "MYR")).toEqual([1, 5]);
  });

  test("a list with no currency has none", () => {
    expect(unpricedIds(entries, null)).toEqual([]);
  });
});
