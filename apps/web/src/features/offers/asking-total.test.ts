import { describe, expect, test } from "bun:test";

import type { ListPrices } from "@repo/api/schemas/asking-total";

import { formatCurrency } from "@/features/settings/currency-format";

import { askingTotal, groupAsk, shownAsk, totalTopupCode } from "./asking-total";
import type { OfferPick } from "./pick";
import { partnerSet } from "./set-fixture";
import { picksOfSet } from "./set-picks";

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

  test("the line adds the prices as shown", () => {
    const total = askingTotal([anyOf("lynn-301a", 3)], krw, always)!;
    expect(total.amount).toBe(15000);
    expect(formatCurrency(4999.5, "KRW")).toBe(formatCurrency(5000, "KRW"));
    expect(Number.isInteger(total.amount)).toBe(true);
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

describe("a set in the asking total", () => {
  const usd: ListPrices = { currency: "USD", objekts: { "9": 6, "1": 50 }, any: {} };
  const members = ["a:1", "b:2", "c:3", "d:4"];
  const priced = partnerSet(7, members, { price: 9 });
  const unpriced = partnerSet(7, members);
  const totalFor = (set: typeof priced, sendable: (pick: OfferPick) => boolean = always) =>
    askingTotal([...picksOfSet(set), serial("9")], usd, sendable, { 7: set });

  test("a set at 9.00 and a loose 6.00", () => {
    expect(totalFor(priced)).toEqual({ amount: 15, counted: 5, count: 5, currency: "USD" });
  });

  test("a set with no price counts its copies, and its objekts' own prices are not read", () => {
    expect(totalFor(unpriced)).toEqual({ amount: 6, counted: 1, count: 5, currency: "USD" });
  });

  test("one blocked member leaves the set out", () => {
    expect(totalFor(priced, (pick) => pick.key !== "3")).toEqual({
      amount: 6,
      counted: 1,
      count: 1,
      currency: "USD",
    });
  });
});
