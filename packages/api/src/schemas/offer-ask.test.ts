import { describe, expect, test } from "bun:test";

import { askOf, askPart, type ListPrices, sumAsks } from "./asking-total";
import {
  type AskPick,
  type AskSet,
  askOfPicks,
  type OfferAsk,
  type PostAsks,
  type WantRatios,
  wantsOf,
} from "./offer-ask";

const have: PostAsks = { kind: "have" };
const spares: ListPrices = {
  currency: "USD",
  objekts: { p6: 6, p5: 5, p4: 4, qyop: "qyop", none: null },
  any: { "chaeyeon-105z": { price: { min: 5, max: 8 } } },
};
const sale: PostAsks = { kind: "sale", prices: spares };

const get = (objektId: string, ratio?: number): AskPick => ({
  collectionSlug: `get-${objektId}`,
  objektId,
  count: 1,
  ...(ratio !== undefined && { ratio }),
});
const anyOf = (count: number, over: Pick<AskPick, "ratio" | "ratioVaries"> = {}): AskPick => ({
  collectionSlug: "chaeyeon-105z",
  objektId: null,
  count,
  ...over,
});
const gives = (slug: string, copies = 1): AskPick[] =>
  Array.from({ length: copies }, (_, at) => ({
    collectionSlug: slug,
    objektId: `${slug}-${at}`,
    count: 1,
  }));

const count = (asked: number, given: number): OfferAsk => ({ kind: "count", asked, given });
const wouldGive = (n: number, asked: number): OfferAsk => ({ kind: "wants", wouldGive: n, asked });
const money = (amount: number | null, noSinglePrice: number, copies: number): OfferAsk => ({
  kind: "money",
  amount,
  currency: "USD",
  noSinglePrice,
  count: copies,
});

type Case = {
  name: string;
  get: AskPick[];
  give: AskPick[];
  asks?: PostAsks;
  wants?: WantRatios | "unknown" | null;
  is: OfferAsk | null;
};

const X3 = { x: { ratio: 3, wantCount: 1 } };

const cases: Case[] = [
  {
    name: "2, 2 and none ask 5",
    get: [get("a", 2), get("b", 2), get("c")],
    give: gives("y", 2),
    is: count(5, 2),
  },
  { name: "any × 2, copies at 2", get: [anyOf(2, { ratio: 2 })], give: [], is: count(4, 0) },
  { name: "one at 2, nothing given", get: [get("a", 2)], give: [], is: count(2, 0) },
  { name: "no ratio anywhere", get: [get("a"), get("b")], give: gives("y"), is: null },
  {
    name: "a give that is not on Want counts",
    get: [get("a", 2)],
    give: gives("y"),
    wants: X3,
    is: count(2, 1),
  },
  { name: "X at 3", get: [get("a")], give: gives("x"), wants: X3, is: wouldGive(3, 1) },
  {
    name: "X at 3 and Y with none",
    get: [get("a")],
    give: [...gives("x"), ...gives("y")],
    wants: X3,
    is: wouldGive(4, 1),
  },
  { name: "X at 3 for nothing", get: [], give: gives("x"), wants: X3, is: wouldGive(3, 0) },
  { name: "ratios on both sides", get: [get("a", 2)], give: gives("x"), wants: X3, is: null },
  {
    name: "a ratio beside an any pick that varies",
    get: [get("a", 2), anyOf(1, { ratioVaries: true })],
    give: gives("y"),
    is: null,
  },
  {
    name: "an any pick that varies against X at 3",
    get: [anyOf(1, { ratioVaries: true })],
    give: gives("x"),
    wants: X3,
    is: null,
  },
  {
    name: "rules that differ",
    get: [get("a")],
    give: gives("x"),
    wants: { x: { ratio: "mixed" } },
    is: null,
  },
  {
    name: "rules that agree",
    get: [get("a")],
    give: gives("x"),
    wants: { x: { ratio: 2 } },
    is: wouldGive(2, 1),
  },
  {
    name: "a set of 4 under a rule at 2",
    get: ["a", "b", "c", "d", "e"].map((id) => get(id)),
    give: ["s1", "s2", "s3", "s4"].flatMap((slug) => gives(slug)),
    wants: Object.fromEntries(["s1", "s2", "s3", "s4"].map((slug) => [slug, { ratio: 2 }])),
    is: wouldGive(8, 5),
  },
  {
    name: "4 copies, wanted 3 times at 2",
    get: [get("a")],
    give: gives("x", 4),
    wants: { x: { ratio: 2, wantCount: 3 } },
    is: wouldGive(7, 1),
  },
  {
    name: "the Want is loading or could not be read",
    get: [get("a", 2)],
    give: gives("x"),
    wants: "unknown",
    is: null,
  },
  { name: "nothing given, no Want read", get: [get("a", 2)], give: [], is: count(2, 0) },
  { name: "two prices", get: [get("p6"), get("p4")], give: [], asks: sale, is: money(10, 0, 2) },
  {
    name: "one price of three",
    get: [get("p6"), get("qyop"), get("none")],
    give: [],
    asks: sale,
    is: money(6, 2, 3),
  },
  {
    name: "any × 2 over two prices",
    get: [anyOf(2)],
    give: [],
    asks: sale,
    is: money(null, 2, 2),
  },
  {
    name: "a sale post reads no want ratio",
    get: [get("p5")],
    give: gives("x"),
    asks: sale,
    wants: X3,
    is: money(5, 0, 1),
  },
  { name: "nothing asked on a sale post", get: [], give: gives("x"), asks: sale, is: null },
  {
    name: "wanted twice, at the highest of 2 and 3",
    get: [get("a")],
    give: gives("x", 2),
    wants: { x: { ratio: 3, wantCount: 2 } },
    is: wouldGive(6, 1),
  },
];

describe("askOfPicks", () => {
  for (const { name, is, asks = have, wants = null, ...sides } of cases) {
    test(name, () => expect(askOfPicks({ ...sides, asks, wants })).toEqual(is));
  }

  test("a copy the sale list no longer lists has no price", () => {
    expect(askOfPicks({ get: [get("gone")], give: [], asks: sale, wants: null })).toEqual(
      money(null, 1, 1),
    );
  });

  test("the money is the asking total's", () => {
    const rm: ListPrices = {
      currency: "MYR",
      objekts: { a: Math.fround(4.99) },
      any: { "chaeyeon-105z": { price: { min: Math.fround(1.1), max: Math.fround(1.1) } } },
    };
    const picks = [get("a"), anyOf(3)];
    const total = sumAsks(
      picks.map((pick) => askPart(askOf(rm, pick)!, pick.count, rm.currency)),
      rm.currency,
    );
    expect(
      askOfPicks({ get: picks, give: [], asks: { kind: "sale", prices: rm }, wants: null }),
    ).toMatchObject({ amount: total.amount, noSinglePrice: 0 });
    expect(total.amount).toBe(8.29);
  });
});

describe("askOfPicks with sets", () => {
  const S = 1;
  const T = 2;
  const set = (over: Partial<AskSet> = {}): AskSet => ({
    size: 4,
    price: null,
    asks: null,
    ownRatioSum: 4,
    ...over,
  });
  const members = (setId = S, ratio?: number) =>
    ["1", "2", "3", "4"].map((id) => ({ ...get(`s${setId}-${id}`, ratio), setId }));
  const asked = (i: {
    get: AskPick[];
    sets: Record<number, AskSet>;
    give?: AskPick[];
    wants?: WantRatios;
    asks?: PostAsks;
  }) =>
    askOfPicks({
      get: i.get,
      give: i.give ?? [],
      asks: { ...(i.asks ?? have), sets: i.sets },
      wants: i.wants ?? null,
    });

  test("a set for 6 and a loose objekt ask 7", () => {
    const picks = [...members(), get("a")];
    expect(asked({ get: picks, sets: { [S]: set({ asks: 6 }) }, give: gives("y", 2) })).toEqual(
      count(7, 2),
    );
  });

  test("a set for 1 still gives a number", () => {
    expect(asked({ get: members(), sets: { [S]: set({ asks: 1 }) } })).toEqual(count(1, 0));
  });

  test("a number stands in place of the objekts' own ratios", () => {
    const sets = { [S]: set({ asks: 6, ownRatioSum: 8 }) };
    expect(asked({ get: members(S, 2), sets })).toEqual(count(6, 0));
  });

  test("with no number, own ratios 2, 1, 1 and 1 add up to 5", () => {
    expect(asked({ get: members(), sets: { [S]: set({ ownRatioSum: 5 }) } })).toEqual(count(5, 0));
  });

  test("no number and no ratio gives nothing", () => {
    expect(asked({ get: members(), sets: { [S]: set() } })).toBeNull();
  });

  test("two sets", () => {
    const sets = { [S]: set({ asks: 6 }), [T]: set({ ownRatioSum: 5 }) };
    expect(asked({ get: [...members(S), ...members(T)], sets })).toEqual(count(11, 0));
  });

  test("a set for 4 against a give at 3 has ratios on both sides", () => {
    const sets = { [S]: set({ asks: 4 }) };
    expect(asked({ get: members(), sets, give: gives("x"), wants: X3 })).toBeNull();
  });

  test("a set with no number counts its objekts against a give at 3", () => {
    const sets = { [S]: set() };
    expect(asked({ get: members(), sets, give: gives("x"), wants: X3 })).toEqual(wouldGive(3, 4));
  });

  test("a set at 9.00 and a loose 6.00", () => {
    const picks = [...members(), get("p6")];
    expect(asked({ get: picks, sets: { [S]: set({ price: 9 }) }, asks: sale })).toEqual(
      money(15, 0, 5),
    );
  });

  test("a set with no price reads none of its objekts' own", () => {
    const picks = ["p6", "p5", "p4", "none"].map((id) => ({ ...get(id), setId: S }));
    expect(asked({ get: picks, sets: { [S]: set() }, asks: sale })).toEqual(money(null, 4, 4));
    expect(asked({ get: [...picks, get("p6")], sets: { [S]: set() }, asks: sale })).toEqual(
      money(6, 4, 5),
    );
  });

  test("a set at 0 is priced", () => {
    expect(asked({ get: members(), sets: { [S]: set({ price: 0 }) }, asks: sale })).toEqual(
      money(0, 0, 4),
    );
  });

  test("a set asked for by name is one unit too", () => {
    const picks = [
      { ...anyOf(2, { ratio: 2 }), setId: S },
      { ...anyOf(2), setId: S },
    ];
    expect(asked({ get: picks, sets: { [S]: set({ asks: 6 }) } })).toEqual(count(6, 0));
  });
});

describe("wantsOf", () => {
  test("a set's own number, also at its size", () => {
    expect(wantsOf({ size: 4, asks: 6, ownRatioSum: 5 })).toBe(6);
    expect(wantsOf({ size: 4, asks: 4, ownRatioSum: 5 })).toBe(4);
  });

  test("with none, the sum of the ratios, unless that is its size", () => {
    expect(wantsOf({ size: 4, asks: null, ownRatioSum: 5 })).toBe(5);
    expect(wantsOf({ size: 4, asks: null, ownRatioSum: 4 })).toBeNull();
  });

  test("an objekt missing from the set is not a smaller number wanted", () => {
    expect(wantsOf({ size: 4, asks: null, ownRatioSum: 3 })).toBeNull();
  });
});
