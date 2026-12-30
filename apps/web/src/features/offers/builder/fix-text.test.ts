import { describe, expect, test } from "bun:test";

import type { OfferItemView } from "@repo/api/schemas/offer";
import { fromPartial } from "@total-typescript/shoehorn";

import { m } from "@/paraglide/messages";

import { emptySideText, leftOutText, sameMoneyText } from "./fix-text";

const none = { on: false, amount: null, payer: "from" as const };
const pays = (payer: "from" | "to", amount: number | null = 5000) => ({ on: true, amount, payer });
const both = { give: true, get: true };

describe("emptySideText", () => {
  test("nothing left to get", () => {
    const now = { give: 2, get: 0, topup: none };
    expect(emptySideText("get", now, both)).toBe(m.offer_fix_get_nothing());
    expect(emptySideText("give", now, both)).toBeNull();
  });

  test("nothing left to give", () => {
    const now = { give: 0, get: 1, topup: none };
    expect(emptySideText("give", now, both)).toBe(m.offer_fix_give_nothing());
    expect(emptySideText("get", now, both)).toBeNull();
  });

  test("money covers the side of who pays it", () => {
    const giveEmpty = { give: 0, get: 1, topup: pays("from") };
    expect(emptySideText("give", giveEmpty, both)).toBeNull();
    const getEmpty = { give: 1, get: 0, topup: pays("to") };
    expect(emptySideText("get", getEmpty, both)).toBeNull();
  });

  test("money alone on the other side still leaves this one empty", () => {
    const now = { give: 0, get: 0, topup: pays("from") };
    expect(emptySideText("get", now, both)).toBe(m.offer_fix_get_nothing());
  });

  test("an amount that is cleared covers nothing", () => {
    const now = { give: 0, get: 1, topup: pays("from", null) };
    expect(emptySideText("give", now, both)).toBe(m.offer_fix_give_nothing());
  });

  test("both sides empty read as on any offer", () => {
    const now = { give: 0, get: 0, topup: none };
    expect(emptySideText("give", now, both)).toBeNull();
    expect(emptySideText("get", now, both)).toBeNull();
  });

  test("a side that was empty in the cancelled offer", () => {
    const now = { give: 0, get: 1, topup: none };
    expect(emptySideText("give", now, { give: false, get: true })).toBeNull();
  });
});

describe("leftOutText", () => {
  test("names what went, or says nothing", () => {
    const gone = fromPartial<OfferItemView>({
      collectionSlug: "lynn-312z",
      objektId: "301",
      serial: 301,
      serialEstimated: false,
    });
    expect(leftOutText([], {})).toBeNull();
    expect(leftOutText([gone], {})).toContain("#301");
  });
});

describe("sameMoneyText", () => {
  const before = { amount: 3000, currency: "KRW", payer: "from" as const };
  const now = { on: true, ...before };
  const gone = { leftOut: [fromPartial<OfferItemView>({})] };

  test("while the money is as it was and something was left out", () => {
    expect(sameMoneyText(gone, before, now)).toBe(m.offer_fix_same_money());
  });

  test("not once it changed, with nothing left out, or outside a fix", () => {
    expect(sameMoneyText(gone, before, { ...now, amount: 2000 })).toBeNull();
    expect(sameMoneyText(gone, before, { ...now, currency: "USD" })).toBeNull();
    expect(sameMoneyText(gone, before, { ...now, payer: "to" })).toBeNull();
    expect(sameMoneyText(gone, before, { ...now, on: false })).toBeNull();
    expect(sameMoneyText({ leftOut: [] }, before, now)).toBeNull();
    expect(sameMoneyText(undefined, before, now)).toBeNull();
    expect(sameMoneyText(gone, undefined, { ...now, on: true, amount: null })).toBeNull();
  });
});
