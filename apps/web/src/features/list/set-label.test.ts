import { describe, expect, test } from "bun:test";

import { entrySetLabels, memberSetLabel, memberWants, setLabel } from "./set-label";

const set = (extra: Partial<Parameters<typeof setLabel>[0]> = {}) => ({
  size: 4,
  price: null,
  asks: null,
  missing: 0,
  ...extra,
});

describe("setLabel", () => {
  test("one price for the whole set", () => {
    expect(setLabel(set({ price: 9 }), "USD")).toBe("Set of 4 · $9.00");
  });

  test("a price of 0 shows", () => {
    expect(setLabel(set({ price: 0 }), "USD")).toBe("Set of 4 · $0.00");
  });

  test("a number wanted, below or above the size", () => {
    expect(setLabel(set({ asks: 3 }), null)).toBe("Set of 4 · wants 3");
    expect(setLabel(set({ asks: 6 }), null)).toBe("Set of 4 · wants 6");
  });

  test("an even swap says only the size", () => {
    expect(setLabel(set({ asks: 4 }), null)).toBe("Set of 4");
  });

  test("neither", () => {
    expect(setLabel(set(), "USD")).toBe("Set of 4");
  });

  test("missing replaces the price or number", () => {
    expect(setLabel(set({ price: 9, missing: 1 }), "USD")).toBe("Set of 4 · 1 missing");
    expect(setLabel(set({ asks: 4, missing: 2 }), null)).toBe("Set of 4 · 2 missing");
  });

  test("a currency with no decimals", () => {
    expect(setLabel(set({ price: 12000 }), "KRW")).toBe("Set of 4 · ₩12,000");
  });
});

describe("entrySetLabels", () => {
  const member = (id: number, asks: number | null, ratio: number | null = null) => ({
    set: { id, size: 2, price: null, asks, missing: 0 },
    ratio,
  });
  const labels = (entries: ReturnType<typeof member>[], listRatio: number | null = null) =>
    Object.fromEntries(entrySetLabels(entries, { currency: null, swaps: { listRatio } }));

  test("a set with no number wants the sum of its objekts' ratios", () => {
    expect(labels([member(1, null, 3), member(1, null)])).toEqual({ 1: "Set of 2 · wants 4" });
  });

  test("the list's ratio counts for an objekt with none", () => {
    expect(labels([member(1, null, 3), member(1, null)], 2)).toEqual({ 1: "Set of 2 · wants 5" });
  });

  test("a sum equal to the size stays out", () => {
    expect(labels([member(1, null, 1), member(1, null)])).toEqual({ 1: "Set of 2" });
  });

  test("its own number beats the sum", () => {
    expect(labels([member(1, 2, 3), member(1, 2), member(2, 3), member(2, 3)])).toEqual({
      1: "Set of 2",
      2: "Set of 2 · wants 3",
    });
  });

  test("a sale list wants no number", () => {
    const sale = entrySetLabels([member(1, null, 3), member(1, null)], {
      currency: "USD",
      swaps: null,
    });
    expect(sale.get(1)).toBe("Set of 2");
  });
});

describe("a set not made yet", () => {
  const four = [{ ratio: 2 }, { ratio: null }, { ratio: null }, { ratio: null }];
  const swaps = { currency: null, swaps: { listRatio: null } };

  test("reads as it will once made", () => {
    expect(memberSetLabel(four, set({ price: 9 }), { currency: "USD", swaps: null })).toBe(
      "Set of 4 · $9.00",
    );
    expect(memberSetLabel(four, set({ asks: 6 }), swaps)).toBe("Set of 4 · wants 6");
    expect(memberSetLabel(four, set(), swaps)).toBe("Set of 4 · wants 5");
  });

  test("left blank it wants its objekts' ratios added up, when that is not its size", () => {
    expect(memberWants(four, set(), swaps.swaps)).toBe(5);
    expect(memberWants(four.slice(1), set({ size: 3 }), swaps.swaps)).toBeNull();
    expect(memberWants(four, set(), null)).toBeNull();
  });
});
