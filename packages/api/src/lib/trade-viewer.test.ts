import { describe, expect, test } from "bun:test";

import type { FeedEntry, TradeList } from "./trade-posts";
import {
  listsFor,
  marketWants,
  matchCollections,
  matchIndexOf,
  narrowViewer,
  nearOf,
  pickerTags,
  ruleMatchesOf,
  ruleOnlyWant,
  type Viewer,
  wantIndexes,
} from "./trade-viewer";

const list = (
  id: number,
  listType: TradeList["listType"],
  over: Partial<TradeList> = {},
): TradeList => ({
  id,
  listType,
  userId: "them",
  linkedListId: null,
  matchSale: true,
  matchHave: true,
  takesSwaps: false,
  bumpedAt: null,
  updatedAt: "2026-12-01T00:00:00Z",
  ...over,
});

const want = (id: number, slug: string, over: Partial<FeedEntry> = {}): FeedEntry => ({
  id,
  slug,
  objektId: null,
  ...over,
});
const copy = (id: number, slug: string, over: Partial<FeedEntry> = {}): FeedEntry => ({
  id,
  slug,
  objektId: `t${id}`,
  ...over,
});

const index = (...keys: [string, number[]][]) => new Map(keys);
const none = index();

const viewerOf = (over: Partial<Viewer>): Viewer => ({
  have: none,
  want: none,
  tradeHave: none,
  saleHave: none,
  tradeWant: none,
  saleWant: none,
  ...over,
});

describe("listsFor", () => {
  const wants = index(["a", [1]], ["a#reprint", [2]]);

  test("a copy answers Any and its own version", () => {
    expect(listsFor(wants, copy(1, "a", { reprint: true }))).toEqual([1, 2]);
    expect(listsFor(wants, copy(1, "a"))).toEqual([1]);
  });

  test("an undecided copy and one not named answer Any only", () => {
    expect(listsFor(wants, copy(1, "a", { undecided: true }))).toEqual([1]);
    expect(listsFor(wants, want(1, "a"))).toEqual([1]);
  });

  test("a want asks for its own key, and a covered one for nothing", () => {
    const haves = index(["a", [7]], ["a#original", [7]]);
    expect(listsFor(haves, want(1, "a", { version: "original" }))).toEqual([7]);
    expect(listsFor(haves, want(1, "a", { version: "reprint" }))).toBeUndefined();
    expect(listsFor(haves, want(1, "a", { covered: true }))).toBeUndefined();
  });
});

describe("wantIndexes", () => {
  const row = (listId: number, version: "original" | null, ruleId: number | null = null) => ({
    listId,
    slug: "a",
    ruleId,
    version,
  });

  test("a rule on the list of an exact want is covered, one on another list wants Any", () => {
    const found = wantIndexes([row(1, "original"), row(1, null, 4), row(2, null, 5)]);
    expect([...found.want]).toEqual([
      ["a#original", [1]],
      ["a", [2]],
    ]);
    expect([...found.ruleRows]).toEqual([["a", [{ ruleId: 5, listId: 2 }]]]);
    expect([...ruleOnlyWant(found.ruleRows, found.handWant).keys()]).toEqual(["a"]);
    const any = wantIndexes([row(1, null), row(2, null, 5)]);
    expect([...ruleOnlyWant(any.ruleRows, any.handWant)]).toEqual([]);
  });

  test("an Original and an RS rule on one list are each named for their own copies", () => {
    const rule = (ruleId: number, version: "original" | "reprint") => ({
      listId: 1,
      slug: "a",
      ruleId,
      version,
    });
    const { want, ruleRows, handWant } = wantIndexes([rule(4, "original"), rule(5, "reprint")]);
    const ruled = ruleOnlyWant(ruleRows, handWant);
    const named = (entry: FeedEntry) =>
      ruleMatchesOf([{ role: "have", entries: [entry], index: want }], ruled).map(
        (match) => match.ruleId,
      );
    expect(named(copy(1, "a"))).toEqual([4]);
    expect(named(copy(2, "a", { reprint: true }))).toEqual([5]);
    expect(named(copy(3, "a", { undecided: true }))).toEqual([]);
  });
});

const viewer = viewerOf({
  want: index(["a#reprint", [1]], ["b", [2]]),
  tradeWant: index(["a#reprint", [1]]),
  saleWant: index(["b", [2]]),
  have: index(["c", [3]], ["c#reprint", [3]]),
});

test("matchIndexOf gives each slug once, with no version", () => {
  const two = viewerOf({ have: index(["a", [1]], ["a#original", [1]], ["b#reprint", [2]]) });
  expect(matchIndexOf(two).have).toEqual(["a", "b"]);
});

test("matchIndexOf for reprints keeps marked copies, and wants a reprint fits", () => {
  const two = viewerOf({
    have: index(["a", [1]], ["a#original", [1]], ["b", [2]], ["b#reprint", [2]], ["new", [1]]),
    tradeWant: index(["any", [3]], ["o#original", [3]], ["r#reprint", [3]]),
  });
  const { have, tradeWant } = matchIndexOf(two, true);
  expect(have).toEqual(["b"]);
  expect(tradeWant).toEqual(["any", "r"]);
});

test("narrowViewer drops a list from every key it is under", () => {
  const narrowed = narrowViewer(viewer, { haveListIds: [], wantListIds: [2] });
  expect([...narrowed.want.keys()]).toEqual(["b"]);
  expect([...narrowed.have.keys()]).toEqual([]);
});

test("one collection is one match, however many keys it matched through", () => {
  const found = matchCollections([
    {
      entries: [copy(1, "a"), copy(2, "a", { reprint: true })],
      index: index(["a", [1]], ["a#reprint", [2]]),
    },
  ]);
  expect(found).toEqual({ count: 1, slugs: ["a"], listIds: [1, 2] });
});

test("ruleMatchesOf names a rule only through a copy it takes", () => {
  const rules = new Map([["a", [{ ruleId: 4, listId: 1 }]]]);
  const sides = (entries: FeedEntry[]) => [
    { role: "have" as const, entries, index: index(["a#reprint", [1]]) },
  ];
  expect(ruleMatchesOf(sides([copy(1, "a")]), rules)).toEqual([]);
  expect(ruleMatchesOf(sides([copy(1, "a", { reprint: true })]), rules)).toHaveLength(1);
});

test("ruleMatchesOf leaves out a copy also wanted by hand in its version", () => {
  const rules = new Map([["a", [{ ruleId: 4, listId: 2 }]]]);
  const sides = (entry: FeedEntry) => [
    { role: "have" as const, entries: [entry], index: index(["a#original", [1]], ["a", [2]]) },
  ];
  const byHand = index(["a#original", [1]]);
  expect(ruleMatchesOf(sides(copy(1, "a")), rules, byHand)).toEqual([]);
  expect(ruleMatchesOf(sides(copy(1, "a", { reprint: true })), rules, byHand)).toHaveLength(1);
});

describe("near", () => {
  const sale = list(1, "sale");

  test("the wrong version is not near", () => {
    const exact = viewerOf({ tradeWant: index(["a#original", [1]]) });
    expect(nearOf("sale", sale, [copy(1, "a", { reprint: true })], exact)).toBeNull();
    expect(nearOf("sale", sale, [copy(1, "a")], exact)?.slugs).toEqual(["a"]);
  });

  test("a copy that matches one list is not near on another", () => {
    const both = viewerOf({
      tradeWant: index(["a#reprint", [1]]),
      saleWant: index(["a", [2]]),
    });
    expect(nearOf("sale", sale, [copy(1, "a", { reprint: true })], both)).toBeNull();
  });
});

describe("pickerTags", () => {
  const theirs = list(9, "want", { matchHave: false });
  const sides = [{ role: "want" as const, list: theirs, entries: [want(1, "c")] }];

  test("one tag under the slug when the versions agree", () => {
    expect(
      pickerTags(
        [
          { slug: "c", objektId: "original", version: "original" },
          { slug: "c", objektId: "reprint", version: "reprint" },
        ],
        sides,
        viewerOf({}),
        "give",
      ),
    ).toEqual({ c: "loose" });
  });

  test("a version the person does not want is tagged apart", () => {
    const exact = [
      { role: "want" as const, list: theirs, entries: [want(1, "c", { version: "reprint" })] },
    ];
    const mine = viewerOf({
      saleHave: index(["c", [3]], ["c#reprint", [3]]),
    });
    expect(
      pickerTags(
        [
          { slug: "c", objektId: "original", version: "original" },
          { slug: "c", objektId: "reprint", version: "reprint" },
        ],
        exact,
        mine,
        "give",
      ),
    ).toEqual({ original: "loose" });
  });

  test("asking, only the wanted version is near", () => {
    const viewing = viewerOf({ tradeWant: index(["a#reprint", [1]]) });
    const entries = [copy(1, "a"), copy(2, "a", { reprint: true })];
    const sides = [{ role: "sale" as const, list: list(1, "sale"), entries }];
    expect(
      pickerTags(
        [
          { slug: "a", objektId: "original", version: "original" },
          { slug: "a", objektId: "reprint", version: "reprint" },
        ],
        sides,
        viewing,
        "get",
      ),
    ).toEqual({ reprint: "buy" });
  });

  test("a copy that matches stays untagged beside one too new for a version", () => {
    const viewing = viewerOf({
      want: index(["a", [1]], ["a#original", [2]]),
      tradeWant: index(["a#original", [2]]),
      saleWant: index(["a", [1]]),
    });
    const entries = [copy(1, "a"), copy(2, "a", { undecided: true })];
    const sides = [{ role: "have" as const, list: list(1, "have"), entries }];
    const copies = [
      { slug: "a", objektId: "old", version: "original" as const },
      { slug: "a", objektId: "new", version: null },
      { slug: "a", objektId: null, version: null },
    ];
    expect(pickerTags(copies, sides, viewing, "get")).toEqual({ new: "swap", "a#any": "swap" });
  });

  test("asking, a list is judged by the versions it holds", () => {
    const viewing = viewerOf({
      want: index(["a#reprint", [1]]),
      tradeWant: index(["a#reprint", [1]]),
    });
    const sides = [
      { role: "have" as const, list: list(1, "have"), entries: [copy(1, "a")] },
      { role: "sale" as const, list: list(2, "sale"), entries: [copy(2, "a", { reprint: true })] },
    ];
    const copies = [{ slug: "a", objektId: "2", version: "reprint" as const }];
    expect(pickerTags(copies, sides, viewing, "get")).toEqual({ "2": "buy" });
  });

  test("a page with one version leaves the slug free for the other", () => {
    const sides = [
      {
        role: "want" as const,
        list: list(9, "want", { matchHave: false }),
        entries: [want(1, "c", { version: "original" })],
      },
      {
        role: "want" as const,
        list: list(10, "want", { takesSwaps: true }),
        entries: [want(2, "c", { version: "reprint" })],
      },
    ];
    const viewing = viewerOf({
      have: index(["c", [3]], ["c#original", [3]], ["c#reprint", [3]]),
      tradeHave: index(["c", [3]], ["c#original", [3]], ["c#reprint", [3]]),
    });
    const tagsOf = (version: "original" | "reprint") =>
      pickerTags([{ slug: "c", objektId: version, version }], sides, viewing, "give");
    expect(tagsOf("original")).toEqual({ original: "sell" });
    expect(tagsOf("reprint")).toEqual({});
  });
});

test("marketWants keeps an exact want only while a copy of it is listed", () => {
  const wants = index(["a#original", [1]], ["b", [2]], ["b#reprint", [3]]);
  expect(marketWants(wants, new Set(["a", "a#reprint", "b"]))).toEqual({ b: [2] });
  expect(marketWants(wants, new Set(["a#original", "b#reprint"]))).toEqual({
    "a#original": [1],
    b: [2],
    "b#reprint": [3],
  });
});
