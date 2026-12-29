import { describe, expect, spyOn, test } from "bun:test";

import { TOPUP_MAX } from "../schemas/offer";
import { askOfPicks, type OfferAsk, type WantRatios } from "../schemas/offer-ask";
import {
  type AskColumns,
  askColumns,
  askSetsOf,
  askView,
  NO_ASK,
  partnerWantRatios,
  postAsksOf,
  postWantOf,
  sentPicks,
  type WantRatioEntry,
  wantRatiosOf,
  wantsOrUnknown,
} from "./offer-ask";
import { splitSets } from "./offer-sets";

describe("wantRatiosOf", () => {
  const open = { matchHave: true, ratio: null };
  const byHand = (ratio: number | null = null): WantRatioEntry => ({
    slug: "x",
    ruleId: null,
    ratio,
    ruleRatio: null,
  });
  const byRule = (ruleRatio: number | null = null): WantRatioEntry => ({
    slug: "x",
    ruleId: 1,
    ratio: null,
    ruleRatio,
  });

  test.each<[string, WantRatioEntry[], WantRatios]>([
    ["by hand with none beats a rule at 2", [byRule(2), byHand()], {}],
    [
      "by hand at 2, wanted 3 times",
      [byHand(2), byHand(2), byHand(2)],
      { x: { ratio: 2, wantCount: 3 } },
    ],
    [
      "by hand at 2 and 3 gives the highest",
      [byHand(2), byHand(3)],
      { x: { ratio: 3, wantCount: 2 } },
    ],
    ["by hand at 2 and with none", [byHand(2), byHand()], { x: { ratio: 2, wantCount: 2 } }],
    ["rules at 2 and 3", [byRule(2), byRule(3)], { x: { ratio: "mixed" } }],
    ["a rule at 2 and one with none", [byRule(2), byRule()], { x: { ratio: "mixed" } }],
    ["two rules at 2", [byRule(2), byRule(2)], { x: { ratio: 2 } }],
    ["a rule with none", [byRule()], {}],
  ])("%s", (_, entries, ratios) => expect(wantRatiosOf(open, entries)).toEqual(ratios));

  test("the list's ratio reaches entries by hand and by a rule that set none", () => {
    const list = { matchHave: true, ratio: 4 };
    expect(wantRatiosOf(list, [byHand()])).toEqual({ x: { ratio: 4, wantCount: 1 } });
    expect(wantRatiosOf(list, [byRule()])).toEqual({ x: { ratio: 4 } });
    expect(wantRatiosOf(list, [byHand(2)])).toEqual({ x: { ratio: 2, wantCount: 1 } });
  });

  test("a Want that takes no swaps gives none", () => {
    expect(wantRatiosOf({ matchHave: false, ratio: 2 }, [byHand(3)])).toBeNull();
  });
});

describe("partnerWantRatios", () => {
  const list = {
    userId: "rin",
    listType: "want" as const,
    discoverable: true,
    matchHave: true,
    ratio: 2,
  };
  const entries = ["x", "y"].map((slug) => ({ slug, ruleId: null, ratio: null, ruleRatio: null }));

  test("only the collections on the page", () => {
    expect(partnerWantRatios("rin", { list, entries }, ["x"])).toEqual({
      x: { ratio: 2, wantCount: 1 },
    });
  });

  test("another person's list, one off Trade, one that takes no swaps, or none at all", () => {
    for (const over of [{ userId: "lena" }, { discoverable: false }, { matchHave: false }]) {
      expect(
        partnerWantRatios("rin", { list: { ...list, ...over }, entries }, ["x"]),
      ).toBeUndefined();
    }
    expect(partnerWantRatios("rin", { list: null, entries: [] }, ["x"])).toBeUndefined();
    expect(partnerWantRatios("rin", null, ["x"])).toBeUndefined();
  });
});

describe("wantsOrUnknown", () => {
  test("passes an answer on", async () => {
    const ratios: WantRatios = { x: { ratio: 2 } };
    expect(await wantsOrUnknown(Promise.resolve(ratios))).toBe(ratios);
    expect(await wantsOrUnknown(Promise.resolve(null))).toBeNull();
  });

  test("a failed read is unknown, logged and never thrown", async () => {
    const log = spyOn(console, "error").mockImplementation(() => {});
    expect(await wantsOrUnknown(Promise.reject(new Error("down")))).toBe("unknown");
    expect(log).toHaveBeenCalledTimes(1);
    log.mockRestore();
  });
});

describe("postWantOf", () => {
  const row = (id: number, leadListId: number, wantListId: number | null) => ({
    id,
    leadListId,
    wantListId,
  });

  test("the row the offer names, else the lowest row the list leads", () => {
    const rows = [row(9, 1, 30), row(4, 1, 20), row(2, 5, 10)];
    expect(postWantOf(rows, 1, 9)).toBe(30);
    expect(postWantOf(rows, 1, null)).toBe(20);
    expect(postWantOf(rows, 1, 2)).toBe(20);
  });

  test("a post with no Want, and a list that leads none", () => {
    expect(postWantOf([row(4, 1, null)], 1, null)).toBeNull();
    expect(postWantOf([row(4, 1, 20)], 7, null)).toBeNull();
  });
});

describe("sentPicks and postAsksOf", () => {
  const LYNN = "lynn-301a";
  const entry = (
    objektId: string | null,
    over: { ratio?: number; ask?: { price: number | null; qyop: boolean; currency: string } } = {},
  ) => ({
    listSlug: "doubles",
    collectionSlug: LYNN,
    objektId,
    hideSerial: false,
    ratio: null,
    ask: null,
    ...over,
  });
  const copies = ["1", "2", "3"].map((id) => ({ id, slug: LYNN }));
  const asked = (
    entries: ReturnType<typeof entry>[],
    asks: { collectionSlug: string; objektId?: string }[],
  ) =>
    askOfPicks({
      get: sentPicks(asks, "doubles", entries, copies),
      give: [],
      asks: postAsksOf(entries, copies),
      wants: null,
    });
  const any = { collectionSlug: LYNN };

  test("a have post counts each ask at its own entry's ratio", () => {
    const entries = [entry("1", { ratio: 2 }), entry("2", { ratio: 2 }), entry("3")];
    const all = ["1", "2", "3"].map((objektId) => ({ ...any, objektId }));
    expect(asked(entries, all)).toEqual({ kind: "count", asked: 5, given: 0 });
  });

  test("any serial counts when the copies agree, and leaves nothing when they differ", () => {
    expect(asked([entry(null, { ratio: 2 })], [any, any])).toMatchObject({ asked: 4 });
    expect(asked([entry("1", { ratio: 2 }), entry("2")], [any])).toBeNull();
  });

  test("a sale post totals its prices, and any serial over two prices has none", () => {
    const at = (price: number) => ({ ask: { price, qyop: false, currency: "WON" } });
    const entries = [entry("1", at(5000)), entry("2", at(8000))];
    expect(asked(entries, [{ ...any, objektId: "1" }])).toMatchObject({
      amount: 5000,
      noSinglePrice: 0,
    });
    expect(asked(entries, [any])).toMatchObject({ amount: null, noSinglePrice: 1 });
  });

  test("a sale post with no currency asks nothing", () => {
    expect(asked([entry("1")], [{ ...any, objektId: "1" }])).toBeNull();
  });

  test("nothing asked, with no entry read", () => {
    expect(asked([], [])).toBeNull();
  });
});

describe("askSetsOf", () => {
  const row = (id: number, over: { price?: number; asks?: number } = {}) => ({
    id,
    listId: 7,
    size: 2,
    price: null,
    asks: null,
    ...over,
  });

  test("own ratios added up per set, 1 for an objekt with none", () => {
    const members = [
      { setId: 1, ratio: 2 },
      { setId: 1, ratio: null },
      { setId: 2, ratio: null },
      { setId: 2, ratio: null },
      { setId: null, ratio: 5 },
    ];
    expect(askSetsOf([row(1, { asks: 6 }), row(2, { price: 9 })], members)).toEqual({
      1: { size: 2, price: null, asks: 6, ownRatioSum: 3 },
      2: { size: 2, price: 9, asks: null, ownRatioSum: 2 },
    });
  });
});

describe("the ask kept for sets", () => {
  const entry = (
    objektId: string,
    setId: number | null,
    over: { hideSerial?: boolean; ratio?: number; price?: number | null } = {},
  ) => ({
    listSlug: "spares",
    collectionSlug: objektId.replace(/\d+$/, ""),
    objektId,
    setId,
    hideSerial: over.hideSerial ?? false,
    ratio: over.ratio ?? null,
    ask: over.price === undefined ? null : { price: over.price, qyop: false, currency: "USD" },
  });
  const kept = (
    entries: ReturnType<typeof entry>[],
    terms: { price?: number; asks?: number },
    asks: { collectionSlug: string; objektId?: string }[],
    setIdByAsk: (number | null)[],
  ) => {
    const { loose, members } = splitSets(entries);
    const copies = entries.map((e) => ({ id: e.objektId, slug: e.collectionSlug }));
    const set = { id: 1, listId: 7, size: 2, price: null, asks: null, ...terms };
    return askColumns(
      askOfPicks({
        get: sentPicks(asks, "spares", loose, copies, setIdByAsk),
        give: [],
        asks: { ...postAsksOf(loose, copies, members), sets: askSetsOf([set], members) },
        wants: null,
      }),
    );
  };
  const token = (objektId: string) => ({
    collectionSlug: objektId.replace(/\d+$/, ""),
    objektId,
  });
  const any = (collectionSlug: string) => ({ collectionSlug });
  const sold = (amount: string | null, unpriced: number) => ({
    ...NO_ASK,
    askAmount: amount,
    askCurrency: "USD",
    askUnpriced: unpriced,
  });

  test("a set for 6 and a loose one keep 7, by token or by name", () => {
    const have = (hideSerial: boolean) => [
      entry("a1", 1, { hideSerial, ratio: 3 }),
      entry("b1", 1, { hideSerial }),
      entry("a2", null, { hideSerial }),
    ];
    const seven = { ...NO_ASK, askCount: 7 };
    const byToken = [token("a1"), token("b1"), token("a2")];
    expect(kept(have(false), { asks: 6 }, byToken, [1, 1, null])).toEqual(seven);
    expect(kept(have(true), { asks: 6 }, [any("a"), any("a"), any("b")], [null, 1, 1])).toEqual(
      seven,
    );
  });

  test("a set's price on a list that holds nothing loose", () => {
    const entries = [entry("a1", 1, { price: 5 }), entry("b1", 1, { price: 7 })];
    const both = [token("a1"), token("b1")];
    expect(kept(entries, { price: 9 }, both, [1, 1])).toEqual(sold("9.00", 0));
    expect(kept(entries, {}, both, [1, 1])).toEqual(sold(null, 2));
  });

  test("any serial of the loose copy reads its price alone, not the one in the set", () => {
    const entries = [
      entry("a1", 1, { hideSerial: true, price: 5 }),
      entry("b1", 1, { hideSerial: true, price: 5 }),
      entry("a2", null, { hideSerial: true, price: 8 }),
    ];
    expect(kept(entries, { price: 9 }, [any("a")], [null])).toEqual(sold("8.00", 0));
  });

  test("a set at the largest price beside a loose one is too large to hold, and keeps nothing", () => {
    const entries = [entry("a1", 1, { price: 1 }), entry("b1", 1), entry("c1", null, { price: 1 })];
    const all = [token("a1"), token("b1"), token("c1")];
    expect(kept(entries, { price: TOPUP_MAX }, all, [1, 1, null])).toEqual(NO_ASK);
  });
});

describe("askColumns", () => {
  const passesChecks = ({ askCount, askAmount, askCurrency, askUnpriced }: AskColumns) => {
    const amount = askAmount === null ? null : Number(askAmount);
    expect(askCount === null || askCount > 0).toBe(true);
    expect(askCount === null || askCurrency === null).toBe(true);
    expect((askCurrency === null) === (askUnpriced === null)).toBe(true);
    expect(amount === null || askCurrency !== null).toBe(true);
    expect(askCurrency === null || amount !== null || askUnpriced! > 0).toBe(true);
    expect((amount ?? 0) >= 0 && (askUnpriced ?? 0) >= 0).toBe(true);
  };
  const money = (amount: number | null, noSinglePrice: number, currency = "USD"): OfferAsk => ({
    kind: "money",
    amount,
    currency,
    noSinglePrice,
    count: 5,
  });
  const kept = (askAmount: string | null, askUnpriced: number, askCurrency = "USD") => ({
    ...NO_ASK,
    askAmount,
    askCurrency,
    askUnpriced,
  });

  test.each<[string, OfferAsk | null, AskColumns]>([
    ["a number", { kind: "count", asked: 5, given: 2 }, { ...NO_ASK, askCount: 5 }],
    ["what they'd give", { kind: "wants", wouldGive: 3, asked: 1 }, NO_ASK],
    ["nothing", null, NO_ASK],
    ["every pick priced", money(12, 0), kept("12.00", 0)],
    ["some priced", money(9, 2), kept("9.00", 2)],
    ["none priced", money(null, 5), kept(null, 5)],
    ["a total of 0", money(0, 0), kept("0.00", 0)],
    ["the largest total", money(TOPUP_MAX, 0), kept("9999999999.99", 0)],
    ["a total too large to hold", money(TOPUP_MAX + 1, 0), NO_ASK],
    ["a total below 0, from a price older than the rule against it", money(-1, 0), NO_ASK],
    ["another name for a currency", money(14_000, 0, "WON"), kept("14000.00", 0, "KRW")],
  ])("%s", (_, ask, columns) => {
    expect(askColumns(ask)).toEqual(columns);
    passesChecks(askColumns(ask));
  });
});

describe("askView", () => {
  test("a number, a price, and an offer that kept nothing", () => {
    expect(askView({ ...NO_ASK, askCount: 5 })).toEqual({ kind: "count", asked: 5 });
    expect(askView({ ...NO_ASK, askAmount: "12.00", askCurrency: "USD", askUnpriced: 0 })).toEqual({
      kind: "money",
      amount: "12.00",
      currency: "USD",
      noSinglePrice: 0,
    });
    expect(askView({ ...NO_ASK, askCurrency: "USD", askUnpriced: 2 })).toEqual({
      kind: "money",
      amount: null,
      currency: "USD",
      noSinglePrice: 2,
    });
    expect(askView(NO_ASK)).toBeUndefined();
  });
});

describe("want ratios by version", () => {
  const entry = (version: "original" | "reprint" | null, ratio: number): WantRatioEntry => ({
    slug: "x",
    ruleId: null,
    ratio,
    ruleRatio: null,
    version,
  });
  const wants = wantRatiosOf({ matchHave: true, ratio: null }, [
    entry("original", 2),
    entry("reprint", 3),
    entry("reprint", 3),
    entry(null, 9),
  ])!;
  const gives = (version: "original" | "reprint", count: number) => ({
    collectionSlug: "x",
    objektId: null,
    version,
    count,
  });
  const asked = (give: ReturnType<typeof gives>[], record: WantRatios) =>
    askOfPicks({
      get: [{ collectionSlug: "y", objektId: null, count: 1 }],
      give,
      asks: { kind: "have" },
      wants: record,
    });

  test("each version has its own count and ratio", () => {
    expect(wants).toEqual({
      "x#original": { ratio: 2, wantCount: 1 },
      "x#reprint": { ratio: 3, wantCount: 2 },
    });
    expect(asked([gives("original", 2), gives("reprint", 2)], wants)).toMatchObject({
      wouldGive: 2 + 1 + 3 * 2,
    });
  });

  test("a record with slugs only counts both versions together", () => {
    expect(
      asked([gives("original", 1), gives("reprint", 1)], { x: { ratio: 2, wantCount: 1 } }),
    ).toMatchObject({ wouldGive: 3 });
  });
});
