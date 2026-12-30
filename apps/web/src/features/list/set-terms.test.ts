import { describe, expect, test } from "bun:test";

import { asksHint, dealText, keepTerms, validAsks } from "./set-terms";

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

describe("what a set's number means", () => {
  const even = { size: 2, blank: null };
  const rated = { size: 4, blank: 5 };

  test("the badge reads what the owner gives, then gets", () => {
    expect(dealText(even, 3)).toBe("2:3");
    expect(dealText(even, null)).toBe("2:2");
    expect(dealText(rated, null)).toBe("4:5");
  });

  test("an empty number says what it stands for", () => {
    expect(asksHint([even], null)).toBe("Empty is an even swap, 2 for 2.");
    expect(asksHint([rated], null)).toBe("Empty is 5: its objekts' own ratios added up.");
  });

  test("a number says that fewer can be offered", () => {
    expect(asksHint([rated], 6)).toBe("People can still offer fewer.");
  });

  test("a set that is still loading is not called even", () => {
    expect(asksHint([], null)).toBe("People can still offer fewer.");
  });

  test("several sets are called even only when each one is", () => {
    expect(asksHint([even, even], null)).toBe("Empty is an even swap for each set.");
    expect(asksHint([even, rated], null)).toBe(
      "Empty is the objekts' own ratios added up, per set.",
    );
  });
});
