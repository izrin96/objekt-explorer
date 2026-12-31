import { describe, expect, test } from "bun:test";

import { askOf, askPart, type ListPrices, sumAsks } from "./asking-total";
import {
  type AskPick,
  type AskSet,
  askOfPicks,
  giveRatios,
  missingUnderRatio,
  type OfferAsk,
  type PostAsks,
  type WantRatios,
  wantsOf,
} from "./offer-ask";

const have: PostAsks = { kind: "have", ratio: null };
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

describe("askOfPicks under a post's ratio", () => {
  const at = (give: number, forGet: number, sets?: Record<number, AskSet>): PostAsks => ({
    kind: "have",
    ratio: { give, get: forGet },
    ...(sets && { sets }),
  });
  const alone = (give: number, forGet: number): OfferAsk => ({
    kind: "ratio",
    give,
    get: forGet,
  });
  const plain = (n: number) => Array.from({ length: n }, (_, i) => get(`p${i}`));
  const lynn = get("lynn", 2);
  const inSet = (id: number, size: number) =>
    plain(size).map((pick) => ({ ...pick, objektId: `s${id}-${pick.objektId}`, setId: id }));
  const set = (over: Partial<AskSet> = {}): AskSet => ({
    size: 4,
    price: null,
    asks: null,
    ownRatioSum: 4,
    ...over,
  });

  const rows: Case[] = [
    {
      name: "any 2 for 1, two ordinary and Lynn at 2, ask 3",
      asks: at(2, 1),
      get: [...plain(2), lynn],
      give: gives("y", 2),
      is: count(3, 2),
    },
    {
      name: "Lynn alone at 2 asks 2, not 1 and not 4",
      asks: at(2, 1),
      get: [lynn],
      give: gives("y"),
      is: count(2, 1),
    },
    { name: "4 for 4, 8 picked", asks: at(4, 4), get: plain(8), give: [], is: count(8, 0) },
    { name: "4 for 4, 2 picked", asks: at(4, 4), get: plain(2), give: [], is: count(4, 0) },
    {
      name: "1 for 2, 3 picked",
      asks: at(1, 2),
      get: plain(3),
      give: gives("y", 6),
      is: count(6, 6),
    },
    { name: "3 for 1, 4 picked", asks: at(3, 1), get: plain(4), give: [], is: count(2, 0) },
    { name: "6 for 2 is not reduced", asks: at(6, 2), get: plain(3), give: [], is: count(2, 0) },
    {
      name: "an own 1 replaces the post's",
      asks: at(3, 1),
      get: [get("one", 1), ...plain(3)],
      give: [],
      is: count(2, 0),
    },
    {
      name: "a set with a number adds it",
      asks: at(3, 1, { 1: set({ asks: 6 }) }),
      get: [...plain(3), ...inSet(1, 4)],
      give: [],
      is: count(7, 0),
    },
    {
      name: "a set with none adds one for each objekt, never the post's",
      asks: at(2, 1, { 1: set() }),
      get: [...plain(2), ...inSet(1, 4)],
      give: [],
      is: count(5, 0),
    },
    {
      name: "a set with none adds its objekts' own",
      asks: at(2, 1, { 1: set({ ownRatioSum: 6 }) }),
      get: inSet(1, 4),
      give: [],
      is: count(6, 0),
    },
    {
      name: "a set with a number alone",
      asks: at(2, 1, { 1: set({ asks: 3 }) }),
      get: inSet(1, 4),
      give: [],
      is: count(3, 0),
    },
    {
      name: "only a set with no number and no ratio asks one for each objekt",
      asks: at(3, 1, { 1: set() }),
      get: inSet(1, 4),
      give: gives("y"),
      is: count(4, 1),
    },
    { name: "any serial that agrees", asks: at(2, 1), get: [anyOf(4)], give: [], is: count(2, 0) },
    {
      name: "any serial, each at its own 3",
      asks: at(2, 1),
      get: [anyOf(2, { ratio: 3 })],
      give: [],
      is: count(6, 0),
    },
    {
      name: "any serial over copies that differ, or that mix own and following",
      asks: at(2, 1),
      get: [anyOf(2, { ratioVaries: true })],
      give: [],
      is: alone(2, 1),
    },
    {
      name: "a give with its own ratio",
      asks: at(2, 1),
      get: plain(2),
      give: gives("x"),
      wants: X3,
      is: count(1, 1),
    },
    {
      name: "a give at its own 1",
      asks: at(2, 1),
      get: plain(2),
      give: gives("x"),
      wants: { x: { ratio: 1 } },
      is: count(2, 1),
    },
    {
      name: "a give that rules want at different ratios",
      asks: at(2, 1),
      get: plain(2),
      give: gives("x"),
      wants: { x: { ratio: "mixed" } },
      is: alone(2, 1),
    },
    {
      name: "a give past the want count follows the post",
      asks: at(2, 1),
      get: plain(2),
      give: gives("x"),
      wants: { x: { ratio: 3, wantCount: 0 } },
      is: count(1, 1),
    },
    {
      name: "a give the Want has with no ratio of its own",
      asks: at(2, 1),
      get: plain(2),
      give: gives("y"),
      wants: X3,
      is: count(1, 1),
    },
    {
      name: "a Want that can't be read",
      asks: at(2, 1),
      get: plain(2),
      give: gives("x"),
      wants: "unknown",
      is: alone(2, 1),
    },
    { name: "nothing picked", asks: at(3, 1), get: [], give: gives("y"), is: alone(3, 1) },
    {
      name: "a post with no ratio reads as before",
      asks: { kind: "have", ratio: null },
      get: [get("a", 2), get("b")],
      give: gives("y"),
      is: count(3, 1),
    },
  ];

  for (const { name, is, asks = have, wants = null, ...sides } of rows) {
    test(name, () => expect(askOfPicks({ ...sides, asks, wants })).toEqual(is));
  }

  type Pair = readonly [number, number];
  type Worked = {
    post: Pair | null;
    get: AskPick[];
    sets?: Record<number, AskSet>;
    give: AskPick[];
    wants?: WantRatios | "unknown";
    topup?: { amount: number | null; payer: "from" | "to" };
    asked: number | null;
    missing: number;
  };
  const own = (...ratios: number[]): Pick<Worked, "give" | "wants"> => ({
    give: ratios.flatMap((ratio, i) => gives(`own${i}-${ratio}`)),
    wants: Object.fromEntries(
      ratios.map((ratio, i) => [`own${i}-${ratio}`, { ratio, wantCount: 1 }]),
    ),
  });
  const withPlain = ({ give, wants }: Pick<Worked, "give" | "wants">, n: number) => ({
    give: [...give, ...gives("y", n)],
    wants,
  });
  const y = (n: number) => ({ give: gives("y", n) });
  const lynn10 = [...plain(2), get("lynn", 10)];
  const wants6 = { 1: set({ asks: 6 }) };
  const numberless = { 1: set() };

  // design.md of enforce-post-ratio, Decision 2, row by row
  const worked: Worked[] = [
    { post: [8, 8], get: plain(1), ...y(1), asked: 8, missing: 7 },
    { post: [8, 8], get: plain(9), ...y(9), asked: 16, missing: 7 },
    { post: [2, 1], get: plain(3), ...y(2), asked: 2, missing: 0 },
    { post: [2, 1], get: plain(3), ...y(1), asked: 2, missing: 1 },
    { post: [1, 2], get: plain(3), ...y(4), asked: 6, missing: 2 },
    { post: [1, 2], get: lynn10, ...y(14), asked: 14, missing: 0 },
    { post: [1, 2], get: lynn10, ...y(13), asked: 14, missing: 1 },
    {
      post: [3, 1],
      get: [...plain(3), ...inSet(1, 4)],
      sets: wants6,
      ...y(6),
      asked: 7,
      missing: 1,
    },
    { post: [3, 1], get: inSet(1, 4), sets: numberless, ...y(2), asked: 4, missing: 2 },
    { post: [2, 1], get: plain(5), ...own(5), asked: 1, missing: 0 },
    { post: [2, 1], get: plain(7), ...own(5), asked: 2, missing: 1 },
    { post: [2, 1], get: plain(4), ...withPlain(own(3), 1), asked: 2, missing: 0 },
    { post: [2, 1], get: plain(2), ...own(1), asked: 2, missing: 1 },
    { post: [4, 4], get: plain(4), ...withPlain(own(1), 3), asked: 4, missing: 0 },
    { post: [1, 2], get: plain(3), ...own(3), asked: 1, missing: 0 },
    { post: [4, 1], get: plain(1), ...own(1, 1), asked: 1, missing: 0 },
    { post: [2, 1], get: plain(4), give: gives("x", 2), wants: X3, asked: 2, missing: 0 },
    { post: [2, 1], get: [...plain(2), lynn], ...own(3), asked: null, missing: 0 },
    { post: [3, 1], get: inSet(1, 4), sets: numberless, ...own(3), asked: null, missing: 0 },
    { post: [2, 1], get: [anyOf(1, { ratioVaries: true })], ...y(1), asked: null, missing: 0 },
    {
      post: [2, 1],
      get: plain(2),
      give: gives("x"),
      wants: { x: { ratio: "mixed" } },
      asked: null,
      missing: 0,
    },
    { post: [2, 1], get: plain(2), ...y(1), wants: "unknown", asked: null, missing: 0 },
    {
      post: [1, 2],
      get: plain(3),
      ...y(1),
      topup: { amount: 0.01, payer: "from" },
      asked: 6,
      missing: 0,
    },
    {
      post: [1, 2],
      get: plain(3),
      ...y(1),
      topup: { amount: 10, payer: "to" },
      asked: 6,
      missing: 5,
    },
    { post: null, get: [get("lynn", 10)], ...y(1), asked: 10, missing: 0 },
    { post: [2, 1], get: plain(5), ...own(2, 5), asked: 1, missing: 0 },
    { post: [2, 2], get: plain(4), ...own(2, 1), asked: 3, missing: 1 },
    { post: [1, 1], get: plain(3), ...y(2), asked: 3, missing: 1 },
    { post: [1, 1], get: plain(3), ...y(3), asked: 3, missing: 0 },
    { post: [1, 1], get: lynn10, ...y(3), asked: 12, missing: 9 },
    { post: [1, 1], get: [get("lynn", 1)], ...y(0), asked: 1, missing: 1 },
    { post: [1, 1], get: plain(3), ...own(3), asked: 1, missing: 0 },
    { post: [1, 1], get: [get("lynn", 1)], ...own(3), asked: null, missing: 0 },
    { post: [1, 1], get: inSet(1, 4), sets: numberless, ...y(3), asked: 4, missing: 1 },
    { post: [1, 1], get: inSet(1, 4), sets: wants6, ...y(4), asked: 6, missing: 2 },
  ];

  test.each(worked.map((row, i) => [i + 1, row] as const))(
    "worked case %d",
    (_, { post, sets, wants = null, topup = null, asked, missing, ...sides }) => {
      const asks: PostAsks = post ? at(...post, sets) : have;
      const ask = askOfPicks({ ...sides, asks, wants });
      expect(ask).toEqual(asked === null ? alone(...post!) : count(asked, sides.give.length));
      const ratio = asks.kind === "have" ? asks.ratio : null;
      expect(missingUnderRatio(ask, ratio, { get: sides.get, topup })).toBe(missing);
    },
  );

  test("a top-up with no amount yet leaves what is missing", () => {
    const ratio = { give: 1, get: 2 };
    const missing = (topup: { amount: null; payer: "from" } | null) =>
      missingUnderRatio(count(6, 4), ratio, { get: plain(3), topup });
    expect(missing({ amount: null, payer: "from" })).toBe(2);
    expect(missing(null)).toBe(2);
    expect(missingUnderRatio(null, ratio, { get: plain(3), topup: null })).toBe(0);
  });

  test("nothing is missing while every pick is a kept one", () => {
    const kept = { kept: true };
    const missing = (...picks: { kept?: boolean; setId?: number }[]) =>
      missingUnderRatio(count(5, 1), { give: 1, get: 5 }, { get: picks, topup: null });
    expect(missing(kept)).toBe(0);
    expect(missing(kept, kept)).toBe(0);
    expect(missing(kept, {})).toBe(4);
    expect(missing({ ...kept, setId: 1 })).toBe(4);
  });
});

describe("giveRatios", () => {
  const chips = (picks: AskPick[], wants: WantRatios | null) =>
    [...giveRatios(picks, wants)].map(([pick, at]) => [pick.objektId, at.copies, at.ratio]);

  test("the copies the want count covers, in order", () => {
    expect(chips(gives("x", 2), X3)).toEqual([["x-0", 1, 3]]);
    expect(chips(gives("x", 2), { x: { ratio: 3, wantCount: 2 } })).toHaveLength(2);
    expect(chips(gives("x", 2), { x: { ratio: 3 } })).toHaveLength(2);
    expect(chips(gives("x"), null)).toEqual([]);
  });

  test("one they asked for takes their count first, and no ratio", () => {
    const [first, second] = gives("x", 2);
    expect(chips([first!, { ...second!, asked: true }], X3)).toEqual([]);
    expect(chips([first!, { ...second!, asked: true }], { x: { ratio: 3, wantCount: 2 } })).toEqual(
      [["x-0", 1, 3]],
    );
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
