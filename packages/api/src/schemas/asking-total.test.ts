import { describe, expect, test } from "bun:test";

import { askPart, centsShown, singlePrice, sumAsks } from "./asking-total";

const one = (amount: number) => ({ price: { min: amount, max: amount } });

describe("askPart", () => {
  test("a price stored as real adds in whole cents, for every copy", () => {
    const part = askPart(one(Math.fround(4.99)), 3, "USD");
    expect(part).toEqual({ copies: 3, totalCents: 1497 });
    expect(sumAsks([part], "USD").amount).toBe(14.97);
  });

  test("a currency with no decimals rounds to its whole unit", () => {
    expect(centsShown(4999.5, "KRW")).toBe(500_000);
    expect(sumAsks([askPart(one(4999.5), 1, "KRW")], "KRW").amount).toBe(5000);
  });

  test("a price of 0 is one price", () => {
    expect(singlePrice(one(0))).toBe(0);
    expect(askPart(one(0), 2, "KRW")).toEqual({ copies: 2, totalCents: 0 });
  });

  test("QYOP, no price or several prices give no total, and keep the copies", () => {
    for (const ask of [
      { qyop: true as const },
      { unpriced: true as const },
      { price: { min: 5000, max: 8000 } },
      { ...one(5000), qyop: true as const },
      { ...one(5000), unpriced: true as const },
      {},
    ]) {
      expect(singlePrice(ask)).toBeNull();
      expect(askPart(ask, 2, "KRW")).toEqual({ copies: 2, totalCents: null });
    }
  });
});

describe("sumAsks", () => {
  test("a part with no total raises count only", () => {
    expect(
      sumAsks(
        [
          { copies: 1, totalCents: 600_000 },
          { copies: 2, totalCents: null },
        ],
        "KRW",
      ),
    ).toEqual({ amount: 6000, counted: 1, count: 3, currency: "KRW" });
  });

  test("nothing priced still gives a result", () => {
    expect(sumAsks([{ copies: 2, totalCents: null }], "KRW")).toEqual({
      amount: 0,
      counted: 0,
      count: 2,
      currency: "KRW",
    });
    expect(sumAsks([], "KRW")).toEqual({ amount: 0, counted: 0, count: 0, currency: "KRW" });
  });

  test("a part of 4 copies with its own total adds it once", () => {
    expect(sumAsks([{ copies: 4, totalCents: centsShown(10_000, "KRW") }], "KRW")).toEqual({
      amount: 10_000,
      counted: 4,
      count: 4,
      currency: "KRW",
    });
  });
});
