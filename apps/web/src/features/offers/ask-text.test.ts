import { describe, expect, test } from "bun:test";

import type { OfferView } from "@repo/api/schemas/offer";

import { builderAskText, cardAskText } from "./ask-text";

const OFF = { on: false, amount: null, payer: "from" } as const;
const WE_PAY = { on: true, amount: 10, payer: "from" } as const;
const THEY_PAY = { on: true, amount: 10, payer: "to" } as const;

describe("builderAskText", () => {
  const count = (given: number, topup: Parameters<typeof builderAskText>[1]["topup"] = OFF) =>
    builderAskText({ kind: "count", asked: 5, given }, { topup, picks: 3 });
  const wants = (asked: number, topup: Parameters<typeof builderAskText>[1]["topup"] = OFF) =>
    builderAskText({ kind: "wants", wouldGive: 4, asked }, { topup, picks: 2 });

  test("what they ask, under You get", () => {
    expect(count(2)).toEqual({ side: "get", text: "They ask 5 for these. You give 2." });
    expect(count(2, WE_PAY)?.text).toBe("They ask 5 for these. You give 2 and a top-up.");
    expect(count(0, WE_PAY)?.text).toBe("They ask 5 for these. You give only a top-up.");
    expect(count(3, THEY_PAY)?.text).toBe(
      "They ask 5 for these. You give 3, and they pay a top-up.",
    );
  });

  test("what they'd give, under You give", () => {
    expect(wants(1)).toEqual({ side: "give", text: "They'd give 4 for these. You ask for 1." });
    expect(wants(1, THEY_PAY)?.text).toBe("They'd give 4 for these. You ask for 1 and a top-up.");
    expect(wants(0, THEY_PAY)?.text).toBe("They'd give 4 for these. You ask for only a top-up.");
    expect(wants(5, WE_PAY)?.text).toBe(
      "They'd give 4 for these. You ask for 5, and you pay a top-up.",
    );
  });

  test("one pick reads this", () => {
    const one = { topup: OFF, picks: 1 };
    expect(builderAskText({ kind: "count", asked: 2, given: 0 }, one)?.text).toBe(
      "They ask 2 for this. You give 0.",
    );
    expect(builderAskText({ kind: "wants", wouldGive: 3, asked: 1 }, one)?.text).toBe(
      "They'd give 3 for this. You ask for 1.",
    );
  });

  test("an open top-up with a blank or zero amount changes nothing", () => {
    for (const amount of [null, 0]) {
      expect(count(2, { on: true, amount, payer: "from" })).toEqual(count(2));
    }
  });

  test("no line for money or for nothing", () => {
    const money = {
      kind: "money",
      amount: 1,
      currency: "USD",
      noSinglePrice: 0,
      count: 1,
    } as const;
    expect(builderAskText(money, { topup: OFF, picks: 1 })).toBeNull();
    expect(builderAskText(null, { topup: OFF, picks: 0 })).toBeNull();
  });
});

describe("cardAskText", () => {
  const items = (length: number) => Array.from({ length }) as OfferView["get"];
  const money = (amount: string | null, noSinglePrice = 0, currency = "USD") => ({
    kind: "money" as const,
    amount,
    currency,
    noSinglePrice,
  });
  const pays = (amount: string, currency = "USD", payer: "you" | "them" = "them") => ({
    amount,
    currency,
    payer,
  });
  const card = (ask: OfferView["ask"], gets: number, topup: OfferView["topup"] = null, asked = 1) =>
    cardAskText({ ask, get: items(gets), give: items(asked), topup });
  const five = { kind: "count" as const, asked: 5 };

  test("a number", () => {
    expect(card(five, 2)).toBe("You asked 5, they give 2");
    expect(card(five, 0)).toBe("You asked 5, they give 0");
    expect(card(five, 2, pays("1.00"))).toBe("You asked 5, they give 2 and a top-up");
    expect(card(five, 0, pays("1.00"))).toBe("You asked 5, they give only a top-up");
    expect(card(five, 2, pays("1.00", "USD", "you"))).toBe(
      "You asked 5, they give 2 and want a top-up",
    );
  });

  test("a price that brings neither objekts nor a top-up, and no ask", () => {
    expect(card(money("12.00"), 0)).toBeNull();
    expect(card(money(null, 2), 0, null, 2)).toBeNull();
    expect(card(undefined, 2, pays("1.00"))).toBeNull();
  });

  test("picks with no single price", () => {
    expect(card(money("9.00", 2), 0, pays("15.00"), 5)).toBe(
      "2 of 5 had no single price. The rest come to $9.00.",
    );
    expect(card(money(null, 2), 0, pays("15.00"), 2)).toBe("None of these had a single price.");
    expect(card(money(null, 1), 1)).toBe("This objekt had no single price.");
  });

  test("a price with no verdict", () => {
    const asked = "You asked $12.00";
    expect(card(money("12.00"), 2)).toBe(asked);
    expect(card(money("12.00"), 1, pays("5.00"))).toBe(asked);
    expect(card(money("12.00"), 0, pays("15000.00", "KRW"))).toBe(asked);
    expect(card(money("12.00"), 0, pays("12.00", "USD", "you"))).toBe(asked);
  });

  test("the three verdicts", () => {
    expect(card(money("12.00"), 0, pays("12.00"))).toBe("Matches your price");
    expect(card(money("12.00"), 0, pays("10.00"))).toBe("$2.00 below your price of $12.00");
    expect(card(money("12.00"), 0, pays("15.00"))).toBe("$3.00 above your price of $12.00");
  });

  test("KRW, under either name, has no decimals", () => {
    const ask = money("14000.00", 0, "WON");
    expect(card(ask, 0, pays("14000.00", "KRW"))).toBe("Matches your price");
    expect(card(ask, 0, pays("9000.00", "KRW"))).toBe("₩5,000 below your price of ₩14,000");
    expect(card(ask, 0, pays("14000.40", "KRW"))).toBe("Matches your price");
  });
});
