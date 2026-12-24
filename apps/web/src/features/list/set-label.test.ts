import { describe, expect, test } from "bun:test";

import { setLabel } from "./set-label";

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

  test("a number wanted", () => {
    expect(setLabel(set({ asks: 4 }), null)).toBe("Set of 4 for 4");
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
