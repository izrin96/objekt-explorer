import { describe, expect, test } from "bun:test";

import {
  canCompare,
  type CompareOption,
  compareOptions,
  compareRefusal,
  compareValue,
  comparedList,
  pickOf,
  type TradeList,
  tradeListsOf,
} from "./compare-rule";

const list = (id: number, slug: string, listType: TradeList["listType"], rest = {}) => ({
  id,
  slug,
  name: slug,
  listType,
  linkedListId: null,
  ...rest,
});

const have = list(1, "have-alone", "have");
const sale = list(2, "sale", "sale");
const want = list(3, "want-alone", "want");
const pair = [
  list(4, "pair-have", "have", { linkedListId: 5 }),
  list(5, "pair-want", "want", { linkedListId: 4 }),
];
const salePair = [
  list(6, "sale-pair-sale", "sale", { linkedListId: 7 }),
  list(7, "sale-pair-want", "want", { linkedListId: 6 }),
];
const lists = [have, sale, want, ...pair, ...salePair];

const usable = (type: "all" | "wtt" | "wtb" | "wts", mutual = false) =>
  lists.filter((item) => canCompare(item, lists, { mutual, type })).map((item) => item.slug);

describe("canCompare", () => {
  test("no Post type disables a list: each holds posts any list can match", () => {
    for (const type of ["all", "wtt", "wtb", "wts"] as const)
      expect(usable(type)).toEqual(lists.map((item) => item.slug));
  });

  test("Mutual needs both ways", () => {
    expect(usable("wtt", true)).toEqual([
      "pair-have",
      "pair-want",
      "sale-pair-sale",
      "sale-pair-want",
    ]);
  });

  test("a want list whose pair is off Trade compares one way", () => {
    const only = [list(9, "want", "want", { linkedListId: 10 })];
    expect(canCompare(only[0]!, only, { mutual: true, type: "wtt" })).toBe(false);
    expect(canCompare(only[0]!, only, { mutual: false, type: "wts" })).toBe(true);
  });
});

describe("compareRefusal", () => {
  test("names Mutual's rule for a one-way list", () => {
    expect(compareRefusal(have, lists, { mutual: true, type: "wtt" })).toBe("oneWay");
    expect(compareRefusal(sale, lists, { mutual: true, type: "wtt" })).toBe("oneWay");
  });

  test("a usable list has none", () => {
    expect(compareRefusal(have, lists, { mutual: false, type: "wts" })).toBeNull();
    expect(compareRefusal(want, lists, { mutual: false, type: "wtb" })).toBeNull();
    expect(compareRefusal(pair[0]!, lists, { mutual: true, type: "wtt" })).toBeNull();
  });
});

describe("comparedList", () => {
  test("a one-way list reads as none under Mutual, and is found otherwise", () => {
    expect(comparedList("have-alone", lists, { mutual: true, type: "wtt" })).toBeUndefined();
    expect(comparedList("have-alone", lists, { mutual: false, type: "wts" })?.id).toBe(1);
  });

  test("an unknown slug is not found", () => {
    expect(comparedList("someone-elses", lists, { mutual: false, type: "all" })).toBeUndefined();
    expect(comparedList(undefined, lists, { mutual: false, type: "all" })).toBeUndefined();
  });
});

describe("tradeListsOf", () => {
  const base = { id: 1, slug: "w", name: "W", isProfileBind: false };

  test("keeps the lists that take part in Trade, with their link", () => {
    const out = tradeListsOf([
      { ...base, listType: "want", linkedList: { id: 2 } },
      { ...base, id: 3, slug: "g", listType: "general" },
    ]);
    expect(out).toEqual([{ id: 1, slug: "w", name: "W", listType: "want", linkedListId: 2 }]);
  });

  test("drops a post's own list off Trade, and keeps an ordinary list off Trade", () => {
    const out = tradeListsOf([
      { ...base, slug: "p-017", listType: "want", postOnly: true, discoverable: false },
      { ...base, id: 2, slug: "bulk-buys", listType: "want", postOnly: false, discoverable: false },
      { ...base, id: 3, slug: "p-018", listType: "want", postOnly: true, discoverable: true },
    ]);
    expect(out.map((item) => item.slug)).toEqual(["bulk-buys", "p-018"]);
  });
});

describe("a followed list beside a post's own side off Trade", () => {
  const silentPair = (followed: TradeList, own: TradeList) =>
    tradeListsOf([
      {
        ...followed,
        isProfileBind: true,
        postOnly: false,
        discoverable: false,
        linkedList: { id: own.id },
      },
      {
        ...own,
        isProfileBind: true,
        postOnly: true,
        discoverable: false,
        linkedList: { id: followed.id },
      },
    ]);

  test("is one option comparing one way, refused under Can swap", () => {
    const spares = silentPair(list(10, "spares", "have"), list(11, "p-009", "want"));
    const hunt = silentPair(list(20, "binary-hunt", "want"), list(21, "p-011", "have"));
    expect(spares.map((item) => item.slug)).toEqual(["spares"]);
    expect(hunt.map((item) => item.slug)).toEqual(["binary-hunt"]);
    expect(compareOptions(spares)).toEqual([{ kind: "one", list: spares[0]! }]);
    expect(compareOptions(hunt)).toEqual([{ kind: "one", list: hunt[0]! }]);
    expect(pickOf(spares[0]!, spares).ways).toEqual({ have: true, want: false });
    expect(pickOf(hunt[0]!, hunt).ways).toEqual({ have: false, want: true });
    expect(compareRefusal(spares[0]!, spares, { mutual: true, type: "wtt" })).toBe("oneWay");
    expect(compareRefusal(hunt[0]!, hunt, { mutual: true, type: "wtt" })).toBe("oneWay");
  });
});

describe("compareOptions", () => {
  const named = (options: CompareOption[]) =>
    options.map((option) =>
      option.kind === "pair" ? `${option.have.slug}+${option.want.slug}` : option.list.slug,
    );

  test("a linked pair is one option, where its first list comes", () => {
    expect(named(compareOptions(lists))).toEqual([
      "have-alone",
      "sale",
      "want-alone",
      "pair-have+pair-want",
      "sale-pair-sale+sale-pair-want",
    ]);
  });

  test("a pair names its have side first, whichever half comes first", () => {
    expect(named(compareOptions([pair[1]!, have, pair[0]!]))).toEqual([
      "pair-have+pair-want",
      "have-alone",
    ]);
  });

  test("a list whose partner is not on Trade stands alone", () => {
    expect(named(compareOptions([pair[1]!]))).toEqual(["pair-want"]);
  });
});

describe("compareValue", () => {
  test("either half of a pair stands for the pair by its have side", () => {
    expect(compareValue(pair[1]!, lists)).toBe("pair-have");
    expect(compareValue(pair[0]!, lists)).toBe("pair-have");
    expect(compareValue(salePair[1]!, lists)).toBe("sale-pair-sale");
    expect(compareValue(want, lists)).toBe("want-alone");
  });
});
