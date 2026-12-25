import { describe, expect, test } from "bun:test";

import { keepTerms, validAsks } from "./set-terms";

const of = (terms: { price?: number; asks?: number }) => ({
  size: 4,
  price: null,
  asks: null,
  ...terms,
});

describe("keepTerms", () => {
  test("the price stays", () => {
    expect(keepTerms(of({ price: 9 }), 3)).toEqual({ price: 9, asks: null });
  });

  test("a number stays, below or above the old size", () => {
    expect(keepTerms(of({ asks: 6 }), 3)).toEqual({ price: null, asks: 6 });
    expect(keepTerms(of({ asks: 2 }), 3)).toEqual({ price: null, asks: 2 });
  });

  test("an even swap stays even", () => {
    expect(keepTerms(of({ asks: 4 }), 3)).toEqual({ price: null, asks: 3 });
  });

  test("neither", () => {
    expect(keepTerms(of({}), 3)).toEqual({ price: null, asks: null });
  });
});

test("validAsks takes a whole number from 1 to 200, or none", () => {
  expect([null, 1, 200].map(validAsks)).toEqual([true, true, true]);
  expect([0, 1.5, 201].map(validAsks)).toEqual([false, false, false]);
});
