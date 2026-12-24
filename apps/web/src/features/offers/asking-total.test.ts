import { describe, expect, test } from "bun:test";

import { TOPUP_MAX } from "@repo/api/schemas/offer";

import { formatCurrency } from "@/features/settings/currency-format";

import {
  askingTotal,
  askOf,
  canOfferTotal,
  groupAsk,
  type ListPrices,
  shownAsk,
  topupFromTotal,
  totalTopupCode,
} from "./asking-total";
import type { TopupState, TopupValue } from "./builder/draft";
import type { OfferPick } from "./pick";

const spares: ListPrices = {
  currency: "KRW",
  objekts: { "537": 6000, "1203": "qyop", "40": null, "221": 3000 },
  any: {
    "lynn-301a": { price: { min: 4000, max: 4000 } },
    "chaeyeon-105z": { price: { min: 5000, max: 8000 } },
  },
};

const serial = (objektId: string, collectionSlug = "seoyeon-204z"): OfferPick => ({
  key: objektId,
  collectionSlug,
  objektId,
  serial: Number(objektId),
  listSlug: "spares",
  flags: null,
});
const anyOf = (collectionSlug: string, count?: number): OfferPick => ({
  key: `any:${collectionSlug}`,
  collectionSlug,
  objektId: null,
  serial: null,
  listSlug: "spares",
  flags: null,
  ...(count !== undefined && { count }),
});
const always = () => true;

describe("askingTotal", () => {
  test("QYOP and No price picks are left out, both counts in copies", () => {
    expect(askingTotal([serial("537"), serial("1203"), serial("40")], spares, always)).toEqual({
      amount: 6000,
      counted: 1,
      count: 3,
      currency: "KRW",
    });
  });

  test("an any pick over copies at different prices is left out, counting its copies", () => {
    expect(
      askingTotal([serial("537"), anyOf("chaeyeon-105z", 2), serial("40")], spares, always),
    ).toEqual({ amount: 6000, counted: 1, count: 4, currency: "KRW" });
  });

  test("nothing with one price gives no total", () => {
    expect(askingTotal([anyOf("chaeyeon-105z"), serial("1203")], spares, always)).toBeNull();
  });

  test("a pick that can't be sent is left out of both counts", () => {
    const total = askingTotal(
      [serial("537"), serial("221"), serial("40")],
      spares,
      (pick) => pick.objektId !== "221",
    );
    expect(total).toEqual({ amount: 6000, counted: 1, count: 2, currency: "KRW" });
  });

  test("a pick the list does not list counts in neither", () => {
    expect(askingTotal([serial("537"), serial("999")], spares, always)).toEqual({
      amount: 6000,
      counted: 1,
      count: 1,
      currency: "KRW",
    });
  });

  test("a priced pick by serial and an any pick of 3 counting 3 times", () => {
    expect(askingTotal([serial("537"), anyOf("lynn-301a", 3)], spares, always)).toEqual({
      amount: 18000,
      counted: 4,
      count: 4,
      currency: "KRW",
    });
  });

  test("a price stored as real adds in whole cents", () => {
    const rm: ListPrices = {
      currency: "MYR",
      objekts: {},
      any: { "lynn-301a": { price: { min: Math.fround(4.99), max: Math.fround(4.99) } } },
    };
    expect(askingTotal([anyOf("lynn-301a", 3)], rm, always)?.amount).toBe(14.97);
  });

  test("no prices for the list under Offer on, no total", () => {
    expect(askingTotal([serial("537")], undefined, always)).toBeNull();
  });
});

describe("a currency with no decimals", () => {
  const krw: ListPrices = {
    currency: "KRW",
    objekts: {},
    any: { "lynn-301a": { price: { min: 4999.5, max: 4999.5 } } },
  };

  test("the line shows and the button fills the same amount", () => {
    const total = askingTotal([anyOf("lynn-301a", 3)], krw, always)!;
    expect(total.amount).toBe(15000);
    expect(formatCurrency(4999.5, "KRW")).toBe(formatCurrency(5000, "KRW"));
    expect(Number.isInteger(total.amount)).toBe(true);
    const filled = topupFromTotal(
      {
        on: false,
        amount: null,
        chosenCurrency: null,
        payer: "from",
        touched: false,
        near: null,
        edited: false,
        asked: false,
      },
      total,
      "KRW",
    );
    expect(filled.amount).toBe(total.amount);
  });

  test("an alias reads its code's decimals", () => {
    expect(askingTotal([anyOf("lynn-301a")], { ...krw, currency: "WON" }, always)?.amount).toBe(
      5000,
    );
  });
});

describe("shownAsk", () => {
  test("a pick that can't be sent shows no price, as the total leaves it out", () => {
    const blocked = (pick: OfferPick) => pick.objektId !== "221";
    expect(shownAsk(spares, serial("221"), blocked)).toBeNull();
    expect(shownAsk(spares, serial("537"), blocked)).toEqual({ price: { min: 6000, max: 6000 } });
    expect(askingTotal([serial("221"), serial("537")], spares, blocked)).toMatchObject({
      counted: 1,
      count: 1,
    });
  });
});

describe("askOf", () => {
  test("a copy by serial reads its own ask", () => {
    expect(askOf(spares, serial("537"))).toEqual({ price: { min: 6000, max: 6000 } });
    expect(askOf(spares, serial("1203"))).toEqual({ qyop: true });
    expect(askOf(spares, serial("40"))).toEqual({ unpriced: true });
  });

  test("an any pick reads its collection's fold", () => {
    expect(askOf(spares, anyOf("chaeyeon-105z"))).toEqual({ price: { min: 5000, max: 8000 } });
  });

  test("a pick the list does not list reads null", () => {
    expect(askOf(spares, serial("999"))).toBeNull();
    expect(askOf(spares, anyOf("kaede-105z"))).toBeNull();
    expect(askOf(undefined, serial("537"))).toBeNull();
  });
});

describe("groupAsk", () => {
  test("one price when every item agrees", () => {
    expect(
      groupAsk([{ price: { min: 6000, max: 6000 } }, { price: { min: 6000, max: 6000 } }]),
    ).toEqual({ price: { min: 6000, max: 6000 } });
  });

  test("a range and flags across items, an unlisted item aside", () => {
    expect(
      groupAsk([
        { price: { min: 6000, max: 6000 } },
        null,
        { price: { min: 5000, max: 9000 }, qyop: true },
        { unpriced: true },
      ]),
    ).toEqual({ price: { min: 5000, max: 9000 }, qyop: true, unpriced: true });
  });

  test("nothing listed reads null", () => {
    expect(groupAsk([null, null])).toBeNull();
  });
});

describe("totalTopupCode", () => {
  test("an alias maps to its code when the top-up offers it", () => {
    expect(totalTopupCode("won", ["KRW", "USD"])).toBe("KRW");
  });

  test("a code with no rate gives null", () => {
    expect(totalTopupCode("CHN", ["KRW", "USD"])).toBeNull();
  });
});

const total = { amount: 14000, counted: 3, count: 3, currency: "KRW" };
const codes = ["KRW", "USD"];
const held = (over: Partial<TopupValue> = {}): TopupValue => ({
  on: true,
  amount: 14000,
  currency: "KRW",
  payer: "from",
  ...over,
});

describe("canOfferTotal", () => {
  test("false while the top-up already holds the total in that code, paid by the sender", () => {
    expect(canOfferTotal(total, held(), codes)).toBe(false);
  });

  test("true after the amount, currency or payer changes, or with the top-up closed", () => {
    expect(canOfferTotal(total, held({ amount: 12000 }), codes)).toBe(true);
    expect(canOfferTotal(total, held({ currency: "USD" }), codes)).toBe(true);
    expect(canOfferTotal(total, held({ payer: "to" }), codes)).toBe(true);
    expect(canOfferTotal(total, held({ on: false }), codes)).toBe(true);
  });

  test("false above TOPUP_MAX or for a code the top-up does not offer", () => {
    expect(canOfferTotal({ ...total, amount: TOPUP_MAX + 1 }, held({ on: false }), codes)).toBe(
      false,
    );
    expect(canOfferTotal({ ...total, currency: "CHN" }, held({ on: false }), codes)).toBe(false);
  });
});

describe("topupFromTotal", () => {
  test("opens a closed top-up with the total, paid by the sender, and drops near", () => {
    const closed: TopupState = {
      on: false,
      amount: null,
      chosenCurrency: null,
      payer: "to",
      touched: false,
      near: { verb: "sell", picks: [] },
      edited: false,
      asked: false,
    };
    expect(topupFromTotal(closed, total, "KRW")).toEqual({
      on: true,
      amount: 14000,
      chosenCurrency: "KRW",
      payer: "from",
      touched: true,
      near: null,
      edited: false,
      asked: false,
    });
  });
});
