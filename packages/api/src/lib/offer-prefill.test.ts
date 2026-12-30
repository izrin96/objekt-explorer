import { describe, expect, test } from "bun:test";

import { type CandidateItem, OFFER_SIDE_LIMIT, type PartnerSet } from "../schemas/offer";
import {
  askedKeys,
  chooseGives,
  chooseSets,
  commonVersion,
  type CopyVersions,
  fitsKeys,
  fittingItems,
  fillMatches,
  itemsOnLists,
  matchesThrough,
  nearGroups,
  type PartnerEntry,
  postSides,
  versionOf,
} from "./offer-prefill";
import { type MatchPosts, type PostOf } from "./trade-person";
import { matchCounts } from "./trade-person";

function item(
  slug: string,
  serial: number | null,
  over: Partial<CandidateItem> = {},
): CandidateItem {
  return {
    collectionSlug: slug,
    objektId: serial === null ? null : `${slug}-${serial}`,
    serial,
    serialEstimated: false,
    transferable: true,
    reserved: false,
    inOpenOffer: [],
    listSlug: "doubles",
    copies: serial === null ? 2 : null,
    bySerial: false,
    ...over,
  };
}

const ids = (items: CandidateItem[]) => items.map((i) => i.objektId);

describe("chooseGives", () => {
  test("gives the highest serial", () => {
    const { items } = chooseGives([{ slug: "204z", items: [item("204z", 12), item("204z", 537)] }]);
    expect(ids(items)).toEqual(["204z-537"]);
  });

  test("a copy in another open offer loses to one in none", () => {
    const { items } = chooseGives([
      { slug: "204z", items: [item("204z", 12), item("204z", 537, { inOpenOffer: [7] })] },
    ]);
    expect(ids(items)).toEqual(["204z-12"]);
  });

  test("falls back to a copy in another open offer when it is the only one", () => {
    const { items } = chooseGives([
      { slug: "204z", items: [item("204z", 537, { inOpenOffer: [7] })] },
    ]);
    expect(ids(items)).toEqual(["204z-537"]);
  });

  test("never chooses a reserved or non-transferable copy", () => {
    const { items, matched } = chooseGives([
      {
        slug: "204z",
        items: [
          item("204z", 900, { reserved: true }),
          item("204z", 800, { transferable: false }),
          item("204z", 3),
        ],
      },
    ]);
    expect(ids(items)).toEqual(["204z-3"]);
    expect(matched).toBe(1);
  });

  test("gives a numbered copy over one with no serial", () => {
    const unnumbered = item("204z", null, { objektId: "t1", copies: null });
    const { items } = chooseGives([{ slug: "204z", items: [unnumbered, item("204z", 4)] }]);
    expect(ids(items)).toEqual(["204z-4"]);
  });

  test("stops at the side limit and counts every eligible match", () => {
    const { items, matched } = chooseGives(
      Array.from({ length: OFFER_SIDE_LIMIT + 10 }, (_, n) => ({
        slug: `c${n}`,
        items: [item(`c${n}`, n + 1)],
      })),
    );
    expect(items).toHaveLength(OFFER_SIDE_LIMIT);
    expect(matched).toBe(OFFER_SIDE_LIMIT + 10);
  });

  test("keeps the order the matches came in", () => {
    const { items } = chooseGives([
      { slug: "b", items: [item("b", 1)] },
      { slug: "a", items: [item("a", 1)] },
      { slug: "c", items: [item("c", 1)] },
    ]);
    expect(items.map((i) => i.collectionSlug)).toEqual(["b", "a", "c"]);
  });

  test("a slug with nothing eligible drops out and isn't counted", () => {
    const { items, matched } = chooseGives([
      { slug: "a", items: [item("a", 1, { reserved: true })] },
      { slug: "b", items: [] },
      { slug: "c", items: [item("c", 2)] },
    ]);
    expect(ids(items)).toEqual(["c-2"]);
    expect(matched).toBe(1);
  });
});

describe("postSides", () => {
  const row = (id: number, listType: "have" | "sale" | "want") => ({
    id,
    name: `list${id}`,
    listType,
  });

  test("a pair: its have list offers, its want list takes, named by the have list", () => {
    const sides = postSides([row(2, "want"), row(1, "have")]);
    expect([...sides.offerIds]).toEqual([1]);
    expect([...sides.wantIds]).toEqual([2]);
    expect(sides.name).toBe("list1");
  });

  test("a WTB post: its want list takes, named by it", () => {
    const sides = postSides([row(3, "want")]);
    expect([...sides.wantIds]).toEqual([3]);
    expect(sides.offerIds.size).toBe(0);
    expect(sides.name).toBe("list3");
  });
});

describe("matchesThrough", () => {
  const match = (slug: string, partnerListIds: number[], trade = true) => ({
    slug,
    myListIds: [9],
    partnerListIds,
    trade,
  });

  test("keeps swaps and sales alike, through the post's lists when it names them", () => {
    const matches = [match("a", [1]), match("b", [2]), match("c", [1], false)];
    expect(matchesThrough(matches, undefined).map((m) => m.slug)).toEqual(["a", "b", "c"]);
    expect(matchesThrough(matches, new Set([1])).map((m) => m.slug)).toEqual(["a", "c"]);
    expect(matchesThrough(matches, new Set())).toEqual([]);
  });
});

describe("fillMatches", () => {
  const mine = { 1: 1, 2: 1, 3: 3, 4: 3 };
  const swap = (slug: string, my: number[], partner: number[], swapMy = my) => ({
    slug,
    myListIds: my,
    partnerListIds: partner,
    trade: true,
    swapMyListIds: swapMy,
    swapPartnerListIds: partner,
  });
  const sale = (slug: string, my: number[], partner: number[]) => ({
    slug,
    myListIds: my,
    partnerListIds: partner,
    trade: false,
    swapMyListIds: [],
    swapPartnerListIds: [],
  });
  type M = ReturnType<typeof swap>;
  const asRows = (keys: Record<number, number>): PostOf =>
    Object.fromEntries(Object.entries(keys).map(([id, key]) => [id, [key]]));
  const person = (
    theyHaveIWant: M[],
    iHaveTheyWant: M[],
    theirs: Record<number, number>,
    posts?: MatchPosts,
  ) => {
    const leads = Object.fromEntries(
      [...Object.values(mine), ...Object.values(theirs)].map((key) => [key, key]),
    );
    const matched = {
      theyHaveIWant,
      iHaveTheyWant,
      posts: posts ?? { mine: asRows(mine), theirs: asRows(theirs), leads },
    };
    return { matched, counts: matchCounts(matched) };
  };
  const slugs = (matches: M[]) => matches.map((match) => match.slug);
  const post = (offerIds: number[], wantIds: number[]) => ({
    offerIds: new Set(offerIds),
    wantIds: new Set(wantIds),
  });

  const junP = person(
    [
      swap("302z", [4], [10]),
      swap("dco1", [2], [10]),
      swap("dco2", [2], [10]),
      swap("dco3", [2], [10]),
    ],
    [swap("205z", [3, 1], [11], [3])],
    { 10: 10, 11: 10 },
  );

  test("a Can swap person: only the pair, each match cut to the pair's lists", () => {
    const { get, give } = fillMatches(junP.matched, junP.counts.swapPair);
    expect(slugs(get)).toEqual(["302z"]);
    expect(slugs(give)).toEqual(["205z"]);
    expect(give[0]!.myListIds).toEqual([3]);
    expect(get).toHaveLength(junP.counts.swapTheyHave);
  });

  test("both ways across posts: the bigger side only", () => {
    const mina = person(
      [swap("dco1", [2], [20]), swap("dco2", [2], [20])],
      [swap("205z", [3], [21])],
      { 20: 20, 21: 20 },
    );
    expect(mina.counts.swapPair).toBeNull();
    const { get, give } = fillMatches(mina.matched, mina.counts.swapPair);
    expect(slugs(get)).toEqual(["dco1", "dco2"]);
    expect(give).toEqual([]);
  });

  test("sales only: the bigger side, You give when it has more", () => {
    const seller = person([sale("a", [2], [30])], [sale("x", [1], [31]), sale("y", [1], [31])], {});
    const { get, give } = fillMatches(seller.matched, seller.counts.swapPair);
    expect(get).toEqual([]);
    expect(slugs(give)).toEqual(["x", "y"]);
  });

  test("a tie fills You get", () => {
    const tie = person(
      [sale("a", [2], [30]), sale("b", [2], [30])],
      [sale("x", [1], [31]), sale("y", [1], [31])],
      {},
    );
    const { get, give } = fillMatches(tie.matched, tie.counts.swapPair);
    expect(slugs(get)).toEqual(["a", "b"]);
    expect(give).toEqual([]);
  });

  const rin = person(
    [
      swap("a", [4], [30]),
      swap("b", [4], [30]),
      swap("c", [4], [30]),
      swap("s1", [4], [32]),
      swap("s2", [4], [32]),
    ],
    [swap("x", [3], [31]), swap("y", [3], [31]), swap("z", [3], [31]), swap("w", [1], [31])],
    { 30: 30, 31: 30 },
  );

  test("the post that is the person's half of the pair: the pair's matches", () => {
    expect(rin.counts.swap).toBe(3);
    const { get, give } = fillMatches(rin.matched, rin.counts.swapPair, post([30], [31]));
    expect(slugs(get)).toEqual(["a", "b", "c"]);
    expect(slugs(give)).toEqual(["x", "y", "z"]);
  });

  test("from the row: the pair only, each match cut to the person's lists in it", () => {
    const both = person(
      [swap("a", [4], [30, 32]), swap("s1", [4], [32])],
      [swap("x", [3], [31]), swap("w", [1], [31])],
      { 30: 30, 31: 30 },
    );
    const { get, give } = fillMatches(both.matched, both.counts.swapPair);
    expect(slugs(get)).toEqual(["a"]);
    expect(get[0]!.partnerListIds).toEqual([30]);
    expect(slugs(give)).toEqual(["x"]);
  });

  test("another post of a Can swap person: its own matches, bigger side", () => {
    const { get, give } = fillMatches(rin.matched, rin.counts.swapPair, post([32], []));
    expect(slugs(get)).toEqual(["s1", "s2"]);
    expect(give).toEqual([]);
  });

  test("a WTB post: You give only", () => {
    const junK = person(
      [swap("p", [4], [50])],
      [swap("q", [3], [51]), swap("h1", [1], [40]), swap("h2", [1], [40])],
      { 50: 50, 51: 50 },
    );
    expect(junK.counts.swap).toBe(1);
    const { get, give } = fillMatches(junK.matched, junK.counts.swapPair, post([], [40]));
    expect(get).toEqual([]);
    expect(slugs(give)).toEqual(["h1", "h2"]);
  });
});

describe("itemsOnLists", () => {
  const entry = (
    listId: number,
    objektId: string | null,
    hideSerial = false,
    ratio: number | null = null,
  ): PartnerEntry => ({
    listId,
    listSlug: `l${listId}`,
    collectionSlug: "302z",
    objektId,
    hideSerial,
    ratio,
  });
  const lists = (...ids: number[]) => new Set(ids);

  test("an any copy from a list that hides serials lands on its entry naming one", () => {
    const items = [item("302z", null, { listSlug: "l1" })];
    expect(itemsOnLists(items, [entry(1, "302z-7", true)], "302z", lists(1))).toEqual([
      { ...items[0]!, listSlug: "l1" },
    ]);
  });

  test("a copy read from another list lands on the match's list offering it", () => {
    const items = [item("302z", 7, { listSlug: "sell" })];
    expect(itemsOnLists(items, [entry(2, "302z-7")], "302z", lists(2))[0]?.listSlug).toBe("l2");
  });

  test("a whole entry takes any copy and every serial", () => {
    const items = [item("302z", null), item("302z", 7)];
    expect(itemsOnLists(items, [entry(2, null)], "302z", lists(2))).toHaveLength(2);
  });

  test("a specific copy never lands on a list that hides serials", () => {
    const items = [item("302z", 7)];
    expect(itemsOnLists(items, [entry(1, null, true)], "302z", lists(1))).toEqual([]);
  });

  test("a copy carries the ratio of the entry it lands on, and none from another list", () => {
    const items = [item("302z", 7, { listSlug: "sell", ratio: 4 })];
    expect(itemsOnLists(items, [entry(2, null, false, 2)], "302z", lists(2))[0]?.ratio).toBe(2);
    expect(itemsOnLists(items, [entry(2, null)], "302z", lists(2))[0]).not.toHaveProperty("ratio");
  });

  test("on a post with a ratio, an own 1 is carried and one that follows carries none", () => {
    const entries = [entry(2, "302z-7", false, 1), entry(2, "302z-8")];
    const [own, follows] = itemsOnLists(
      [item("302z", 7), item("302z", 8)],
      entries,
      "302z",
      lists(2),
    );
    expect(own?.ratio).toBe(1);
    expect(follows).not.toHaveProperty("ratio");
  });

  test("an any copy carries no ratio: the builder reads what its copies ask from the post", () => {
    for (const asks of [{ ratio: 2 }, { ratioVaries: true as const }]) {
      const [any] = itemsOnLists(
        [item("302z", null, { listSlug: "l2", ...asks })],
        [entry(2, null, false, 3)],
        "302z",
        lists(2),
      );
      expect(any).not.toHaveProperty("ratio");
      expect(any).not.toHaveProperty("ratioVaries");
    }
  });

  test("entries outside the lists or the slug are passed over", () => {
    const items = [item("302z", 7), item("204z", 7)];
    expect(itemsOnLists(items, [entry(1, null)], "302z", lists(2))).toEqual([]);
  });
});

describe("which copy a match adds", () => {
  const entry = (
    listId: number,
    listSlug: string,
    slug: string,
    objektId: string | null,
    hideSerial = false,
  ): PartnerEntry => ({
    listId,
    listSlug,
    collectionSlug: slug,
    objektId,
    hideSerial,
    ratio: null,
  });
  const copyOf = (
    items: CandidateItem[],
    entries: PartnerEntry[],
    slug: string,
    listIds: number[],
  ) =>
    chooseSets(
      [
        {
          slug,
          items: itemsOnLists(items, entries, slug, new Set(listIds)),
          lists: new Set(entries.map((e) => e.listSlug)),
        },
      ],
      [],
    ).items;
  const shownOnly = { hidden: 0 };

  test("serials named on a list beat the any item that stands beside them", () => {
    const items = [
      item("302z", null, { listSlug: "doubles", copies: 2, ...shownOnly }),
      item("302z", 140, { listSlug: "doubles" }),
      item("302z", 88, { listSlug: "doubles" }),
    ];
    const entries = [
      entry(1, "doubles", "302z", "302z-88"),
      entry(1, "doubles", "302z", "302z-140"),
    ];
    expect(ids(copyOf(items, entries, "302z", [1]))).toEqual(["302z-88"]);
  });

  describe("a collection with shown and hidden copies", () => {
    const items = [
      item("204z", null, { listSlug: "quiet haves", copies: 4, hidden: 2 }),
      item("204z", 615, { listSlug: "spares" }),
      item("204z", 1077, { listSlug: "spares" }),
    ];
    const entries = [
      entry(1, "spares", "204z", "204z-615"),
      entry(1, "spares", "204z", "204z-1077"),
      entry(2, "quiet haves", "204z", "204z-1", true),
      entry(2, "quiet haves", "204z", "204z-2", true),
    ];

    test("a match through the list that names serials adds the lowest of them", () => {
      expect(ids(copyOf(items, entries, "204z", [1]))).toEqual(["204z-615"]);
    });

    test("a match through the list that hides serials adds any serial", () => {
      expect(ids(copyOf(items, entries, "204z", [2]))).toEqual([null]);
    });
  });

  test("a whole-collection entry still adds any serial", () => {
    const items = [item("302z", null, { copies: 2, bySerial: true, hidden: 0 }), item("302z", 88)];
    expect(ids(copyOf(items, [entry(1, "doubles", "302z", null)], "302z", [1]))).toEqual([null]);
  });
});

describe("nearGroups", () => {
  const none = new Set<string>();
  const index = new Map([
    ["a", [7]],
    ["b", [8]],
  ]);

  test("a want list's near matches go under You give, any other's under You get", () => {
    const groups = nearGroups(
      [
        { listId: 1, role: "want", verb: "sell", slugs: ["a"], index },
        { listId: 2, role: "sale", verb: "buy", slugs: ["b"], index },
      ],
      { give: none, get: none },
    );
    expect(groups.map((group) => [group.side, group.verb, group.matches[0]?.myListIds])).toEqual([
      ["give", "sell", [7]],
      ["get", "buy", [8]],
    ]);
  });

  test("a collection already added as a match on that side is left out", () => {
    const groups = nearGroups(
      [{ listId: 1, role: "want", verb: "sell", slugs: ["a", "b"], index }],
      {
        give: new Set(["a"]),
        get: none,
      },
    );
    expect(groups[0]?.matches.map((match) => match.slug)).toEqual(["b"]);
  });

  test("near on two of their lists is one entry carrying both", () => {
    const groups = nearGroups(
      [
        { listId: 1, role: "have", verb: "swap", slugs: ["a"], index },
        { listId: 2, role: "have", verb: "swap", slugs: ["a"], index },
      ],
      { give: none, get: none },
    );
    expect(groups).toHaveLength(1);
    expect(groups[0]?.matches).toEqual([
      { slug: "a", myListIds: [7], partnerListIds: [1, 2], trade: true },
    ]);
  });

  test("nothing left, no group", () => {
    expect(
      nearGroups([{ listId: 1, role: "want", verb: "sell", slugs: ["a"], index }], {
        give: new Set(["a"]),
        get: none,
      }),
    ).toEqual([]);
  });
});

describe("fillMatches over rows", () => {
  const swap = (slug: string, my: number[], partner: number[]) => ({
    slug,
    myListIds: my,
    partnerListIds: partner,
    trade: true,
    swapMyListIds: my,
    swapPartnerListIds: partner,
  });

  test("a have list in two of their posts: only the best row's lists", () => {
    const matched = {
      theyHaveIWant: [swap("a", [4], [10]), swap("b", [4], [10])],
      iHaveTheyWant: [swap("x", [3], [11]), swap("y", [3], [12]), swap("z", [3], [12])],
      posts: {
        mine: { 3: [3], 4: [3] },
        theirs: { 10: [100, 101], 11: [100], 12: [101] },
        leads: { 3: 3, 100: 10, 101: 10 },
      },
    };
    const counts = matchCounts(matched);
    expect(counts.swapPair).toEqual({ myListIds: [3, 4], theirPostId: 101 });
    const { get, give } = fillMatches(matched, counts.swapPair);
    expect(counts.swap).toBe(2);
    expect(get.map((match) => match.partnerListIds)).toEqual([[10], [10]]);
    expect(give.map((match) => [match.slug, match.partnerListIds])).toEqual([
      ["y", [12]],
      ["z", [12]],
    ]);
  });

  test("a list is asked only of a list that fits it", () => {
    const wants = {
      ...swap("a", [4, 5], [10, 13]),
      swapPairs: [
        { mine: [4], theirs: [10] },
        { mine: [5], theirs: [13] },
      ],
    };
    const matched = {
      theyHaveIWant: [wants],
      iHaveTheyWant: [swap("x", [3], [12])],
      posts: {
        mine: { 3: [3], 4: [3], 5: [5] },
        theirs: { 10: [101], 12: [101], 13: [101] },
        leads: { 3: 3, 5: 5, 101: 10 },
      },
    };
    const { get } = fillMatches(matched, matchCounts(matched).swapPair);
    expect(get).toMatchObject([{ myListIds: [4], partnerListIds: [10] }]);
  });

  test("opened from the pair's post, named by its lead list while swapPair names its row", () => {
    const matched = {
      theyHaveIWant: [swap("a", [4], [10]), swap("b", [4], [10])],
      iHaveTheyWant: [swap("y", [3], [12]), swap("z", [3], [12])],
      posts: {
        mine: { 3: [3], 4: [3] },
        theirs: { 10: [101], 12: [101] },
        leads: { 3: 3, 101: 10 },
      },
    };
    const counts = matchCounts(matched);
    expect(counts.swapPair?.theirPostId).toBe(101);
    const pairPost = { offerIds: new Set([10]), wantIds: new Set([12]) };
    const { get, give } = fillMatches(matched, counts.swapPair, pairPost);
    expect(get.map((match) => match.slug)).toEqual(["a", "b"]);
    expect(give.map((match) => match.slug)).toEqual(["y", "z"]);
  });
});

describe("chooseSets", () => {
  const set = (id: number, slugs: string[], over: Partial<PartnerSet> = {}): PartnerSet => ({
    id,
    listSlug: "spares",
    size: slugs.length,
    price: null,
    asks: null,
    ownRatioSum: slugs.length,
    open: true,
    items: slugs.map((slug) => item(slug, id, { listSlug: "spares" })),
    ...over,
  });
  const match = (slug: string, items: CandidateItem[] = [], lists = ["spares"]) => ({
    slug,
    items,
    lists: new Set(lists),
  });
  const chosen = (...args: Parameters<typeof chooseSets>) => {
    const { items, sets, matched, leftOut } = chooseSets(...args);
    return { items: ids(items), sets: sets.map(({ id }) => id), matched, leftOut };
  };
  const names = (prefix: string, n: number) => Array.from({ length: n }, (_, i) => `${prefix}${i}`);

  test("a loose copy wins over a set", () => {
    expect(chosen([match("a", [item("a", 5)])], [set(1, ["a", "b"])])).toEqual({
      items: ["a-5"],
      sets: [],
      matched: 1,
      leftOut: 0,
    });
  });

  test("one found only in a set takes the whole set", () => {
    expect(chosen([match("a")], [set(1, ["a", "b"])])).toEqual({
      items: [],
      sets: [1],
      matched: 1,
      leftOut: 0,
    });
  });

  test("a loose copy that can't be sent is no loose copy", () => {
    const reserved = item("a", 5, { reserved: true });
    expect(chosen([match("a", [reserved])], [set(1, ["a", "b"])]).sets).toEqual([1]);
  });

  test("two matches in one set take it once", () => {
    expect(chosen([match("a"), match("b")], [set(1, ["a", "b"])])).toEqual({
      items: [],
      sets: [1],
      matched: 2,
      leftOut: 0,
    });
  });

  test("of two sets that hold it the lowest id wins", () => {
    expect(chosen([match("a")], [set(2, ["a", "b"]), set(1, ["a", "c"])]).sets).toEqual([1]);
  });

  test("the first set that can't be asked for is passed over", () => {
    const sets = [set(1, ["a", "b"], { open: false }), set(2, ["a", "c"])];
    expect(chosen([match("a")], sets).sets).toEqual([2]);
    expect(chosen([match("a")], sets.slice(0, 1))).toEqual({
      items: [],
      sets: [],
      matched: 0,
      leftOut: 0,
    });
  });

  test("a set with no room is left out, and a smaller one after it still fits", () => {
    const loose = names("x", OFFER_SIDE_LIMIT - 2).map((slug) => match(slug, [item(slug, 1)]));
    const sets = [set(1, ["a", "b", "c"]), set(2, ["d", "e"])];
    const { items, ...rest } = chosen([...loose, match("a"), match("d")], sets);
    expect(items).toHaveLength(198);
    expect(rest).toEqual({ sets: [2], matched: 200, leftOut: 1 });
  });

  test("40 matches in 40 sets of 10: 20 sets fit and 20 matches don't", () => {
    const slugs = names("m", 40);
    const sets = slugs.map((slug, i) => set(i + 1, [slug, ...names(`${slug}-`, 9)]));
    const result = chooseSets(
      slugs.map((slug) => match(slug)),
      sets,
    );
    expect(result.sets).toHaveLength(20);
    expect(result).toMatchObject({ matched: 40, leftOut: 20 });
  });

  test("a copy loose on doubles and in a set on spares: an offer on spares takes the set", () => {
    const offered: PartnerEntry[] = [
      {
        listId: 1,
        listSlug: "doubles",
        collectionSlug: "a",
        objektId: "a-5",
        hideSerial: false,
        ratio: null,
      },
    ];
    const theirs = [item("a", 5)];
    const on = (listId: number, listSlug: string) =>
      chosen(
        [match("a", itemsOnLists(theirs, offered, "a", new Set([listId])), [listSlug])],
        [set(1, ["a", "b"])],
      );
    expect(on(2, "spares")).toMatchObject({ items: [], sets: [1] });
    expect(on(1, "doubles")).toMatchObject({ items: ["a-5"], sets: [] });
  });

  test("a set on a list the match does not allow is not taken", () => {
    expect(chosen([match("a", [], ["doubles"])], [set(1, ["a", "b"])])).toEqual({
      items: [],
      sets: [],
      matched: 0,
      leftOut: 0,
    });
  });

  test("a loose pick goes when a taken set brings its collection, before or after it", () => {
    const loose = match("a", [item("a", 5)]);
    const only = { items: [], sets: [1], matched: 2, leftOut: 0 };
    expect(chosen([loose, match("b")], [set(1, ["a", "b"])])).toEqual(only);
    expect(chosen([match("b"), loose], [set(1, ["a", "b"])])).toEqual(only);
  });

  test("with no set it stops at the side limit and counts every match", () => {
    const matches = names("x", OFFER_SIDE_LIMIT + 10).map((slug) => match(slug, [item(slug, 1)]));
    const { items, ...rest } = chosen(matches, []);
    expect(items).toHaveLength(OFFER_SIDE_LIMIT);
    expect(rest).toEqual({ sets: [], matched: OFFER_SIDE_LIMIT + 10, leftOut: 10 });
  });

  describe("which copy it asks for", () => {
    const asked = (...items: CandidateItem[]) => chooseSets([match("a", items)], []).items;

    test("any copy over a serial", () => {
      expect(ids(asked(item("a", 88), item("a", null)))).toEqual([null]);
    });

    test("a numbered copy over one with no serial", () => {
      const unnumbered = item("a", null, { objektId: "t1", copies: null });
      expect(ids(asked(unnumbered, item("a", 88)))).toEqual(["a-88"]);
    });

    test("the lowest serial", () => {
      expect(ids(asked(item("a", 140), item("a", 88)))).toEqual(["a-88"]);
    });

    test("never one that can't be sent", () => {
      const stuck = item("a", 1, { transferable: false });
      expect(ids(asked(stuck, item("a", 2, { reserved: true })))).toEqual([]);
    });
  });
});

describe("an exact want", () => {
  const SLUG = "jiwoo-107z";
  const rs = askedKeys({ wants: [{ listId: 1, key: `${SLUG}#reprint` }] }, [1]);
  const original = item(SLUG, 12);
  const reprint = item(SLUG, 1270);
  const any = item(SLUG, null);
  const versions = (all: "reprint" | null): CopyVersions => ({
    byId: new Map([
      [original.objektId!, "original"],
      [reprint.objektId!, "reprint"],
    ]),
    bySlug: new Map([[SLUG, all]]),
  });
  const filled = (items: CandidateItem[], all: "reprint" | null) =>
    chooseSets(
      [{ slug: SLUG, ...fittingItems(items, rs, versions(all)), lists: new Set(["doubles"]) }],
      [],
    );

  test("hidden serials over both versions add nothing and count as left out", () => {
    expect(commonVersion(["original", "reprint"])).toBeNull();
    expect(filled([any], null)).toMatchObject({ items: [], matched: 1, leftOut: 1 });
  });

  test("hidden serials over reprints only add the ask for any copy", () => {
    expect(ids(filled([any], commonVersion(["reprint", "reprint"]) as "reprint").items)).toEqual([
      null,
    ]);
  });

  test("shown serials ask for the reprint, not the lower serial", () => {
    expect(ids(filled([original, reprint], null).items)).toEqual([reprint.objektId]);
    expect(ids(filled([any, original, reprint], null).items)).toEqual([reprint.objektId]);
  });

  test("a set holding the wrong version is not added for it", () => {
    const set: PartnerSet = {
      id: 1,
      listSlug: "doubles",
      size: 1,
      price: null,
      asks: null,
      ownRatioSum: 1,
      open: true,
      items: [original],
    };
    const match = { slug: SLUG, items: [], lists: new Set(["doubles"]) };
    expect(chooseSets([{ ...match, setFits: () => false }], [set]).sets).toEqual([]);
    expect(chooseSets([{ ...match, setFits: () => true }], [set]).sets).toEqual([set]);
  });

  test("the lists a match is narrowed to decide", () => {
    const wants = [
      { listId: 1, key: `${SLUG}#reprint` },
      { listId: 2, key: SLUG },
    ];
    expect(fitsKeys(SLUG, "original", askedKeys({ wants }, [1]))).toBe(false);
    expect(fitsKeys(SLUG, "original", askedKeys({ wants }, [2]))).toBe(true);
    expect(askedKeys({}, [1])).toBeNull();
  });

  test("an ask for any copy fits one version only when every copy it brings is of it", () => {
    const fits = (version: "reprint" | null) =>
      fitsKeys(SLUG, versionOf(any, versions(version)), rs);
    expect([fits("reprint"), fits(null)]).toEqual([true, false]);
  });
});
