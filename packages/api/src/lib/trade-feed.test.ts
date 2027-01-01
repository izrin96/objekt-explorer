import { describe, expect, test } from "bun:test";

import { FEED_SETS, PREVIEW_LIMIT, SET_TILE_SLUGS, SOLO_PREVIEW_LIMIT } from "../schemas/trade";
import type { PostSays } from "../schemas/trade-ratio";
import {
  askedSideOf,
  firstSlug,
  assemblePost,
  fullSide,
  stackAsk,
  highestRatio,
  keepsVersion,
  listMatchesOf,
  previewSide,
  tradeableEntries,
  untradeableKey,
  ruleTiles,
  withSets,
} from "./trade-feed";
import { type FeedEntry, pairPosts, type TradeList } from "./trade-posts";
import {
  browseMode,
  nearFor,
  nearOf,
  pickerTags,
  matchesViewer,
  narrowViewer,
  type Viewer,
  ruleMatchesOf,
  ruleOnlyWant,
} from "./trade-viewer";

const NOW = new Date("2026-10-07T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 60 * 60 * 1000).toISOString();
const daysAgo = (d: number) => hoursAgo(d * 24);

const list = (over: Partial<TradeList> & Pick<TradeList, "id" | "listType">): TradeList => ({
  userId: "u1",
  linkedListId: null,
  matchSale: true,
  matchHave: true,
  takesSwaps: false,
  bumpedAt: daysAgo(1),
  updatedAt: daysAgo(1),
  ...over,
});

const entry = (id: number, slug: string, objektId: string | null = null): FeedEntry => ({
  id,
  slug,
  objektId,
});

const NO_FILTER = {
  slugs: null,
  slug: null,
  onlyMatches: false,
  version: null,
  asked: null,
} as const;

describe("ownership", () => {
  const untradeable = new Set([
    untradeableKey("u1", { objektId: "t2", slug: "s2" }),
    untradeableKey("u1", { objektId: null, slug: "c-gone" }),
  ]);

  test("sold and untransferable entries are hidden", () => {
    const shown = tradeableEntries(
      [entry(1, "s1", "t1"), entry(2, "s2", "t2"), entry(4, "c-held"), entry(5, "c-gone")],
      "u1",
      untradeable,
    );
    expect(shown.map((e) => e.id)).toEqual([1, 4]);
  });

  test("a failure belongs to its owner, and a token is not its collection", () => {
    expect(tradeableEntries([entry(2, "s2", "t2")], "u2", untradeable)).toHaveLength(1);
    expect(tradeableEntries([entry(6, "c-gone", "t9")], "u1", untradeable)).toHaveLength(1);
  });

  test("nothing left", () => {
    const [post] = pairPosts([list({ id: 1, listType: "have" })]);
    const sold = tradeableEntries([entry(1, "s2", "t2")], "u1", untradeable);
    expect(assemblePost(post!, () => sold, null, NO_FILTER)).toBeNull();
  });
});

describe("withSets", () => {
  const row = { id: 7, listId: 1, size: 3, price: 9, asks: null };
  const member = (id: number, setId: number | null = 7) => ({ ...entry(id, `s${id}`), setId });

  test("a whole set's entries carry it, and a loose one carries none", () => {
    const set = { id: 7, size: 3, price: 9, asks: null };
    expect(withSets([member(1), member(2), member(3), member(4, null)], [row])).toEqual([
      { ...entry(1, "s1"), set },
      { ...entry(2, "s2"), set },
      { ...entry(3, "s3"), set },
      entry(4, "s4"),
    ]);
  });

  test("a member the owner can't trade takes the whole set with it", () => {
    const members = [member(1), member(2), member(3), member(4, null)];
    const shown = tradeableEntries(
      members,
      "u1",
      new Set([untradeableKey("u1", { objektId: null, slug: "s2" })]),
    );
    expect(withSets(shown, [row])).toEqual([entry(4, "s4")]);
  });

  test("a set with no row, ungrouped since the entries were read, leaves them loose", () => {
    expect(withSets([member(1)], [])).toEqual([entry(1, "s1")]);
  });
});

describe("firstSlug", () => {
  test("the newest entry's collection, whatever the rings, skipping rule entries", () => {
    const entries = [entry(3, "older"), { ...entry(9, "ruled"), ruleId: 1 }, entry(7, "newest")];
    expect(firstSlug(entries)).toBe("newest");
    expect(firstSlug([])).toBeUndefined();
  });
});

describe("previewSide", () => {
  test("ringed first, then newest, with the rest counted", () => {
    const total = PREVIEW_LIMIT + 3;
    const entries = Array.from({ length: total }, (_, i) => entry(i + 1, `s${i + 1}`));
    const { items, more } = previewSide(entries, new Map([["s2", [1]]]));
    expect(items).toHaveLength(PREVIEW_LIMIT);
    expect(items.map((item) => item.entryId)).toEqual([
      2,
      ...Array.from({ length: PREVIEW_LIMIT - 1 }, (_, i) => total - i),
    ]);
    expect(items[0]?.ringed).toBe(true);
    expect("ringed" in items[1]!).toBe(false);
    expect(more).toBe(3);
  });

  test("a signed-out viewer gets no rings", () => {
    const { items } = previewSide([entry(1, "s1")], null);
    expect("ringed" in items[0]!).toBe(false);
  });

  test("copies of a collection stack under their newest, counted by collection", () => {
    const entries = [
      entry(1, "a"),
      entry(5, "a"),
      entry(3, "a"),
      ...Array.from({ length: PREVIEW_LIMIT }, (_, i) => entry(10 + i, `s${i}`)),
    ];
    const { items, more, copyCount } = previewSide(entries, new Map([["a", [1]]]));
    expect(items[0]).toMatchObject({ entryId: 5, slug: "a", qty: 3, ringed: true });
    expect(items).toHaveLength(PREVIEW_LIMIT);
    expect(items.filter((item) => item.slug === "a")).toHaveLength(1);
    expect(more).toBe(1);
    expect(copyCount).toBe(PREVIEW_LIMIT + 3);
  });
});

describe("assemblePost", () => {
  const [pair] = pairPosts([
    list({ id: 1, listType: "have", linkedListId: 2 }),
    list({ id: 2, listType: "want" }),
  ]);
  const entries: Record<number, FeedEntry[]> = {
    1: [entry(10, "offer-a"), entry(11, "offer-b")],
    2: [entry(20, "want-a"), entry(21, "want-b"), entry(22, "want-c")],
  };
  const of = (id: number) => entries[id] ?? [];
  const have = new Map([
    ["want-a", [7]],
    ["want-c", [7, 8]],
  ]);
  const want = new Map([["offer-b", [9]]]);
  const nothing = new Map<string, number[]>();
  const viewer = {
    have,
    want,
    tradeHave: have,
    saleHave: nothing,
    tradeWant: want,
    saleWant: want,
  };

  test("counts, rings and the viewer's lists they came from", () => {
    const post = assemblePost(pair!, of, viewer, NO_FILTER);
    expect(post?.match).toEqual({ youHave: 2, youWant: 1, haveListIds: [7, 8], wantListIds: [9] });
    const want = post?.sides.find((side) => side.role === "want");
    expect(want?.items.filter((item) => item.ringed).map((item) => item.slug)).toEqual([
      "want-c",
      "want-a",
    ]);
  });

  test("nothing listed counts nothing", () => {
    const empty = {
      have: nothing,
      want: nothing,
      tradeHave: nothing,
      saleHave: nothing,
      tradeWant: nothing,
      saleWant: nothing,
    };
    const post = assemblePost(pair!, of, empty, NO_FILTER);
    expect(post?.match).toEqual({ youHave: 0, youWant: 0, haveListIds: [], wantListIds: [] });
  });

  test("signed out has no match", () => {
    expect(assemblePost(pair!, of, null, NO_FILTER)?.match).toBeUndefined();
  });

  test("a one-sided post sends more of its side than a pair sends of each", () => {
    const many = (base: number) =>
      Array.from({ length: SOLO_PREVIEW_LIMIT + 5 }, (_, i) => entry(base + i, `s${base + i}`));
    const [solo] = pairPosts([list({ id: 3, listType: "sale" })]);
    const soloSide = assemblePost(solo!, () => many(100), null, NO_FILTER)?.sides[0];
    expect(soloSide?.items).toHaveLength(SOLO_PREVIEW_LIMIT);
    expect(soloSide?.more).toBe(5);
    const sides = assemblePost(pair!, (id) => many(id * 100), null, NO_FILTER)?.sides;
    expect(sides?.map((side) => side.items.length)).toEqual([PREVIEW_LIMIT, PREVIEW_LIMIT]);
  });

  const sideOf = (post: ReturnType<typeof assemblePost>, role: string) =>
    post?.sides.find((side) => side.role === role);

  test("an unfiltered side has no others", () => {
    const post = assemblePost(pair!, of, null, NO_FILTER);
    expect(post?.sides.map((side) => side.others)).toEqual([0, 0]);
  });

  test("a facet narrows each side and counts the rest as others", () => {
    const post = assemblePost(pair!, of, null, {
      ...NO_FILTER,
      slugs: new Set(["offer-a", "want-b", "want-c"]),
    });
    expect(sideOf(post, "have")?.items.map((item) => item.slug)).toEqual(["offer-a"]);
    expect(sideOf(post, "have")?.others).toBe(1);
    expect(sideOf(post, "want")?.items.map((item) => item.slug)).toEqual(["want-c", "want-b"]);
    expect(sideOf(post, "want")?.others).toBe(1);
  });

  test("a slug narrows each side to that collection", () => {
    const post = assemblePost(pair!, of, null, { ...NO_FILTER, slug: "offer-a" });
    expect(sideOf(post, "have")?.items.map((item) => item.slug)).toEqual(["offer-a"]);
    expect(sideOf(post, "have")?.others).toBe(1);
    expect(sideOf(post, "want")).toMatchObject({ items: [], more: 0, others: 3 });
    expect(assemblePost(pair!, of, null, { ...NO_FILTER, slug: "other" })).toBeNull();
  });

  test("only matches shows ringed objekts alone", () => {
    const post = assemblePost(pair!, of, viewer, { ...NO_FILTER, onlyMatches: true });
    const have = sideOf(post, "have");
    expect(have?.items.map((item) => item.slug)).toEqual(["offer-b"]);
    expect(have?.items.every((item) => item.ringed)).toBe(true);
    expect(have?.others).toBe(1);
    const wanted = sideOf(post, "want");
    expect(wanted?.items.map((item) => item.slug)).toEqual(["want-c", "want-a"]);
    expect(wanted?.items.every((item) => item.ringed)).toBe(true);
    expect(wanted?.others).toBe(1);
  });

  test("only matches combines with a facet", () => {
    const post = assemblePost(pair!, of, viewer, {
      slugs: new Set(["want-a", "want-b"]),
      slug: null,
      onlyMatches: true,
      version: null,
      asked: null,
    });
    expect(sideOf(post, "want")?.items.map((item) => item.slug)).toEqual(["want-a"]);
    expect(sideOf(post, "want")?.others).toBe(2);
    expect(sideOf(post, "have")).toMatchObject({ items: [], others: 2 });
  });

  test("a side counts its collections whole, copies as one", () => {
    const copies: Record<number, FeedEntry[]> = {
      1: [entry(10, "offer-a"), entry(11, "offer-b"), entry(12, "offer-b")],
      2: [entry(20, "want-a")],
    };
    const post = assemblePost(pair!, (id) => copies[id] ?? [], viewer, {
      ...NO_FILTER,
      onlyMatches: true,
    });
    expect(sideOf(post, "have")).toMatchObject({ copyCount: 2, others: 1, collectionCount: 2 });
  });

  describe("the total of a list with rules", () => {
    const ruled = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ ...entry(100 + i, `rule-${i}`), ruleId: 5 }));
    const wantSide = (wanted: FeedEntry[]) =>
      sideOf(
        assemblePost(pair!, (id) => (id === 2 ? wanted : []), viewer, {
          ...NO_FILTER,
          slug: "rule-0",
        }),
        "want",
      );

    test("a rule and one objekt add up", () => {
      expect(wantSide([entry(20, "want-a"), ...ruled(2711)])?.collectionCount).toBe(2712);
    });

    test("an objekt the rule also wants counts once", () => {
      expect(wantSide([entry(20, "rule-1"), ...ruled(2711)])?.collectionCount).toBe(2711);
    });

    test("no rules", () => {
      const held = Array.from({ length: 77 }, (_, i) => entry(i + 1, `have-${i}`));
      const post = assemblePost(pair!, (id) => (id === 1 ? held : []), viewer, NO_FILTER);
      expect(sideOf(post, "have")?.collectionCount).toBe(77);
    });
  });

  test("`allCount` is what the side's sheet lists, rules left out", () => {
    const set = { id: 7, size: 2, price: null, asks: null };
    const held = [
      entry(1, "have-a"),
      entry(2, "have-a"),
      entry(3, "have-b"),
      { ...entry(4, "have-c"), set },
      { ...entry(5, "have-d"), set },
      { ...entry(6, "have-e"), ruleId: 5 },
    ];
    const post = assemblePost(pair!, (id) => (id === 1 ? held : []), viewer, NO_FILTER);
    const full = fullSide("have", list({ id: 1, listType: "have" }), held, viewer);
    expect(sideOf(post, "have")?.allCount).toBe(3);
    expect(full.items.length + full.more + (full.sets?.length ?? 0)).toBe(3);
  });

  test("`allCount` counts each version of a want, whatever the filters keep", () => {
    const wanted = [
      { ...entry(1, "want-a"), version: "original" as const },
      { ...entry(2, "want-a"), version: "reprint" as const },
      entry(3, "want-b"),
    ];
    const post = assemblePost(pair!, (id) => (id === 2 ? wanted : []), viewer, {
      ...NO_FILTER,
      slugs: new Set(["want-a"]),
    });
    const full = fullSide("want", list({ id: 2, listType: "want" }), wanted, viewer);
    expect(sideOf(post, "want")).toMatchObject({ shownCount: 2, allCount: 3, hasRules: false });
    expect(full.items.length + full.more).toBe(3);
  });

  test("a rule the filters leave out is still the side's, and on its sheet", () => {
    const wanted = [
      entry(1, "want-a"),
      { ...entry(2, "rule-a"), ruleId: 5 },
      { ...entry(3, "rule-b"), ruleId: 6 },
    ];
    const post = assemblePost(pair!, (id) => (id === 2 ? wanted : []), viewer, {
      ...NO_FILTER,
      slugs: new Set(["want-a", "rule-a"]),
    });
    expect(sideOf(post, "want")?.rules.map((rule) => rule.ruleId)).toEqual([5]);
    expect(sideOf(post, "want")).toMatchObject({ shownCount: 2, allCount: 1, hasRules: true });
    const want = list({ id: 2, listType: "want" });
    expect(fullSide("want", want, wanted, viewer).rules?.map((rule) => rule.ruleId)).toEqual([
      5, 6,
    ]);
    expect(fullSide("want", want, wanted, viewer, { offset: 1 }).rules).toBeUndefined();
  });

  test("a side with only rules and none kept still has them", () => {
    const ruled = [{ ...entry(1, "rule-a"), ruleId: 5 }];
    const post = assemblePost(pair!, (id) => (id === 2 ? ruled : [entry(2, "have-a")]), viewer, {
      ...NO_FILTER,
      slugs: new Set(["have-a"]),
    });
    expect(sideOf(post, "want")).toMatchObject({ copyCount: 0, allCount: 0, hasRules: true });
  });

  test("a one-way match keeps the empty side", () => {
    const oneWay = { ...viewer, want: nothing, tradeWant: nothing, saleWant: nothing };
    const post = assemblePost(pair!, of, oneWay, { ...NO_FILTER, onlyMatches: true });
    expect(sideOf(post, "have")).toMatchObject({ items: [], more: 0, others: 2 });
    expect(sideOf(post, "want")?.items).toHaveLength(2);
  });

  test("a post with nothing related on any side is dropped", () => {
    const filter = { ...NO_FILTER, slugs: new Set(["elsewhere"]) };
    expect(assemblePost(pair!, of, null, filter)).toBeNull();
    const none = {
      have: nothing,
      want: nothing,
      tradeHave: nothing,
      saleHave: nothing,
      tradeWant: nothing,
      saleWant: nothing,
    };
    expect(assemblePost(pair!, of, none, { ...NO_FILTER, onlyMatches: true })).toBeNull();
  });

  test("narrowing leaves the match counts on the whole post", () => {
    const post = assemblePost(pair!, of, viewer, { ...NO_FILTER, slugs: new Set(["want-a"]) });
    expect(post?.match).toEqual({ youHave: 2, youWant: 1, haveListIds: [7, 8], wantListIds: [9] });
  });

  const tradeOnly = {
    have,
    want,
    tradeHave: new Map([
      ["want-a", [7]],
      ["want-c", [7]],
    ]),
    saleHave: new Map([["want-c", [8]]]),
    tradeWant: want,
    saleWant: nothing,
  };

  test("a sale post does not match a want list that trades only", () => {
    const [sale] = pairPosts([list({ id: 3, listType: "sale" })]);
    const post = assemblePost(sale!, () => [entry(30, "offer-b")], tradeOnly, NO_FILTER);
    expect(post?.match).toEqual({ youHave: 0, youWant: 0, haveListIds: [], wantListIds: [] });
    expect(post?.sides[0]?.items.some((item) => item.ringed)).toBe(false);
  });

  test("a want list that trades only matches the viewer's have lists, not their sale lists", () => {
    const [tradeOnlyPair] = pairPosts([
      list({ id: 1, listType: "have", linkedListId: 2 }),
      list({ id: 2, listType: "want", matchSale: false }),
    ]);
    const post = assemblePost(tradeOnlyPair!, of, tradeOnly, NO_FILTER);
    expect(post?.match).toEqual({ youHave: 2, youWant: 1, haveListIds: [7], wantListIds: [9] });
  });
});

describe("Buying only rings", () => {
  const entries = [entry(1, "a"), entry(2, "b")];
  const none = new Map<string, number[]>();
  const viewer: Viewer = {
    have: new Map([
      ["a", [7]],
      ["b", [8]],
    ]),
    tradeHave: new Map([["a", [7]]]),
    saleHave: new Map([["b", [8]]]),
    want: new Map([
      ["a", [9]],
      ["b", [10]],
    ]),
    tradeWant: new Map([["a", [9]]]),
    saleWant: new Map([["b", [10]]]),
  };
  const ringed = (post: ReturnType<typeof pairPosts>[number]) =>
    assemblePost(post, () => entries, viewer, NO_FILTER)?.sides[0]?.items.filter(
      (item) => item.ringed,
    );

  test("a have post rings only against my want lists open to swaps", () => {
    const [post] = pairPosts([list({ id: 1, listType: "have" })]);
    expect(ringed(post!)?.map((item) => item.slug)).toEqual(["a"]);
  });

  test("a Buying only want post rings only against my sale lists", () => {
    const [post] = pairPosts([list({ id: 2, listType: "want", matchHave: false })]);
    expect(ringed(post!)?.map((item) => item.slug)).toEqual(["b"]);
  });

  test("a swaps-only want post rings only against my have lists", () => {
    const [post] = pairPosts([list({ id: 2, listType: "want", matchSale: false })]);
    expect(ringed(post!)?.map((item) => item.slug)).toEqual(["a"]);
  });

  test("a want post open to both rings against my have and sale lists", () => {
    const [post] = pairPosts([list({ id: 2, listType: "want" })]);
    expect(ringed(post!)?.map((item) => item.slug)).toEqual(["b", "a"]);
  });

  test("a sale post rings only against my want lists open to buying", () => {
    const [post] = pairPosts([list({ id: 3, listType: "sale" })]);
    expect(ringed(post!)?.map((item) => item.slug)).toEqual(["b"]);
  });

  test("a sale post open to swaps rings against all my want lists", () => {
    const [post] = pairPosts([list({ id: 3, listType: "sale", takesSwaps: true })]);
    expect(
      ringed(post!)
        ?.map((item) => item.slug)
        .toSorted(),
    ).toEqual(["a", "b"]);
  });

  test("a viewer with only a Buying only want list matches no have post", () => {
    const [post] = pairPosts([list({ id: 1, listType: "have" })]);
    const buyer: Viewer = { ...viewer, tradeWant: none };
    expect(assemblePost(post!, () => entries, buyer, NO_FILTER)?.match).toEqual({
      youHave: 0,
      youWant: 0,
      haveListIds: [],
      wantListIds: [],
    });
  });
});

describe("matchesViewer", () => {
  test("both zero is no match", () => {
    expect(matchesViewer({ youHave: 0, youWant: 0 })).toBe(false);
  });

  test("one side is enough", () => {
    expect(matchesViewer({ youHave: 2, youWant: 0 })).toBe(true);
    expect(matchesViewer({ youHave: 0, youWant: 1 })).toBe(true);
  });

  test("both sides", () => {
    expect(matchesViewer({ youHave: 3, youWant: 4 })).toBe(true);
  });

  test("signed out has no match", () => {
    expect(matchesViewer(undefined)).toBe(false);
  });
});

describe("browseMode", () => {
  test("absent is off, else the mode asked for", () => {
    expect(browseMode({})).toBe("off");
    expect(browseMode({ match: "mutual" })).toBe("mutual");
    expect(browseMode({ match: "any" })).toBe("any");
  });
});

describe("narrowViewer", () => {
  const viewer: Viewer = {
    have: new Map([
      ["a", [1, 2]],
      ["b", [3]],
    ]),
    tradeHave: new Map([["a", [1]]]),
    saleHave: new Map([
      ["a", [2]],
      ["b", [3]],
    ]),
    want: new Map([
      ["c", [10]],
      ["d", [11]],
    ]),
    tradeWant: new Map([["d", [11]]]),
    saleWant: new Map([["c", [10]]]),
  };

  test("a pair keeps both directions", () => {
    const narrowed = narrowViewer(viewer, { haveListIds: [1], wantListIds: [10] });
    expect([...narrowed.have]).toEqual([["a", [1]]]);
    expect([...narrowed.tradeHave]).toEqual([["a", [1]]]);
    expect([...narrowed.want]).toEqual([["c", [10]]]);
    expect([...narrowed.saleWant]).toEqual([["c", [10]]]);
    expect(narrowed.tradeWant.size).toBe(0);
    expect(narrowed.saleHave.size).toBe(0);
  });

  test("a lone have list empties want", () => {
    const narrowed = narrowViewer(viewer, { haveListIds: [1], wantListIds: [] });
    expect(narrowed.want.size).toBe(0);
    expect(narrowed.saleWant.size).toBe(0);
    expect(narrowed.have.size).toBe(1);
  });

  test("a sale list keeps only its own have entries", () => {
    const narrowed = narrowViewer(viewer, { haveListIds: [2], wantListIds: [] });
    expect([...narrowed.have]).toEqual([["a", [2]]]);
    expect(narrowed.tradeHave.size).toBe(0);
    expect([...narrowed.saleHave]).toEqual([["a", [2]]]);
  });
});

describe("ruleTiles", () => {
  test("one tile per rule, oldest first, counting the viewer's matches", () => {
    const entries = [
      { id: 1, slug: "a", objektId: null },
      { id: 2, slug: "b", objektId: null, ruleId: 9 },
      { id: 3, slug: "c", objektId: null, ruleId: 4 },
      { id: 4, slug: "d", objektId: null, ruleId: 9 },
    ];
    const index = new Map([
      ["b", [1]],
      ["d", [1]],
      ["a", [1]],
    ]);
    expect(ruleTiles(entries, index)).toEqual([
      { ruleId: 4, count: 1, total: 1, samples: ["c"], matched: 0, matchedSlugs: [] },
      { ruleId: 9, count: 2, total: 2, samples: ["d", "b"], matched: 2, matchedSlugs: ["b", "d"] },
    ]);
    expect(ruleTiles(entries, null)).toEqual([
      { ruleId: 4, count: 1, total: 1, samples: ["c"], matched: 0, matchedSlugs: [] },
      { ruleId: 9, count: 2, total: 2, samples: ["d", "b"], matched: 0, matchedSlugs: [] },
    ]);
  });

  test("the viewer's own leads the samples", () => {
    const entries = [
      { id: 1, slug: "a01-lynn-1z", objektId: null, ruleId: 9 },
      { id: 2, slug: "a01-nien-1z", objektId: null, ruleId: 9 },
    ];
    const index = new Map([["a01-lynn-1z", [1]]]);
    expect(ruleTiles(entries, index)[0]?.samples).toEqual(["a01-lynn-1z", "a01-nien-1z"]);
    expect(ruleTiles(entries, null)[0]?.samples).toEqual(["a01-nien-1z", "a01-lynn-1z"]);
  });

  test("a filter narrows the count and the samples, not the total", () => {
    const [post] = pairPosts([list({ id: 1, listType: "want" })]);
    const entries = [
      { id: 1, slug: "a01-lynn-1z", objektId: null, ruleId: 9 },
      { id: 2, slug: "a01-nien-1z", objektId: null, ruleId: 9 },
      { id: 3, slug: "a01-seoah-1z", objektId: null, ruleId: 9 },
    ];
    const tileOf = (slugs: ReadonlySet<string> | null) =>
      assemblePost(post!, () => entries, null, { ...NO_FILTER, slugs })?.sides[0]?.rules[0];
    expect(tileOf(null)).toMatchObject({ count: 3, total: 3 });
    expect(tileOf(new Set(["a01-lynn-1z"]))).toMatchObject({
      count: 1,
      total: 3,
      samples: ["a01-lynn-1z"],
    });
  });
});

describe("ruleMatchesOf", () => {
  const entry = (id: number, slug: string) => ({ id, slug, objektId: null });
  const ruleWant = new Map([
    ["lynn-366", [{ ruleId: 1, listId: 10 }]],
    ["kaede-118", [{ ruleId: 2, listId: 10 }]],
  ]);

  test("names each collection matched only through a rule, once, swap when a have list holds it", () => {
    const index = new Map([
      ["lynn-366", [10]],
      ["kaede-118", [10]],
      ["kotone-302", [10]],
    ]);
    expect(
      ruleMatchesOf(
        [
          { role: "sale", entries: [entry(1, "lynn-366")], index },
          { role: "have", entries: [entry(2, "lynn-366"), entry(3, "kotone-302")], index },
        ],
        ruleWant,
      ),
    ).toEqual([{ slug: "lynn-366", ruleId: 1, listId: 10, swap: true }]);
  });

  test("a side the viewer's lists can't match names nothing", () => {
    expect(
      ruleMatchesOf(
        [{ role: "have", entries: [entry(1, "kaede-118")], index: new Map() }],
        ruleWant,
      ),
    ).toEqual([]);
  });
});

describe("Sell or swap posts", () => {
  test("a sale list that takes swaps folds its want list into one WTS and WTT post", () => {
    const sale = list({ id: 1, listType: "sale", takesSwaps: true, linkedListId: 2 });
    const want = list({ id: 2, listType: "want", matchSale: false, linkedListId: 1 });
    const [post, ...rest] = pairPosts([sale, want]);
    expect(rest).toEqual([]);
    expect(post).toMatchObject({
      anchor: { id: 1 },
      sale: { id: 1 },
      want: { id: 2 },
      tags: ["wts", "wtt"],
    });
  });

  test("a Sell only sale list stays its own post", () => {
    const sale = list({ id: 1, listType: "sale", linkedListId: 2 });
    const want = list({ id: 2, listType: "want", matchSale: false, linkedListId: 1 });
    expect(pairPosts([sale, want]).map((post) => post.tags)).toEqual([["wts"], ["wtt"]]);
  });
});

describe("ruleMatchesOf names every list that matched", () => {
  test("two want lists want a slug through rules; each list names its own", () => {
    const ruleWant = new Map([
      [
        "x",
        [
          { ruleId: 1, listId: 10 },
          { ruleId: 2, listId: 20 },
        ],
      ],
    ]);
    const side = { role: "have" as const, entries: [{ id: 1, slug: "x", objektId: null }] };
    expect(ruleMatchesOf([{ ...side, index: new Map([["x", [10, 20]]]) }], ruleWant)).toEqual([
      { slug: "x", ruleId: 1, listId: 10, swap: true },
      { slug: "x", ruleId: 2, listId: 20, swap: true },
    ]);
  });
});

describe("ruleMatchesOf keys rule matches per list", () => {
  test("two rules on one list matching a slug give one entry", () => {
    const ruleWant = new Map([
      [
        "x",
        [
          { ruleId: 1, listId: 10 },
          { ruleId: 2, listId: 10 },
        ],
      ],
    ]);
    const side = { role: "have" as const, entries: [{ id: 1, slug: "x", objektId: null }] };
    expect(ruleMatchesOf([{ ...side, index: new Map([["x", [10]]]) }], ruleWant)).toEqual([
      { slug: "x", ruleId: 1, listId: 10, swap: true },
    ]);
  });
});

describe("ruleOnlyWant", () => {
  test("a slug wanted by hand, on the same list or another, is no rule's", () => {
    const rules = new Map([
      ["x", [{ ruleId: 1, listId: 10 }]],
      ["y", [{ ruleId: 2, listId: 10 }]],
    ]);
    expect(ruleOnlyWant(rules, new Map([["x", [10]]]))).toEqual(
      new Map([["y", [{ ruleId: 2, listId: 10 }]]]),
    );
  });
});

describe("narrowViewer works out rule-only wants within the compared lists", () => {
  const index = new Map<string, readonly number[]>();
  const viewer = {
    have: index,
    want: new Map([["x", [10, 20]]]),
    tradeHave: index,
    saleHave: index,
    tradeWant: new Map([["x", [10, 20]]]),
    saleWant: index,
    ruleRows: new Map([["x", [{ ruleId: 1, listId: 10 }]]]),
    handWant: new Map([["x", [20]]]),
    ruleWant: new Map(),
  };

  test("all lists: x is wanted by hand, so no rule names it", () => {
    expect(narrowViewer(viewer, { haveListIds: [], wantListIds: [10, 20] }).ruleWant).toEqual(
      new Map(),
    );
  });

  test("narrowing twice gives what narrowing once does", () => {
    const once = narrowViewer(viewer, { haveListIds: [], wantListIds: [10] });
    expect(narrowViewer(once, { haveListIds: [], wantListIds: [10] }).ruleWant).toEqual(
      once.ruleWant,
    );
  });

  test("a viewer without rule rows narrows its rule-only wants as before", () => {
    const { ruleRows: _r, handWant: _h, ...plain } = viewer;
    const withRules = { ...plain, ruleWant: new Map([["x", [{ ruleId: 1, listId: 10 }]]]) };
    expect(narrowViewer(withRules, { haveListIds: [], wantListIds: [20] }).ruleWant).toEqual(
      new Map(),
    );
  });

  test("comparing list 10 only: the hand entry on list 20 no longer hides its rule", () => {
    expect(narrowViewer(viewer, { haveListIds: [], wantListIds: [10] }).ruleWant).toEqual(
      new Map([["x", [{ ruleId: 1, listId: 10 }]]]),
    );
  });
});

describe("ruleMatchesOf picks the rule of the list that matched", () => {
  test("two rules on two lists want a slug; the compared one is named", () => {
    const ruleWant = new Map([
      [
        "x",
        [
          { ruleId: 1, listId: 10 },
          { ruleId: 2, listId: 20 },
        ],
      ],
    ]);
    const side = { role: "have" as const, entries: [{ id: 1, slug: "x", objektId: null }] };
    expect(ruleMatchesOf([{ ...side, index: new Map([["x", [20]]]) }], ruleWant)).toEqual([
      { slug: "x", ruleId: 2, listId: 20, swap: true },
    ]);
  });
});

describe("side order", () => {
  const roles = (lists: TradeList[]) => {
    const [post] = pairPosts(lists);
    return assemblePost(post!, (id) => [entry(id * 10, `s${id}`)], null, NO_FILTER)?.sides.map(
      (side) => side.role,
    );
  };

  test("what the poster gives comes before what they want", () => {
    expect(
      roles([
        list({ id: 2, listType: "want", linkedListId: 1 }),
        list({ id: 1, listType: "have", linkedListId: 2 }),
      ]),
    ).toEqual(["have", "want"]);
    expect(
      roles([
        list({ id: 2, listType: "want", linkedListId: 1 }),
        list({ id: 1, listType: "sale", linkedListId: 2, takesSwaps: true }),
      ]),
    ).toEqual(["sale", "want"]);
  });
});

describe("fullSide", () => {
  const none = new Map<string, number[]>();
  const viewer: Viewer = {
    have: none,
    tradeHave: none,
    saleHave: none,
    want: new Map([
      ["a", [9]],
      ["c", [9]],
      ["d", [10]],
    ]),
    tradeWant: new Map([
      ["a", [9]],
      ["c", [9]],
    ]),
    saleWant: new Map([["d", [10]]]),
  };
  const entries = [entry(1, "a"), entry(2, "b"), entry(3, "c"), entry(4, "c"), entry(5, "d")];
  const slugs = (side: ReturnType<typeof fullSide>) => side.items.map((item) => item.slug);

  test("lists every collection, ringed ones first, copies stacked", () => {
    const side = fullSide("have", list({ id: 1, listType: "have" }), entries, viewer);
    expect(slugs(side)).toEqual(["c", "a", "d", "b"]);
    expect(side.items.filter((item) => item.ringed).map((item) => item.slug)).toEqual(["c", "a"]);
    expect(side.items[0]).toMatchObject({ slug: "c", qty: 2 });
    expect(side).toMatchObject({ matched: 2, more: 0, copyCount: 5 });
  });

  test("rings by the side's role: a sale list that takes swaps rings every want list", () => {
    expect(fullSide("sale", list({ id: 1, listType: "sale" }), entries, viewer).matched).toBe(1);
    expect(
      fullSide("sale", list({ id: 1, listType: "sale", takesSwaps: true }), entries, viewer)
        .matched,
    ).toBe(3);
  });

  test("pages from an offset, counting every match on every page", () => {
    const have = list({ id: 1, listType: "have" });
    const first = fullSide("have", have, entries, viewer, { limit: 1 });
    expect(slugs(first)).toEqual(["c"]);
    expect(first.copyIds).toEqual([[3, 4]]);
    expect(first).toMatchObject({ more: 3, nextCursor: 1, matched: 2, copyCount: 5 });
    const middle = fullSide("have", have, entries, viewer, { offset: 1, limit: 2 });
    expect(slugs(middle)).toEqual(["a", "d"]);
    expect(middle).toMatchObject({ more: 1, nextCursor: 3, matched: 2 });
    const last = fullSide("have", have, entries, viewer, { offset: 3, limit: 2 });
    expect(slugs(last)).toEqual(["b"]);
    expect(last).toMatchObject({ more: 0, nextCursor: undefined });
    const past = fullSide("have", have, entries, viewer, { offset: 9 });
    expect(past).toMatchObject({ items: [], copyIds: [], more: 0, nextCursor: undefined });
  });

  test("leaves a rule's entries to its tile, and rings nothing signed out", () => {
    const side = fullSide(
      "want",
      list({ id: 1, listType: "want" }),
      [entry(1, "a"), { ...entry(2, "b"), ruleId: 5 }],
      null,
    );
    expect(slugs(side)).toEqual(["a"]);
    expect(side.matched).toBe(0);
  });
});
describe("stackAsk", () => {
  const ask = (id: number, price: number | null, isQyop = false, note: string | null = null) => ({
    id,
    price,
    isQyop,
    note,
  });

  test("a side that isn't a sale takes the note and no leftover price or QYOP", () => {
    const leftover = [
      { id: 1, price: 5, isQyop: false, note: "small dent" },
      { id: 2, price: null, isQyop: true, note: null },
    ];
    expect(stackAsk(leftover, false)).toEqual({ notes: ["small dent"] });
  });

  test("one price", () => {
    expect(stackAsk([ask(1, 10), ask(2, 10)], true)).toEqual({ price: { min: 10, max: 10 } });
  });

  test("a range, with QYOP copies flagged beside it", () => {
    expect(stackAsk([ask(1, 15), ask(2, null, true), ask(3, 10)], true)).toEqual({
      price: { min: 10, max: 15 },
      qyop: true,
    });
  });

  test("a QYOP copy's stored price counts for nothing", () => {
    expect(stackAsk([ask(1, 10), ask(2, 99, true)], true)).toEqual({
      price: { min: 10, max: 10 },
      qyop: true,
    });
    expect(stackAsk([ask(1, 99, true)], true)).toEqual({ qyop: true });
  });

  test("QYOP only, and nothing at all", () => {
    expect(stackAsk([ask(1, null, true)], true)).toEqual({ qyop: true });
    expect(stackAsk([ask(1, null)], true)).toEqual({});
  });

  test("distinct notes, trimmed, newest first, blanks left out", () => {
    expect(
      stackAsk([ask(1, 5, false, "nego"), ask(2, 5, false, " nego "), ask(3, 5, false, "  ")], true)
        .notes,
    ).toEqual(["nego"]);
    expect(stackAsk([ask(1, 5, false, "old"), ask(4, 5, false, "new")], true).notes).toEqual([
      "new",
      "old",
    ]);
  });
});

describe("listMatchesOf", () => {
  const none = new Map<string, number[]>();
  const viewer: Viewer = {
    have: new Map([
      ["x", [7]],
      ["y", [8]],
    ]),
    tradeHave: new Map([["x", [7]]]),
    saleHave: new Map([["y", [8]]]),
    want: new Map([
      ["a", [9]],
      ["b", [10]],
    ]),
    tradeWant: new Map([["a", [9]]]),
    saleWant: new Map([["b", [10]]]),
  };
  const entries = [entry(1, "a"), entry(2, "a"), entry(3, "b"), entry(4, "x"), entry(5, "y")];

  test("a have list matches the viewer's want lists open to swaps, once per collection", () => {
    expect(listMatchesOf("have", list({ id: 1, listType: "have" }), entries, viewer)).toEqual({
      slugs: ["a"],
      count: 1,
      rules: [],
      listIds: [9],
      near: { verb: "swap", slugs: ["b"], listIds: [10], listIdsOf: { b: [10] } },
    });
  });

  test("a sale list that takes swaps matches every want list", () => {
    const sale = list({ id: 1, listType: "sale", takesSwaps: true });
    expect(listMatchesOf("sale", sale, entries, viewer)).toEqual({
      slugs: ["a", "b"],
      count: 2,
      rules: [],
      listIds: [9, 10],
      near: null,
    });
  });

  test("a want list matches by its Open to", () => {
    const swaps = list({ id: 1, listType: "want", matchHave: true, matchSale: false });
    expect(listMatchesOf("want", swaps, entries, viewer).slugs).toEqual(["x"]);
    const both = list({ id: 1, listType: "want" });
    expect(listMatchesOf("want", both, entries, viewer)).toEqual({
      slugs: ["x", "y"],
      count: 2,
      rules: [],
      listIds: [7, 8],
      near: null,
    });
  });

  const ruled = (id: number, slug: string, ruleId: number) => ({ ...entry(id, slug), ruleId });
  const wantBoth = list({ id: 1, listType: "want" });

  test("a list of rules only counts its matches and names their lists", () => {
    const rulesOnly = [ruled(1, "x", 4), ruled(2, "y", 4), ruled(3, "z", 4)];
    expect(listMatchesOf("want", wantBoth, rulesOnly, viewer)).toMatchObject({
      slugs: [],
      count: 2,
      rules: [{ ruleId: 4, count: 3, total: 3, matched: 2, matchedSlugs: ["x", "y"] }],
      listIds: [7, 8],
    });
  });

  test("a collection wanted by hand and by a rule is counted once", () => {
    const mixed = [entry(1, "x"), ruled(2, "x", 4), ruled(3, "y", 4)];
    expect(listMatchesOf("want", wantBoth, mixed, viewer)).toMatchObject({
      slugs: ["x"],
      count: 2,
      rules: [{ ruleId: 4, matched: 2 }],
    });
  });

  test("a rule with no match is left out", () => {
    const two = [ruled(1, "z", 4), ruled(2, "x", 6)];
    const { rules } = listMatchesOf("want", wantBoth, two, viewer);
    expect(rules.map((rule) => rule.ruleId)).toEqual([6]);
  });

  test("a list matched through a rule only is named", () => {
    const mixed = [entry(1, "x"), ruled(2, "y", 4)];
    expect(listMatchesOf("want", wantBoth, mixed, viewer)).toMatchObject({
      slugs: ["x"],
      listIds: [7, 8],
    });
  });

  test("nothing matches, nothing back", () => {
    const empty = { ...viewer, tradeWant: none, saleWant: none };
    expect(listMatchesOf("have", list({ id: 1, listType: "have" }), entries, empty)).toEqual({
      slugs: [],
      count: 0,
      rules: [],
      listIds: [],
      near: null,
    });
  });
});

describe("near matches", () => {
  const viewer: Viewer = {
    have: new Map([
      ["h", [7]],
      ["s", [8]],
      ["o", [6]],
    ]),
    tradeHave: new Map([
      ["h", [7]],
      ["o", [6]],
    ]),
    saleHave: new Map([
      ["s", [8]],
      ["o", [6]],
    ]),
    want: new Map([
      ["w", [9]],
      ["b", [10]],
    ]),
    tradeWant: new Map([["w", [9]]]),
    saleWant: new Map([["b", [10]]]),
  };
  const slugsOf = (near: ReturnType<typeof nearFor>) => (near ? [...near.index.keys()] : null);

  test("their Buying only want: what I hold only on have lists, if I sell", () => {
    const near = nearFor("want", list({ id: 1, listType: "want", matchHave: false }), viewer);
    expect(near?.verb).toBe("sell");
    expect(slugsOf(near)).toEqual(["h"]);
  });

  test("their Swaps only want: what I hold only on Sell only sale lists, if I swap", () => {
    const near = nearFor("want", list({ id: 1, listType: "want", matchSale: false }), viewer);
    expect(near?.verb).toBe("swap");
    expect(slugsOf(near)).toEqual(["s"]);
  });

  test("their have list: what I want only for buying, if I swap", () => {
    const near = nearFor("have", list({ id: 1, listType: "have" }), viewer);
    expect(near?.verb).toBe("swap");
    expect(slugsOf(near)).toEqual(["b"]);
  });

  test("their Sell only sale list: what I want only by swapping, if I buy", () => {
    const near = nearFor("sale", list({ id: 1, listType: "sale" }), viewer);
    expect(near?.verb).toBe("buy");
    expect(slugsOf(near)).toEqual(["w"]);
  });

  test("a list open both ways has none", () => {
    expect(nearFor("want", list({ id: 1, listType: "want" }), viewer)).toBeNull();
    expect(nearFor("sale", list({ id: 1, listType: "sale", takesSwaps: true }), viewer)).toBeNull();
  });

  test("a match is never near: a Sell or swap copy matches a Buying only want", () => {
    const want = list({ id: 1, listType: "want", matchHave: false });
    expect(slugsOf(nearFor("want", want, viewer))).not.toContain("o");
  });

  test("a strip sorts ringed, then near, then newest, and counts its near collections", () => {
    const [post] = pairPosts([list({ id: 2, listType: "want", matchHave: false })]);
    const entries = [entry(1, "h"), entry(2, "x"), entry(3, "s")];
    const side = assemblePost(post!, () => entries, viewer, NO_FILTER)?.sides[0];
    expect(side?.items.map((item) => [item.slug, item.ringed ?? false, item.near ?? null])).toEqual(
      [
        ["s", true, null],
        ["h", false, [7]],
        ["x", false, null],
      ],
    );
    expect(side?.near).toEqual({ verb: "sell", count: 1, listIds: [7] });
  });

  test("within a rank the tiles with their own ratio come first, on a strip and its full list", () => {
    const wants = new Map(["w1", "w2", "w3"].map((slug) => [slug, [9]]));
    const buys = new Map(["b1", "b2"].map((slug) => [slug, [10]]));
    const both = {
      ...viewer,
      want: new Map([...wants, ...buys]),
      tradeWant: wants,
      saleWant: buys,
    };
    const have = (ratio: number | null) => list({ id: 1, listType: "have", ratio });
    const own = (id: number, slug: string) => ({ ...entry(id, slug), ratio: 3 });
    const entries = [
      own(1, "x1"),
      own(2, "b1"),
      own(3, "w1"),
      own(4, "w2"),
      entry(5, "w3"),
      entry(6, "b2"),
      own(7, "x2"),
      entry(8, "x3"),
    ];
    const order = (ratio: number | null, says: PostSays) => {
      const [post] = pairPosts([have(ratio)]);
      const strip = assemblePost(post!, () => entries, both, NO_FILTER, says)?.sides[0]?.items;
      const full = fullSide("have", have(ratio), entries, both, { says }).items;
      expect(full.map((item) => item.slug)).toEqual(strip!.map((item) => item.slug));
      return strip!.map((item) => item.slug);
    };
    const ownFirst = ["w2", "w1", "w3", "b1", "b2", "x2", "x1", "x3"];
    expect(order(null, { give: 2, get: 1 })).toEqual(ownFirst);
    expect(order(5, "none")).toEqual(ownFirst);
    expect(order(5, null)).toEqual(["w3", "w2", "w1", "b2", "b1", "x3", "x2", "x1"]);
  });

  test("Only matches leaves near out of the strip", () => {
    const [post] = pairPosts([list({ id: 2, listType: "want", matchHave: false })]);
    const entries = [entry(1, "h"), entry(2, "s")];
    const filter = { ...NO_FILTER, onlyMatches: true };
    const side = assemblePost(post!, () => entries, viewer, filter)?.sides[0];
    expect(side?.near).toBeUndefined();
    expect(side?.items.map((item) => item.near ?? null)).toEqual([null]);
  });

  test("near never changes the match counts", () => {
    const [post] = pairPosts([list({ id: 2, listType: "want", matchHave: false })]);
    const match = assemblePost(post!, () => [entry(1, "h")], viewer, NO_FILTER)?.match;
    expect(match).toMatchObject({ youHave: 0, youWant: 0 });
  });

  test("the dialog marks near matches and counts only matches", () => {
    const side = fullSide(
      "sale",
      list({ id: 1, listType: "sale" }),
      [entry(1, "w"), entry(2, "b")],
      viewer,
    );
    expect(side.matched).toBe(1);
    expect(side.items.find((item) => item.slug === "w")?.near).toEqual([9]);
    expect(side.near).toEqual({ verb: "buy", count: 1, listIds: [9] });
  });

  test("signed out: no near", () => {
    const side = fullSide("sale", list({ id: 1, listType: "sale" }), [entry(1, "w")], null);
    expect(side.near).toBeNull();
  });

  test("a match is never near: a want open both ways matches their have and sale lists", () => {
    const both: Viewer = {
      ...viewer,
      want: new Map([["a", [11]]]),
      tradeWant: new Map([["a", [11]]]),
      saleWant: new Map([["a", [11]]]),
    };
    expect(slugsOf(nearFor("have", list({ id: 1, listType: "have" }), both))).toEqual([]);
    expect(slugsOf(nearFor("sale", list({ id: 1, listType: "sale" }), both))).toEqual([]);
  });

  test("a collection wanted only through a rule is never near", () => {
    const ruled: Viewer = { ...viewer, ruleWant: new Map([["w", [{ ruleId: 3, listId: 9 }]]]) };
    expect(slugsOf(nearFor("sale", list({ id: 1, listType: "sale" }), ruled))).toEqual([]);
  });

  test("a rule's entries on their list are never near", () => {
    const sale = list({ id: 1, listType: "sale" });
    expect(nearOf("sale", sale, [{ ...entry(1, "w"), ruleId: 3 }], viewer)).toBeNull();
    expect(nearOf("sale", sale, [entry(1, "w")], viewer)?.slugs).toEqual(["w"]);
  });
});

describe("pickerTags", () => {
  const copy = (slug: string) => ({ slug, objektId: `${slug}:1`, version: "original" as const });
  const viewer: Viewer = {
    have: new Map([
      ["h", [7]],
      ["s", [8]],
    ]),
    tradeHave: new Map([["h", [7]]]),
    saleHave: new Map([["s", [8]]]),
    want: new Map([["w", [9]]]),
    tradeWant: new Map([["w", [9]]]),
    saleWant: new Map(),
  };

  test("giving to a Buying only want: a sale copy is a match, a have copy near, the rest loose", () => {
    const want = list({ id: 1, listType: "want", matchHave: false });
    const entries = [entry(1, "h"), entry(2, "s"), entry(3, "x")];
    expect(
      pickerTags(
        [copy("h"), copy("s"), copy("x")],
        [{ role: "want", list: want, entries }],
        viewer,
        "give",
      ),
    ).toEqual({
      h: "sell",
      x: "loose",
    });
  });

  test("asking from a Sell only sale list: a swaps-only want is near, if you buy", () => {
    const sale = list({ id: 1, listType: "sale" });
    expect(
      pickerTags(
        [copy("w")],
        [{ role: "sale", list: sale, entries: [entry(1, "w")] }],
        viewer,
        "get",
      ),
    ).toEqual({
      w: "buy",
    });
  });

  test("a match through any of their lists carries no tag", () => {
    const buying = list({ id: 1, listType: "want", matchHave: false });
    const swaps = list({ id: 2, listType: "want", matchSale: false });
    const sides = [
      { role: "want" as const, list: buying, entries: [entry(1, "h")] },
      { role: "want" as const, list: swaps, entries: [entry(2, "h")] },
    ];
    expect(pickerTags([copy("h")], sides, viewer, "give")).toEqual({});
  });

  test("a copy is tagged by the lists that hold its collection", () => {
    const buying = list({ id: 1, listType: "want", matchHave: false });
    const swaps = list({ id: 2, listType: "want", matchSale: false });
    const sides = [
      { role: "want" as const, list: buying, entries: [entry(1, "x")] },
      { role: "want" as const, list: swaps, entries: [entry(2, "s")] },
    ];
    expect(pickerTags([copy("s")], sides, viewer, "give")).toEqual({ s: "swap" });
  });

  test("asking, a copy that neither matches nor is near carries no tag", () => {
    const sale = list({ id: 1, listType: "sale" });
    expect(
      pickerTags(
        [copy("z")],
        [{ role: "sale", list: sale, entries: [entry(1, "z")] }],
        viewer,
        "get",
      ),
    ).toEqual({});
  });
});

describe("ratios", () => {
  const rated = (id: number, slug: string, ratio?: number, ruleId?: number): FeedEntry => ({
    ...entry(id, slug),
    ...(ratio !== undefined && { ratio }),
    ...(ruleId !== undefined && { ruleId }),
  });

  test("a folded tile shows the highest ratio among its copies", () => {
    expect(highestRatio([rated(1, "a", 2), rated(2, "a", 3), rated(3, "a")])).toBe(3);
    expect(highestRatio([rated(1, "a"), rated(2, "a")])).toBeUndefined();
    const { items } = previewSide(
      [rated(1, "a", 2), rated(2, "a", 3), rated(3, "b")],
      null,
      PREVIEW_LIMIT,
      null,
      true,
    );
    expect(items.find((item) => item.slug === "a")?.ratio).toBe(3);
    expect("ratio" in items.find((item) => item.slug === "b")!).toBe(false);
  });

  test("previews and rule tiles leave ratios off unless asked", () => {
    const { items } = previewSide([rated(1, "a", 2)], null);
    expect("ratio" in items[0]!).toBe(false);
    const entries = [rated(1, "a", 2, 5), rated(2, "b", 2, 5)];
    expect(ruleTiles(entries, null)[0]).not.toHaveProperty("ratio");
    expect(ruleTiles(entries, null, { ratios: true })[0]?.ratio).toBe(2);
  });

  const sideRatios = (post: ReturnType<typeof assemblePost>, role: string) => {
    const side = post?.sides.find((s) => s.role === role);
    return [
      ...(side?.items.map((item) => item.ratio) ?? []),
      ...(side?.rules.map((tile) => tile.ratio) ?? []),
    ];
  };

  test("a have side and a want side open to swaps show theirs", () => {
    const [pair] = pairPosts([
      list({ id: 1, listType: "have", linkedListId: 2 }),
      list({ id: 2, listType: "want" }),
    ]);
    const of = (id: number) =>
      id === 1 ? [rated(10, "a", 2)] : [rated(20, "b", 3), rated(21, "c", 4, 9)];
    const post = assemblePost(pair!, of, null, NO_FILTER);
    expect(sideRatios(post, "have")).toEqual([2]);
    expect(sideRatios(post, "want")).toEqual([3, 4]);
  });

  test("a Buying only want side shows none", () => {
    const [post] = pairPosts([list({ id: 2, listType: "want", matchHave: false })]);
    const assembled = assemblePost(
      post!,
      () => [rated(20, "b", 3), rated(21, "c", 4, 9)],
      null,
      NO_FILTER,
    );
    expect(sideRatios(assembled, "want")).toEqual([undefined, undefined]);
    const side = fullSide(
      "want",
      list({ id: 2, listType: "want", matchHave: false }),
      [rated(20, "b", 3)],
      null,
    );
    expect("ratio" in side.items[0]!).toBe(false);
  });

  test("the full side list shows a have side's", () => {
    const side = fullSide("have", list({ id: 1, listType: "have" }), [rated(1, "a", 5)], null);
    expect(side.items[0]?.ratio).toBe(5);
  });

  const post = (over: { have?: Partial<TradeList>; want?: Partial<TradeList> }) =>
    pairPosts([
      ...(over.have ? [list({ id: 1, listType: "have", linkedListId: 2, ...over.have })] : []),
      ...(over.want ? [list({ id: 2, listType: "want", ...over.want })] : []),
    ])[0]!;
  const at = (
    of: Parameters<typeof post>[0],
    entries: Record<number, FeedEntry[]>,
    says: PostSays = null,
  ) => assemblePost(post(of), (id) => entries[id] ?? [], null, NO_FILTER, says)!;
  const THREE = { give: 3, get: 1 };

  test("on a post with a ratio a tile that follows it carries none, and its own does", () => {
    const shown = at(
      { have: { ratio: 5 }, want: {} },
      { 1: [rated(1, "a", 10), rated(2, "b")], 2: [rated(3, "c", 2, 9), rated(4, "d")] },
      THREE,
    );
    expect(shown.ratio).toEqual(THREE);
    expect(sideRatios(shown, "have")).toEqual([10, undefined]);
    expect(sideRatios(shown, "want")).toEqual([undefined, 2]);
  });

  test("a post that said none hides its list's ratio, and an own 1 with it", () => {
    const shown = at({ have: { ratio: 5 } }, { 1: [rated(1, "a", 1), rated(2, "b")] }, "none");
    expect(shown.ratio).toBeNull();
    expect(sideRatios(shown, "have")).toEqual([undefined, undefined]);
  });

  test("an own 1 shows beside a ratio it replaces", () => {
    const one = { 1: [rated(1, "a", 1), rated(2, "b")] };
    expect(sideRatios(at({ have: {} }, one, THREE), "have")).toEqual([1, undefined]);
    expect(sideRatios(at({ have: { ratio: 5 } }, one), "have")).toEqual([5, 1]);
  });

  test("a post from before with a ratio on both sides reads as it did, with no line", () => {
    const shown = at(
      { have: { ratio: 2 }, want: { ratio: 2 } },
      { 1: [rated(1, "a"), rated(2, "b", 4)], 2: [rated(3, "c"), rated(4, "d", undefined, 9)] },
    );
    expect(shown.ratio).toBeNull();
    expect(sideRatios(shown, "have")).toEqual([4, 2]);
    expect(sideRatios(shown, "want")).toEqual([2, 2]);
  });

  test("a folded tile with one own copy shows it", () => {
    const shown = at({ have: {} }, { 1: [rated(1, "a", 10), rated(2, "a")] }, THREE);
    expect(sideRatios(shown, "have")).toEqual([10]);
  });

  test("a Sell post's Wants goes by its list's ratio", () => {
    const [sell] = pairPosts([
      list({ id: 1, listType: "sale", takesSwaps: true, linkedListId: 2 }),
      list({ id: 2, listType: "want", ratio: 2 }),
    ]);
    const shown = assemblePost(sell!, (id) => [rated(id, "x")], null, NO_FILTER);
    expect(sideRatios(shown, "want")).toEqual([2]);
  });

  test("have comes before want, so give is on the left of the arrow", () => {
    const sides = at({ have: {}, want: {} }, { 1: [rated(1, "a")], 2: [rated(2, "b")] }, THREE);
    expect(sides.sides.map((side) => side.role)).toEqual(["have", "want"]);
  });

  test("the full side list reads the post too", () => {
    const have = list({ id: 1, listType: "have", ratio: 5 });
    const entries = [rated(1, "a"), rated(2, "b", 10)];
    const shown = (says: PostSays) =>
      fullSide("have", have, entries, null, { says }).items.map((item) => item.ratio);
    expect(shown(THREE)).toEqual([10, undefined]);
    expect(shown(null)).toEqual([10, 5]);
  });

  test("a set with no number adds the list's ratio only while that counts", () => {
    const set = { id: 7, size: 2, price: null, asks: null };
    const members = [rated(1, "a", 3), rated(2, "b")].map((member) => ({ ...member, set }));
    const asks = (says: PostSays) =>
      at({ have: { ratio: 2 } }, { 1: members }, says).sides[0]?.sets?.[0]?.asks;
    expect(asks(null)).toBe(5);
    expect(asks(THREE)).toBe(4);
  });

  test("a ratio changes no count or ring", () => {
    const [post] = pairPosts([list({ id: 1, listType: "have" })]);
    const plain = assemblePost(post!, () => [entry(1, "a"), entry(2, "b")], null, NO_FILTER);
    const withRatio = assemblePost(
      post!,
      () => [rated(1, "a", 3), rated(2, "b", 2)],
      null,
      NO_FILTER,
    );
    const strip = (p: typeof plain) =>
      p?.sides.map((side) => ({
        ...side,
        items: side.items.map((item) => ({ ...item, ratio: undefined })),
      }));
    expect(strip(withRatio)).toEqual(strip(plain));
  });
});

describe("reprints", () => {
  const reprint = (id: number, slug: string): FeedEntry => ({
    ...entry(id, slug, String(id)),
    reprint: true,
  });

  test("a tile is marked only when all its copies are reprints", () => {
    const { items } = previewSide(
      [reprint(1, "a"), reprint(2, "a"), reprint(3, "b"), entry(4, "b", "4"), entry(5, "c")],
      null,
    );
    expect(Object.fromEntries(items.map((item) => [item.slug, item.reprint]))).toEqual({
      a: true,
      b: undefined,
      c: undefined,
    });
  });

  test("a set names the collection of each reprint in it", () => {
    const set = { id: 1, size: 4, price: null, asks: null };
    const members = [reprint(1, "a"), reprint(2, "a"), reprint(3, "b"), entry(4, "b", "4")];
    const { sets } = previewSide(
      members.map((member) => ({ ...member, set })),
      null,
    );
    expect(sets?.[0]?.reprints).toEqual(["a", "a", "b"]);
  });
});

describe("sets", () => {
  const none = new Map<string, number[]>();
  const viewer: Viewer = {
    have: none,
    tradeHave: none,
    saleHave: none,
    want: none,
    tradeWant: none,
    saleWant: none,
  };
  const wants = (tradeWant: string[], saleWant: string[] = []): Viewer => ({
    ...viewer,
    tradeWant: new Map(tradeWant.map((slug) => [slug, [9]])),
    saleWant: new Map(saleWant.map((slug) => [slug, [8]])),
  });
  const member = (
    id: number,
    slug: string,
    setId = 1,
    terms: { price?: number; asks?: number } = {},
  ): FeedEntry => ({
    ...entry(id, slug),
    set: { id: setId, size: 4, price: terms.price ?? null, asks: terms.asks ?? null },
  });
  const set = (setId: number, from: number, terms: { price?: number; asks?: number } = {}) =>
    [0, 1, 2, 3].map((i) => member(from + i, `set${setId}-${i}`, setId, terms));
  const [post] = pairPosts([list({ id: 1, listType: "have" })]);
  const have = list({ id: 1, listType: "have" });
  const sideOf = (
    entries: FeedEntry[],
    against: Viewer | null = null,
    filter: Parameters<typeof assemblePost>[3] = NO_FILTER,
  ) => assemblePost(post!, () => entries, against, filter)?.sides[0];

  test("members are one tile, never items", () => {
    const side = sideOf([...set(1, 1, { price: 9 }), entry(9, "loose")]);
    expect(side?.items.map((item) => item.slug)).toEqual(["loose"]);
    expect(side?.sets).toEqual([
      {
        id: 1,
        size: 4,
        price: 9,
        name: { members: 4, first: "set1-0", runs: [], rest: 3 },
        slugs: ["set1-0", "set1-1", "set1-2", "set1-3"],
        matched: 0,
      },
    ]);
    expect(side?.moreSets).toBe(0);
  });

  test("a price of 0 is a price", () => {
    expect(sideOf(set(1, 1, { price: 0 }))?.sets?.[0]?.price).toBe(0);
  });

  test("copyCount counts members", () => {
    const side = sideOf([...set(1, 1), entry(9, "loose")]);
    expect(side).toMatchObject({ copyCount: 5, others: 0, collectionCount: 5 });
  });

  test("a loose copy of a member's collection keeps its own tile", () => {
    const side = sideOf([...set(1, 1), entry(9, "set1-0")]);
    expect(side?.items).toEqual([{ entryId: 9, slug: "set1-0", qty: 1 }]);
    expect(side?.sets?.[0]?.slugs).toHaveLength(4);
  });

  test("ringed sets first, then near ones, then the newest made", () => {
    const entries = [...set(1, 1), ...set(2, 11), ...set(3, 21), ...set(4, 31)];
    const tiles = sideOf(entries, wants(["set2-1"], ["set1-0", "set1-1"]))?.sets;
    expect(tiles?.map((tile) => [tile.id, tile.ringed ?? false, tile.near ?? null])).toEqual([
      [2, true, null],
      [1, false, [8]],
      [4, false, null],
      [3, false, null],
    ]);
  });

  test("a feed side shows a few sets with a few slugs each, and counts the rest", () => {
    const big = Array.from({ length: SET_TILE_SLUGS + 6 }, (_, i) => member(1000 + i, `b${i}`, 99));
    const many = [1, 2, 3, 4, 5].flatMap((id) => set(id, id * 10));
    const side = sideOf([...big, ...many]);
    expect(side?.sets?.map((tile) => tile.id)).toEqual([99, 5, 4, 3]);
    expect(side?.sets).toHaveLength(FEED_SETS);
    expect(side?.sets?.[0]?.slugs).toHaveLength(SET_TILE_SLUGS);
    expect(side?.moreSets).toBe(2);
    expect(side?.setCopies).toBe(side?.copyCount);
  });

  test("the sheet carries every set with every slug, on its first page only", () => {
    const big = Array.from({ length: SET_TILE_SLUGS + 6 }, (_, i) => member(1000 + i, `b${i}`, 99));
    const entries = [...big, ...[1, 2, 3, 4, 5].flatMap((id) => set(id, id * 10)), entry(1, "x")];
    const first = fullSide("have", have, [...entries, entry(2, "y")], null, { limit: 1 });
    expect(first.sets).toHaveLength(6);
    expect(first.sets?.[0]?.slugs).toHaveLength(SET_TILE_SLUGS + 6);
    expect(first.items.map((item) => item.slug)).toEqual(["y"]);
    expect(first).toMatchObject({ more: 1, nextCursor: 1, copyCount: 52 });
    const second = fullSide("have", have, entries, null, { offset: 1, limit: 1 });
    expect("sets" in second).toBe(false);
  });

  test("a set takes four places of a feed side's limit", () => {
    const loose = Array.from({ length: SOLO_PREVIEW_LIMIT }, (_, i) => entry(100 + i, `l${i}`));
    const side = sideOf([...set(1, 1), ...set(2, 11), ...loose]);
    expect(side?.items).toHaveLength(SOLO_PREVIEW_LIMIT - 8);
    expect(side?.more).toBe(8);
  });

  test("one member a filter passes keeps the whole set", () => {
    const entries = [...set(1, 1), entry(9, "loose")];
    const side = sideOf(entries, null, { ...NO_FILTER, slug: "set1-2" });
    expect(side?.sets?.[0]?.slugs).toHaveLength(4);
    expect(side?.items).toEqual([]);
    expect(side).toMatchObject({ copyCount: 4, others: 1 });
  });

  test("one member that matches keeps and rings the whole set", () => {
    const side = sideOf([...set(1, 1), entry(9, "loose")], wants(["set1-2"]), {
      ...NO_FILTER,
      onlyMatches: true,
    });
    expect(side?.sets?.[0]).toMatchObject({ ringed: true, size: 4 });
    expect(side).toMatchObject({ copyCount: 4, others: 1 });
  });

  test("a matched set is one of fullSide's matches, beside ringed loose collections", () => {
    const entries = [...set(1, 1), ...set(2, 11), entry(30, "set1-0"), entry(31, "other")];
    const side = fullSide("have", have, entries, wants(["set1-0", "set1-1"]));
    expect(side.matched).toBe(2);
    expect(side.items.filter((item) => item.ringed)).toHaveLength(1);
    expect(side.sets?.filter((tile) => tile.ringed)).toHaveLength(1);
  });

  test("a side with only sets is not empty", () => {
    const side = sideOf(set(1, 1));
    expect(side?.items).toEqual([]);
    expect(side?.sets).toHaveLength(1);
  });

  test("a side with no set carries neither field", () => {
    const side = sideOf([entry(1, "a")]);
    expect("sets" in side!).toBe(false);
    expect("moreSets" in side!).toBe(false);
    expect("setCopies" in side!).toBe(false);
    expect("sets" in fullSide("have", have, [entry(1, "a")], null)).toBe(false);
  });

  const oneRated = (terms: { asks?: number } = {}) =>
    set(1, 1, terms).map((each, i) => (i === 0 ? Object.assign(each, { ratio: 2 }) : each));

  test("a set wants its own number, else what its objekts' ratios add up to", () => {
    expect(sideOf(oneRated({ asks: 6 }))?.sets?.[0]?.asks).toBe(6);
    expect(sideOf(oneRated({ asks: 4 }))?.sets?.[0]?.asks).toBe(4);
    expect(sideOf(oneRated())?.sets?.[0]?.asks).toBe(5);
    expect(sideOf(oneRated())?.sets?.[0]).not.toHaveProperty("ratio");
    expect(sideOf(set(1, 1))?.sets?.[0]).not.toHaveProperty("asks");
  });

  test("a set on a sale side wants no number", () => {
    const sale = list({ id: 1, listType: "sale" });
    const [tile] = fullSide("sale", sale, oneRated(), null).sets!;
    expect(tile).not.toHaveProperty("asks");
    expect(tile).not.toHaveProperty("ratio");
  });

  const lynn = (count: number) =>
    Array.from({ length: count }, (_, i) => member(1000 + i, `atom02-lynn-${101 + i}z`, 99));

  test("a match late in a big set comes first, and the name stays", () => {
    const tile = sideOf(lynn(60), wants(["atom02-lynn-150z"]))?.sets?.[0];
    expect(tile).toMatchObject({
      ringed: true,
      matched: 1,
      name: {
        members: 1,
        first: "atom02-lynn-101z",
        runs: [{ first: "atom02-lynn-101z", last: "atom02-lynn-160z" }],
        rest: 0,
      },
    });
    expect(tile?.slugs.slice(0, 3)).toEqual([
      "atom02-lynn-150z",
      "atom02-lynn-101z",
      "atom02-lynn-102z",
    ]);
    expect(tile?.slugs).toHaveLength(SET_TILE_SLUGS);
  });

  test("near ones come first only in a set with no match", () => {
    const near = sideOf(lynn(4), wants([], ["atom02-lynn-104z", "atom02-lynn-103z"]));
    expect(near?.sets?.[0]).toMatchObject({
      near: [8],
      matched: 2,
      slugs: ["atom02-lynn-103z", "atom02-lynn-104z", "atom02-lynn-101z", "atom02-lynn-102z"],
    });
    const both = sideOf(lynn(4), wants(["atom02-lynn-102z"], ["atom02-lynn-104z"]));
    expect(both?.sets?.[0]).toMatchObject({
      ringed: true,
      matched: 1,
      slugs: ["atom02-lynn-102z", "atom02-lynn-101z", "atom02-lynn-103z", "atom02-lynn-104z"],
    });
    expect(both?.sets?.[0]).not.toHaveProperty("near");
  });

  test("a feed side counts no more matches than the slugs it names, the sheet all", () => {
    const all = wants(lynn(30).map((each) => each.slug));
    expect(sideOf(lynn(30), all)?.sets?.[0]?.matched).toBe(SET_TILE_SLUGS);
    expect(fullSide("have", have, lynn(30), all).sets?.[0]?.matched).toBe(30);
  });

  test("the name counts every member although the feed cuts the slugs", () => {
    const members = Array.from({ length: 19 }, (_, i) => `member${i}`);
    const entries = members.flatMap((name, at) =>
      [101, 102, 103, 104, 105, 106].map((no, i) =>
        member(1000 + at * 6 + i, `atom02-${name}-${no}z`, 99),
      ),
    );
    const tile = sideOf(entries)?.sets?.[0];
    expect(tile?.slugs).toHaveLength(SET_TILE_SLUGS);
    expect(tile?.name).toMatchObject({
      members: 19,
      runs: [{ first: "atom02-member0-101z", last: "atom02-member0-106z" }],
      rest: 0,
    });
  });
});

describe("versions", () => {
  const none = new Map<string, number[]>();
  const viewing = (have: [string, number[]][], tradeWant: [string, number[]][] = []): Viewer => ({
    have: new Map(have),
    want: new Map(tradeWant),
    tradeHave: new Map(have),
    saleHave: none,
    tradeWant: new Map(tradeWant),
    saleWant: none,
  });
  const wanting = list({ id: 1, listType: "want" });
  const wants: FeedEntry[] = [
    { ...entry(1, "a"), version: "original" },
    { ...entry(2, "a"), version: "reprint" },
    { ...entry(3, "a"), version: "reprint" },
  ];
  const holdsReprint = viewing([
    ["a", [7]],
    ["a#reprint", [7]],
  ]);
  const holdsBoth = viewing([
    ["a", [7]],
    ["a#original", [7]],
    ["a#reprint", [7]],
  ]);

  test("two wants of one collection are two tiles, the fitting one ringed", () => {
    expect(previewSide(wants, holdsReprint.tradeHave).items).toEqual([
      { entryId: 3, slug: "a", qty: 2, ringed: true, version: "reprint" },
      { entryId: 1, slug: "a", qty: 1, version: "original" },
    ]);
    const post = assemblePost(pairPosts([wanting])[0]!, () => wants, holdsReprint, NO_FILTER);
    expect(post?.match?.youHave).toBe(1);
  });

  test("a Matched tab counts tiles", () => {
    expect(fullSide("want", wanting, wants, holdsBoth).matched).toBe(2);
    expect(fullSide("want", wanting, wants, holdsReprint).matched).toBe(1);
  });

  const stack: FeedEntry[] = [entry(1, "a", "t1"), { ...entry(2, "a", "t2"), reprint: true }];
  const has = list({ id: 1, listType: "have" });
  const wantsReprint = viewing([], [["a#reprint", [9]]]);

  test("a mixed stack of copies is one ringed tile, and Only matches keeps the fitting copy", () => {
    expect(previewSide(stack, wantsReprint.tradeWant).items).toEqual([
      { entryId: 2, slug: "a", qty: 2, ringed: true },
    ]);
    const post = assemblePost(pairPosts([has])[0]!, () => stack, wantsReprint, {
      ...NO_FILTER,
      onlyMatches: true,
    });
    expect(post?.sides[0]?.items).toEqual([
      { entryId: 2, slug: "a", qty: 1, ringed: true, reprint: true },
    ]);
  });

  test("a list page is told which entries of a matched collection to leave out", () => {
    expect(listMatchesOf("have", has, stack, wantsReprint)).toMatchObject({
      slugs: ["a"],
      skip: [1],
    });
  });

  test("a covered rule entry stays in its tile and matches nothing", () => {
    const covered: FeedEntry[] = [
      { ...entry(1, "a"), version: "original" },
      { ...entry(2, "a"), ruleId: 4, covered: true },
    ];
    expect(ruleTiles(covered, holdsReprint.tradeHave)).toMatchObject([
      { ruleId: 4, count: 1, matched: 0 },
    ]);
    const post = assemblePost(pairPosts([wanting])[0]!, () => covered, holdsReprint, NO_FILTER);
    expect(post?.match?.youHave).toBe(0);
  });
});

const REPRINTABLE: ReadonlySet<string> = new Set(["can", "can-b", "can-c"]);
const original = { chosen: "original", reprintable: REPRINTABLE } as const;
const reprint = { chosen: "reprint", reprintable: REPRINTABLE } as const;

describe("keepsVersion", () => {
  const cases: [string, "have" | "sale" | "want", Partial<FeedEntry>, boolean, boolean][] = [
    ["a marked copy", "have", { objektId: "t", reprint: true }, false, true],
    ["an unmarked copy", "have", { objektId: "t" }, true, false],
    ["an undecided copy", "sale", { objektId: "t", undecided: true }, false, false],
    ["an entry with no copy", "have", {}, false, false],
    ["a want for Original", "want", { version: "original" }, true, false],
    ["a want for RS", "want", { version: "reprint" }, false, true],
    ["a want for Any", "want", {}, true, true],
  ];

  test.each(cases)("%s of a collection that can be a reprint", (_, role, over, asOrig, asRs) => {
    const kept = { ...entry(1, "can"), ...over };
    expect(keepsVersion(role, kept, original)).toBe(asOrig);
    expect(keepsVersion(role, kept, reprint)).toBe(asRs);
  });

  // a version or a mark there would contradict canBeReprint, so only the unsaid cases exist
  test.each(cases.filter(([, , over]) => !over.version && !over.reprint))(
    "%s of a collection that can't is Original",
    (_, role, over) => {
      const kept = { ...entry(1, "cannot"), ...over };
      expect(keepsVersion(role, kept, original)).toBe(true);
      expect(keepsVersion(role, kept, reprint)).toBe(false);
    },
  );

  test("a version the entry says goes before what its collection allows", () => {
    const wanted: FeedEntry = { ...entry(1, "cannot"), version: "original" };
    expect(keepsVersion("want", wanted, original)).toBe(true);
    expect(keepsVersion("want", wanted, reprint)).toBe(false);
  });

  test("a covered rule entry asks for nothing", () => {
    const covered: FeedEntry = { ...entry(1, "can"), ruleId: 5, covered: true };
    expect(keepsVersion("want", covered, original)).toBe(false);
    expect(keepsVersion("want", covered, reprint)).toBe(false);
  });
});

describe("assemblePost with a version", () => {
  const [pair] = pairPosts([
    list({ id: 1, listType: "have", linkedListId: 2 }),
    list({ id: 2, listType: "want" }),
  ]);
  const [solo] = pairPosts([list({ id: 1, listType: "have" })]);
  const copy = (id: number, slug: string, over: Partial<FeedEntry> = {}): FeedEntry => ({
    ...entry(id, slug, `t${id}`),
    ...over,
  });
  const haveSide = (entries: FeedEntry[], version: typeof original | typeof reprint) =>
    assemblePost(solo!, () => entries, null, { ...NO_FILTER, version })?.sides[0];

  test("a mixed stack gives one tile with the count and mark of what is kept", () => {
    const stack = [copy(1, "can"), copy(2, "can"), copy(3, "can", { reprint: true })];
    const rs = haveSide(stack, reprint);
    expect(rs?.items).toEqual([{ entryId: 3, slug: "can", qty: 1, reprint: true }]);
    expect(rs).toMatchObject({ copyCount: 1, others: 2 });
    const first = haveSide(stack, original);
    expect(first?.items).toEqual([{ entryId: 2, slug: "can", qty: 2 }]);
    expect(first).toMatchObject({ copyCount: 2, others: 1 });
  });

  test("a set with one reprint stays whole", () => {
    const set = { id: 7, size: 2, price: null, asks: null };
    const members = [copy(1, "can", { set }), copy(2, "can", { set, reprint: true })];
    const side = haveSide([...members, copy(3, "can-b")], reprint);
    expect(side?.sets).toMatchObject([{ id: 7, slugs: ["can", "can"] }]);
    expect(side).toMatchObject({ items: [], copyCount: 2, others: 1, setCopies: 2 });
  });

  test("a rule tile counts and pictures only what is kept", () => {
    const wanted: FeedEntry[] = [
      { ...entry(1, "can"), ruleId: 5 },
      { ...entry(2, "can-b"), ruleId: 5, covered: true },
      { ...entry(3, "cannot"), ruleId: 5 },
    ];
    const side = assemblePost(pair!, (id) => (id === 2 ? wanted : []), null, {
      ...NO_FILTER,
      version: reprint,
    })?.sides.find((found) => found.role === "want");
    expect(side?.rules).toMatchObject([{ ruleId: 5, count: 1, total: 3, samples: ["can"] }]);
    expect(side?.others).toBe(2);
  });

  test("a post with nothing left is null", () => {
    const filter = { ...NO_FILTER, version: reprint };
    expect(assemblePost(solo!, () => [copy(1, "can")], null, filter)).toBeNull();
  });

  describe("with a Post type", () => {
    const [selling] = pairPosts([
      list({ id: 1, listType: "sale", linkedListId: 2, takesSwaps: true }),
      list({ id: 2, listType: "want" }),
    ]);
    const kept = (
      sold: FeedEntry[],
      wanted: FeedEntry[],
      type: "all" | "wtt" | "wtb" | "wts",
      version: typeof original | typeof reprint | null = reprint,
    ) =>
      assemblePost(selling!, (id) => (id === 1 ? sold : wanted), null, {
        ...NO_FILTER,
        version,
        asked: askedSideOf(type, version),
      }) !== null;
    const plain = [copy(1, "can")];
    const marked = [copy(2, "can", { reprint: true })];
    const takesAny = [entry(3, "can")];
    const takesOriginal: FeedEntry[] = [{ ...entry(4, "can"), version: "original" }];

    test("WTS keeps a post by what it sells", () => {
      expect(kept(marked, takesOriginal, "wts")).toBe(true);
      expect(kept(plain, takesAny, "wts")).toBe(false);
      expect(kept(marked, takesAny, "wts", original)).toBe(false);
    });

    test("WTB keeps a post by what it wants", () => {
      expect(kept(plain, takesAny, "wtb")).toBe(true);
      expect(kept(marked, takesOriginal, "wtb")).toBe(false);
    });

    test("WTT and every type keep a post by either side", () => {
      for (const type of ["wtt", "all"] as const) {
        expect(kept(plain, takesAny, type)).toBe(true);
        expect(kept(marked, takesOriginal, type)).toBe(true);
      }
    });

    test("with no version a type asks nothing of a side", () => {
      expect(kept(plain, [], "wtb", null)).toBe(true);
    });
  });
});

describe("assemblePost with a version and Only matches", () => {
  const [pair] = pairPosts([
    list({ id: 1, listType: "have", linkedListId: 2 }),
    list({ id: 2, listType: "want" }),
  ]);
  const nothing = new Map<string, number[]>();
  const viewerHaving = (...keys: string[]) => {
    const have = new Map(keys.map((key) => [key, [7]]));
    return {
      have,
      want: nothing,
      tradeHave: have,
      saleHave: nothing,
      tradeWant: nothing,
      saleWant: nothing,
    };
  };
  const wanted: FeedEntry[] = [entry(1, "can"), { ...entry(2, "can-b"), version: "reprint" }];
  const onlyOriginal = viewerHaving("can", "can#original", "can-b", "can-b#original");
  const both = viewerHaving(
    "can",
    "can#original",
    "can#reprint",
    "can-b",
    "can-b#original",
    "can-b#reprint",
  );
  // a copy too new to be marked has only the plain key
  const undecided = viewerHaving("can", "can-b");

  const shown = (
    viewer: ReturnType<typeof viewerHaving>,
    version: typeof original | typeof reprint | null,
    onlyMatches = true,
  ) => {
    const post = assemblePost(pair!, (id) => (id === 2 ? wanted : []), viewer, {
      ...NO_FILTER,
      onlyMatches,
      version,
    });
    const side = post?.sides.find((found) => found.role === "want");
    return { slugs: side?.items.map((item) => item.slug) ?? [], match: post?.match };
  };

  test("keeps a want only where the viewer holds that version", () => {
    expect(shown(onlyOriginal, reprint).slugs).toEqual([]);
    expect(shown(onlyOriginal, original).slugs).toEqual(["can"]);
    expect(shown(both, reprint).slugs).toEqual(["can-b", "can"]);
    expect(shown(both, original).slugs).toEqual(["can"]);
    expect(shown(undecided, reprint).slugs).toEqual([]);
    expect(shown(undecided, original).slugs).toEqual([]);
  });

  test("a collection that can't be a reprint needs any copy, as Original", () => {
    const post = assemblePost(
      pair!,
      (id) => (id === 2 ? [entry(1, "cannot")] : []),
      viewerHaving("cannot"),
      { ...NO_FILTER, onlyMatches: true, version: original },
    );
    expect(post?.sides.find((side) => side.role === "want")?.items).toHaveLength(1);
  });

  test("without Only matches the want stays", () => {
    expect(shown(onlyOriginal, reprint, false).slugs).toEqual(["can", "can-b"]);
  });

  test("the match counts don't move with the version", () => {
    const two = [...wanted, entry(3, "can-c")];
    const viewer = viewerHaving("can", "can#original", "can-c", "can-c#reprint");
    const matchOf = (version: typeof reprint | null) =>
      assemblePost(pair!, (id) => (id === 2 ? two : []), viewer, {
        ...NO_FILTER,
        onlyMatches: true,
        version,
      })?.match;
    expect(matchOf(reprint)).toEqual(matchOf(null));
    expect(matchOf(null)).toMatchObject({ youHave: 2 });
  });
});
