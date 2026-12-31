import { afterEach, describe, expect, test } from "bun:test";

import type { OfferView } from "@repo/api/schemas/offer";
import type { OfferAsk } from "@repo/api/schemas/offer-ask";

import { overwriteGetLocale } from "@/paraglide/runtime";

import { belowRatioOf, builderAskText, cardAskText } from "./ask-text";

const OFF = { on: false, amount: null, payer: "from" } as const;
const WE_PAY = { on: true, amount: 10, payer: "from" } as const;
const THEY_PAY = { on: true, amount: 10, payer: "to" } as const;

const LOCALES = ["en", "ko", "ja"] as const;
const inEach = (line: () => string | null) =>
  LOCALES.map((locale) => {
    overwriteGetLocale(() => locale);
    return line();
  });

afterEach(() => overwriteGetLocale(() => "en"));

describe("builderAskText", () => {
  type Topup = Parameters<typeof builderAskText>[1]["topup"];
  const picks = { give: 2, get: 3 };
  const lines = (ask: OfferAsk | null, over: Partial<Parameters<typeof builderAskText>[1]> = {}) =>
    builderAskText(ask, { topup: OFF, picks, named: null, ...over });
  const count = (given: number, topup: Topup = OFF) =>
    lines({ kind: "count", asked: 5, given }, { topup }).get;
  const wants = (asked: number, topup: Topup = OFF) =>
    lines({ kind: "wants", wouldGive: 4, asked }, { topup }).give;
  const ANY: OfferAsk = { kind: "ratio", give: 3, get: 1 };
  const XINYU = { name: "Xinyu 318Z", ratio: 3 };

  test("what they ask, under You get", () => {
    expect(lines({ kind: "count", asked: 5, given: 2 })).toEqual({
      give: null,
      get: "These for 5 of yours. You give 2.",
    });
    expect(count(2, WE_PAY)).toBe("These for 5 of yours. You give 2 and a top-up.");
    expect(count(0, WE_PAY)).toBe("These for 5 of yours. You give only a top-up.");
    expect(count(3, THEY_PAY)).toBe("These for 5 of yours. You give 3, and they pay a top-up.");
  });

  test("what they'd give, under You give", () => {
    expect(lines({ kind: "wants", wouldGive: 4, asked: 1 })).toEqual({
      give: "4 of theirs for these. You ask for 1.",
      get: null,
    });
    expect(wants(1, THEY_PAY)).toBe("4 of theirs for these. You ask for 1 and a top-up.");
    expect(wants(0, THEY_PAY)).toBe("4 of theirs for these. You ask for only a top-up.");
    expect(wants(5, WE_PAY)).toBe("4 of theirs for these. You ask for 5, and you pay a top-up.");
  });

  test("the post's ratio alone, the same with a top-up", () => {
    for (const topup of [OFF, WE_PAY, THEY_PAY]) {
      expect(lines(ANY, { topup })).toEqual({ give: null, get: "Any 3 for 1 of yours." });
    }
  });

  test("the one give told by name, the same with a top-up, beside a ratio or no line", () => {
    for (const topup of [OFF, WE_PAY]) {
      expect(lines(ANY, { topup, named: XINYU })).toEqual({
        give: "3 of theirs for your Xinyu 318Z.",
        get: "Any 3 for 1 of yours.",
      });
    }
    expect(lines(null, { named: XINYU }).give).toBe("3 of theirs for your Xinyu 318Z.");
  });

  test("one pick reads this one", () => {
    const one = { picks: { give: 1, get: 1 } };
    expect(lines({ kind: "count", asked: 2, given: 0 }, one).get).toBe(
      "This one for 2 of yours. You give 0.",
    );
    expect(lines({ kind: "wants", wouldGive: 3, asked: 1 }, one).give).toBe(
      "3 of theirs for this one. You ask for 1.",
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
    expect(lines(money)).toEqual({ give: null, get: null });
    expect(lines(null)).toEqual({ give: null, get: null });
  });

  test("in Korean and Japanese", () => {
    expect(inEach(() => count(2)).slice(1)).toEqual([
      "이것들은 내 것 5개와 교환하는 조건입니다. 내가 주는 것은 2개입니다.",
      "これらは、あなたの5点との交換です。あなたが渡すのは2点です。",
    ]);
    expect(inEach(() => lines(ANY).get).slice(1)).toEqual([
      "상대 것 아무거나 3개와 내 것 1개를 교환하는 조건입니다.",
      "相手のどれでも3点と、あなたの1点との交換です。",
    ]);
    expect(inEach(() => lines(null, { named: XINYU }).give).slice(1)).toEqual([
      "내 Xinyu 318Z의 조건은 상대 것 3개와의 교환입니다.",
      "あなたのXinyu 318Zは、相手の3点との交換です。",
    ]);
  });
});

describe("belowRatioOf", () => {
  const ratio = { give: 1, get: 2 };
  const short: OfferAsk = { kind: "count", asked: 6, given: 4 };
  const get = [{}];

  test("says what they ask and how many are missing", () => {
    expect(belowRatioOf(short, ratio, { get, topup: OFF })).toEqual({
      missing: 2,
      line: "They ask for 6 of yours. Add 2 more, or pay a top-up.",
    });
  });

  test("nothing when enough is given, no sum can be told or no ratio is held", () => {
    expect(belowRatioOf({ ...short, given: 6 }, ratio, { get, topup: OFF })).toBeNull();
    expect(belowRatioOf({ kind: "ratio", ...ratio }, ratio, { get, topup: OFF })).toBeNull();
    expect(belowRatioOf(short, null, { get, topup: OFF })).toBeNull();
  });

  test("only a top-up the sender pays, with an amount, meets the ratio", () => {
    expect(belowRatioOf(short, ratio, { get, topup: WE_PAY })).toBeNull();
    expect(belowRatioOf(short, ratio, { get, topup: THEY_PAY })?.missing).toBe(2);
    expect(belowRatioOf(short, ratio, { get, topup: { ...WE_PAY, amount: null } })?.missing).toBe(
      2,
    );
    expect(belowRatioOf(short, ratio, { get, topup: { ...WE_PAY, on: false } })?.missing).toBe(2);
  });

  test("nothing in a fix that asks only for what it keeps", () => {
    const kept = { kept: true };
    expect(belowRatioOf(short, ratio, { get: [kept], topup: OFF })).toBeNull();
    expect(belowRatioOf(short, ratio, { get: [kept, {}], topup: OFF })?.missing).toBe(2);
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
    const asks5 = (gets: number, topup: OfferView["topup"] = null) => card(five, gets, topup, 3);
    expect(asks5(2)).toBe("Your post: these for 5 of theirs. They give 2.");
    expect(asks5(0)).toBe("Your post: these for 5 of theirs. They give 0.");
    expect(asks5(2, pays("1.00"))).toBe(
      "Your post: these for 5 of theirs. They give 2 and a top-up.",
    );
    expect(asks5(0, pays("1.00"))).toBe(
      "Your post: these for 5 of theirs. They give only a top-up.",
    );
    expect(asks5(2, pays("1.00", "USD", "you"))).toBe(
      "Your post: these for 5 of theirs. They give 2 and want a top-up.",
    );
    expect(card(five, 2)).toBe("Your post: this one for 5 of theirs. They give 2.");
  });

  test("a ratio with no number, the same with a top-up", () => {
    const askRatio = { give: 3, get: 1 };
    const offer = { askRatio, give: items(4), get: items(1) };
    expect(cardAskText({ ...offer, topup: null })).toBe("Your post: any 3 for 1 of theirs.");
    expect(cardAskText({ ...offer, topup: pays("1.00") })).toBe(
      "Your post: any 3 for 1 of theirs.",
    );
  });

  test("in Korean and Japanese", () => {
    expect(inEach(() => card(five, 2, null, 3)).slice(1)).toEqual([
      "내 게시물 조건은 이것들과 상대 것 5개의 교환입니다. 상대가 주는 것은 2개입니다.",
      "あなたの投稿の条件は、これらと相手の5点の交換です。相手が渡すのは2点です。",
    ]);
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
