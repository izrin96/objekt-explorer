import { expect, test } from "bun:test";

import { marketListIds } from "./market-list-ids";

const wanted = { any: [1], "first#original": [2], both: [3], "both#reprint": [4] };

test("with no version chosen, every want of the collection counts", () => {
  expect(marketListIds(wanted, "any")).toEqual([1]);
  expect(marketListIds(wanted, "first")).toEqual([2]);
  expect(marketListIds(wanted, "both")).toEqual([3, 4]);
  expect(marketListIds(wanted, "other")).toEqual([]);
});

test("with a version chosen, a want for the other one does not count", () => {
  expect(marketListIds(wanted, "any", "reprint")).toEqual([1]);
  expect(marketListIds(wanted, "first", "original")).toEqual([2]);
  expect(marketListIds(wanted, "first", "reprint")).toEqual([]);
  expect(marketListIds(wanted, "both", "original")).toEqual([3]);
  expect(marketListIds(wanted, "both", "reprint")).toEqual([3, 4]);
});
