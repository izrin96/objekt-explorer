import { describe, expect, test } from "bun:test";

import {
  askedOf,
  buyPostsOf,
  chosenPostOf,
  giveLocked,
  giveMarks,
  giveMatch,
  type GiveMatch,
  giveRule,
  heldPostOf,
  markLevel,
  matchInput,
  matchOn,
  mayLeaveEmpty,
  offerOnOf,
  openPostOf,
  postChoicesOf,
  postKeyOf,
  postProblem,
  startWantOf,
  wantPostLineOf,
} from "./post-choice";

const posts = [{ slug: "doubles" }, { slug: "spares" }];

describe("openPostOf", () => {
  test("the post the builder started from", () => {
    expect(openPostOf(posts, { startList: "spares", matchesPost: "doubles" })).toBe("spares");
  });

  test("else the post a row's matches came from", () => {
    expect(openPostOf(posts, { matchesPost: "spares", lead: "doubles" })).toBe("spares");
    expect(openPostOf(posts, { addedPost: "spares", lead: "doubles" })).toBe("spares");
  });

  test("else the row's lead post", () => {
    expect(openPostOf(posts, { lead: "spares" })).toBe("spares");
  });

  test("a WTB lead post is no post to ask from", () => {
    expect(openPostOf(posts, { lead: "hunting" })).toBe("doubles");
  });

  test("else the first get pick's list", () => {
    expect(openPostOf(posts, { get: [{ listSlug: null }, { listSlug: "spares" }] })).toBe("spares");
  });

  test("else their first post", () => {
    expect(openPostOf(posts, {})).toBe("doubles");
  });

  test("a want list opens the post it pairs with", () => {
    const paired = [
      { slug: "doubles", want: "hunting" },
      { slug: "spares", want: "wishlist" },
    ];
    expect(openPostOf(paired, { addedPost: "wishlist" })).toBe("spares");
  });

  test("a partner with no posts", () => {
    expect(openPostOf([], { startList: "doubles" })).toBeUndefined();
  });

  describe("with a Buy post", () => {
    const withBuy = [...posts, { slug: "lookingfor", buy: true }];

    test("opens on it from the start, the matches' post and the added post", () => {
      expect(openPostOf(withBuy, { startList: "lookingfor" })).toBe("lookingfor");
      expect(openPostOf(withBuy, { matchesPost: "lookingfor" })).toBe("lookingfor");
      expect(openPostOf(withBuy, { addedPost: "lookingfor" })).toBe("lookingfor");
    });

    test("a WTB lead post is no post to ask from", () => {
      expect(openPostOf(withBuy, { lead: "lookingfor" })).toBe("doubles");
    });

    test("the first get pick's list is no way onto it", () => {
      expect(openPostOf(withBuy, { get: [{ listSlug: "lookingfor" }] })).toBe("doubles");
    });

    test("a fallback never lands on it, even listed first", () => {
      expect(openPostOf([withBuy[2]!, ...posts], {})).toBe("doubles");
    });
  });
});

describe("buyPostsOf", () => {
  test("keeps only the Buy posts, in order, typed want", () => {
    expect(
      buyPostsOf([
        { slug: "a", name: "A", buy: true },
        { slug: "hunting", name: "Hunting", buy: false },
        { slug: "b", name: "B", buy: true },
      ]),
    ).toEqual([
      { postId: null, slug: "a", name: "A", type: "want", want: null, buy: true },
      { postId: null, slug: "b", name: "B", type: "want", want: null, buy: true },
    ]);
  });
});

describe("chosenPostOf", () => {
  test("where it opened, until the sender chooses", () => {
    expect(chosenPostOf(posts, undefined, "doubles")).toBe("doubles");
  });

  test("the sender's choice", () => {
    expect(chosenPostOf(posts, "spares", "doubles")).toBe("spares");
  });

  test("a chosen post taken off Trade falls back", () => {
    expect(chosenPostOf(posts, "gone", "doubles")).toBe("doubles");
  });

  test("no posts, no post", () => {
    expect(chosenPostOf([], "doubles", undefined)).toBeNull();
  });
});

describe("postProblem", () => {
  const key = "12";
  const none = new Map<string, { listSlug: string | null }>();
  const liveOn = (listSlug: string | null) => new Map([[key, { listSlug }]]);

  test("with no live item, a pick is on its own list's post", () => {
    expect(postProblem({ key, listSlug: "doubles" }, true, "doubles", none)).toBeNull();
    expect(postProblem({ key, listSlug: "spares" }, true, "doubles", none)).toBe("other_post");
  });

  test("Changing to a post with the same copy: the live item decides, not the pick's list", () => {
    const pick = { key, listSlug: "doubles" };
    expect(postProblem(pick, true, "spares", liveOn("spares"))).toBeNull();
    expect(postProblem(pick, true, "doubles", liveOn("spares"))).toBe("other_post");
  });

  test("a copy they offered, on no list, needs no post", () => {
    expect(postProblem({ key, listSlug: "doubles" }, true, "spares", liveOn(null))).toBeNull();
  });

  test("a kept objekt goes on any post", () => {
    const kept = { key, kept: true };
    expect(postProblem({ ...kept, listSlug: null }, true, "doubles", none)).toBeNull();
    expect(
      postProblem({ ...kept, listSlug: "spares" }, true, "doubles", liveOn("spares")),
    ).toBeNull();
  });

  test("a partner with no posts", () => {
    expect(postProblem({ key, listSlug: null }, false, null, none)).toBeNull();
  });
});

describe("startWantOf", () => {
  const wantLists = [
    { slug: "lookingfor", buy: true },
    { slug: "hunting", buy: false },
  ];

  test("a Buy post's want list from matches", () => {
    expect(startWantOf(wantLists, { matchesPost: "lookingfor" })).toBe("lookingfor");
  });

  test("the request's target alone", () => {
    expect(startWantOf(wantLists, { target: "lookingfor" })).toBe("lookingfor");
  });

  test("a want list paired with a post is no start", () => {
    expect(startWantOf(wantLists, { matchesPost: "hunting" })).toBeUndefined();
  });

  test("a slug that is no want list on Trade", () => {
    expect(startWantOf(wantLists, { target: "doubles" })).toBeUndefined();
  });

  test("an added want beats the target", () => {
    const more = [...wantLists, { slug: "other", buy: true }];
    expect(startWantOf(more, { addedWant: "other", target: "lookingfor" })).toBe("other");
  });

  test("a paired added want is no start, whatever the target", () => {
    expect(startWantOf(wantLists, { addedWant: "hunting", target: "lookingfor" })).toBeUndefined();
  });
});

describe("offerOnOf", () => {
  const posts = [
    { slug: "doubles", want: "hunting" },
    { slug: "extras", want: null },
  ];
  const base = { postKey: "doubles", posts, startWant: undefined, newAsk: false, counter: false };

  test("1: a new ask with no posts", () => {
    expect(offerOnOf({ ...base, posts: [], postKey: null, newAsk: true })).toEqual({
      gives: "every",
      input: {},
    });
  });

  test("2: a new ask on a post with a want list", () => {
    expect(offerOnOf({ ...base, newAsk: true })).toEqual({
      gives: { want: "hunting", buy: false },
      input: { post: "doubles" },
    });
  });

  test("3: a new ask on a post without one", () => {
    expect(offerOnOf({ ...base, postKey: "extras", newAsk: true })).toEqual({
      gives: "none",
      input: { post: "extras" },
    });
  });

  test("a start is ignored once You get asks", () => {
    expect(offerOnOf({ ...base, newAsk: true, startWant: "lookingfor" }).gives).toEqual({
      want: "hunting",
      buy: false,
    });
  });

  test("a Buy post under Offer on sends its want list, whatever You get asks", () => {
    const withBuy = [...posts, { slug: "lookingfor", want: null, buy: true }];
    const expected = {
      gives: { want: "lookingfor", buy: true },
      input: { wantList: "lookingfor" },
    };
    expect(offerOnOf({ ...base, posts: withBuy, postKey: "lookingfor" })).toEqual(expected);
    expect(offerOnOf({ ...base, posts: withBuy, postKey: "lookingfor", newAsk: true })).toEqual(
      expected,
    );
  });

  test("a start is ignored while there are Offer on choices", () => {
    expect(offerOnOf({ ...base, startWant: "lookingfor" })).toEqual({
      gives: { want: "hunting", buy: false },
      input: { post: "doubles" },
    });
  });

  test("a start with no posts sends its want list, and with a new ask sends nothing", () => {
    const none = { ...base, posts: [], postKey: null, startWant: "lookingfor" };
    expect(offerOnOf(none)).toEqual({
      gives: { want: "lookingfor", buy: true },
      input: { wantList: "lookingfor" },
    });
    expect(offerOnOf({ ...none, newAsk: true })).toEqual({ gives: "every", input: {} });
  });

  test("4: a counter asking nothing new ignores a start", () => {
    expect(offerOnOf({ ...base, counter: true, startWant: "lookingfor" })).toEqual({
      gives: "every",
      input: {},
    });
  });

  test("6: no ask on a post with a want list", () => {
    expect(offerOnOf(base)).toEqual({
      gives: { want: "hunting", buy: false },
      input: { post: "doubles" },
    });
  });

  test("7: no ask on a post without one", () => {
    expect(offerOnOf({ ...base, postKey: "extras" })).toEqual({
      gives: "none",
      input: { post: "extras" },
    });
  });

  test("8: no ask and no posts", () => {
    expect(offerOnOf({ ...base, posts: [], postKey: null })).toEqual({
      gives: "every",
      input: {},
    });
  });
});

describe("giveRule", () => {
  const on = { wantedOnly: true, wantsOnTrade: true };
  const off = { wantedOnly: false, wantsOnTrade: true };
  const one = { want: "hunting", buy: false };

  test("Setting off: an open post filters nothing, whatever another post says", () => {
    expect(giveRule(on, one, true)).toBeNull();
    expect(giveRule(on, "none", true)).toBeNull();
  });

  test("Switch locked on: a closed post holds gives to its own want list", () => {
    expect(giveRule(off, one, false)).toEqual({ want: "hunting" });
  });

  test("a closed post without a want list takes no objekts", () => {
    expect(giveRule(off, "none", false)).toBe("none");
  });

  test("Counter asking for nothing new: every closed post's want list", () => {
    expect(giveRule(on, "every", undefined)).toBe("all");
  });

  test("Counter when every post is open, or no closed want list on Trade, filters nothing", () => {
    expect(giveRule(off, "every", undefined)).toBeNull();
    expect(giveRule({ ...on, wantsOnTrade: false }, "every", undefined)).toBeNull();
    expect(giveRule(undefined, "every", undefined)).toBeNull();
  });

  test("a server from before the item: its account-wide switch decides", () => {
    expect(giveRule(on, one, undefined)).toEqual({ want: "hunting" });
    expect(giveRule(off, one, undefined)).toBeNull();
  });
});

describe("giveMatch", () => {
  const one = { want: "hunting", buy: false };

  test("Switch locked on: a closed post keeps to its want list, locked", () => {
    expect(giveMatch(one, { want: "hunting" }, "doubles")).toEqual({
      keep: "post",
      wantList: "hunting",
      post: "doubles",
      locked: true,
    });
  });

  test("Counter asking for nothing new: the closed posts' want lists", () => {
    expect(giveMatch("every", "all", null)).toEqual({ keep: "closed" });
  });

  test("a closed post without a want list keeps to nothing", () => {
    expect(giveMatch("none", "none", "extras")).toEqual({ keep: "none" });
  });

  test("Only what they want starts on: an open post keeps to its want list, unlocked", () => {
    expect(giveMatch(one, null, "doubles")).toEqual({
      keep: "post",
      wantList: "hunting",
      post: "doubles",
      locked: false,
    });
  });

  test("Post without a want list: an open one has no switch", () => {
    expect(giveMatch("none", null, "extras")).toEqual({ keep: "none" });
  });

  test("Counter when every post is open: every want list, unlocked", () => {
    expect(giveMatch("every", null, null)).toEqual({ keep: "every" });
  });

  test("a Buy post keeps to its own want list under its name", () => {
    expect(giveMatch({ want: "lookingfor", buy: true }, null, "looking for")).toEqual({
      keep: "post",
      wantList: "lookingfor",
      post: "looking for",
      locked: false,
    });
  });

  test("a want list with no name to show is named by its slug", () => {
    expect(giveMatch({ want: "lookingfor", buy: true }, { want: "lookingfor" }, undefined)).toEqual(
      { keep: "post", wantList: "lookingfor", post: "lookingfor", locked: true },
    );
  });
});

describe("matchInput", () => {
  const post: GiveMatch = { keep: "post", wantList: "hunting", post: "doubles", locked: false };
  const locked: GiveMatch = { ...post, locked: true };

  test("sends no want list while the switch is off, whatever it would keep to", () => {
    const every: GiveMatch[] = [
      post,
      locked,
      { keep: "closed" },
      { keep: "every" },
      { keep: "none" },
    ];
    for (const give of every) expect(matchInput(give, false)).toEqual({ matchOnly: false });
  });
  test("keeps to the post's want list", () => {
    expect(matchInput(post, true)).toEqual({ matchOnly: true, wantList: "hunting" });
    expect(matchInput(locked, true)).toEqual({ matchOnly: true, wantList: "hunting" });
  });
  test("keeps to the closed posts' want lists", () => {
    expect(matchInput({ keep: "closed" }, true)).toEqual({ matchOnly: true, wantedOnly: true });
  });
  test("keeps to every want list with the switch alone", () => {
    expect(matchInput({ keep: "every" }, true)).toEqual({ matchOnly: true });
  });
});

describe("giveLocked", () => {
  const post: GiveMatch = { keep: "post", wantList: "hunting", post: "doubles", locked: false };

  test("locks the closed posts and a post whose rule needs its want list", () => {
    expect(giveLocked({ keep: "closed" })).toBe(true);
    expect(giveLocked({ ...post, locked: true })).toBe(true);
  });
  test("leaves the switch free otherwise", () => {
    expect(giveLocked(post)).toBe(false);
    expect(giveLocked({ keep: "every" })).toBe(false);
    expect(giveLocked({ keep: "none" })).toBe(false);
  });
});

describe("matchOn", () => {
  const post: GiveMatch = { keep: "post", wantList: "hunting", post: "doubles", locked: false };

  test("stays on when locked, even if turned off", () => {
    expect(matchOn({ keep: "closed" }, false)).toBe(true);
    expect(matchOn({ ...post, locked: true }, false)).toBe(true);
  });
  test("is off with no want list, even if it started on before the posts loaded", () => {
    expect(matchOn({ keep: "none" }, true)).toBe(false);
  });
  test("follows the choice otherwise", () => {
    expect(matchOn({ keep: "every" }, true)).toBe(true);
    expect(matchOn({ keep: "every" }, false)).toBe(false);
    expect(matchOn(post, true)).toBe(true);
    expect(matchOn(post, false)).toBe(false);
  });
});

describe("heldPostOf", () => {
  const partner = [
    { postId: 1, lead: "doubles", openToOffers: true },
    { postId: 2, lead: "lookingfor", openToOffers: false },
  ];

  test("by post id, else by the lead's slug the request names", () => {
    expect(heldPostOf(partner, { postId: 2, wantList: "lookingfor" })?.postId).toBe(2);
    expect(heldPostOf(partner, { post: "doubles" })?.postId).toBe(1);
    expect(heldPostOf(partner, { wantList: "lookingfor" })?.postId).toBe(2);
    expect(heldPostOf(partner, {})).toBeUndefined();
    expect(heldPostOf(undefined, { post: "doubles" })).toBeUndefined();
  });
});

describe("giveMarks", () => {
  const pick = (key: string, collectionSlug = key) => ({ key, objektId: key, collectionSlug });
  const none = { ids: new Set<string>(), anyCopy: new Map<string, number>() };
  const one = { want: "hunting", buy: false };
  const off = { wantedOnly: false, wantsOnTrade: false };

  test("Warning on an open post: only the give off the Want, as a warning", () => {
    const level = markLevel(giveRule(off, one, true), one, true);
    expect(level).toBe("warn");
    const marks = giveMarks([pick("88"), pick("1203")], {
      level,
      wanted: new Set(["88"]),
      asked: none,
    });
    expect([...marks]).toEqual([["1203", "warn"]]);
  });

  test("Gives already on the side: a closed post without a want list refuses every give", () => {
    const level = markLevel(giveRule(off, "none", false), "none", false);
    expect(level).toBe("refuse");
    const marks = giveMarks([pick("a"), pick("b")], { level, wanted: "none", asked: none });
    expect([...marks]).toEqual([
      ["a", "refuse"],
      ["b", "refuse"],
    ]);
  });

  test("A post for one set: a give of another set is refused, one the rule wants is not", () => {
    const level = markLevel(giveRule(off, one, false), one, false);
    const marks = giveMarks([pick("cream01"), pick("atom01")], {
      level,
      wanted: new Set(["cream01"]),
      asked: none,
    });
    expect([...marks]).toEqual([["atom01", "refuse"]]);
  });

  test("Counter asking for nothing new: case 4 refuses gives off the closed want lists", () => {
    const on = { wantedOnly: true, wantsOnTrade: true };
    const level = markLevel(giveRule(on, "every", undefined), "every", undefined);
    expect(level).toBe("refuse");
    expect([...giveMarks([pick("x")], { level, wanted: new Set<string>(), asked: none })]).toEqual([
      ["x", "refuse"],
    ]);
  });

  test("Counter when every post is open: no mark", () => {
    expect(markLevel(giveRule(off, "every", undefined), "every", undefined)).toBeNull();
    expect(giveMarks([pick("x")], { level: null, wanted: "none", asked: none }).size).toBe(0);
  });

  test("Counter keeps a give they asked for: no mark, by objekt or by an any-copy ask", () => {
    const asked = { ids: new Set(["88"]), anyCopy: new Map([["jiwoo-108z", 1]]) };
    const marks = giveMarks([pick("88"), pick("501", "jiwoo-108z"), pick("7")], {
      level: "refuse",
      wanted: new Set<string>(),
      asked,
    });
    expect([...marks]).toEqual([["7", "refuse"]]);
  });

  describe("more copies than they want", () => {
    const wanted = new Set(["1", "2", "3", "4"]);
    const four = ["1", "2", "3", "4"].map((id) => pick(id, "lynn-sco"));
    const over = (count: number) => ({ kind: "overCount" as const, count });

    test("the fourth of four is past a count of 3", () => {
      const marks = giveMarks(four, {
        level: "warn",
        wanted,
        wantCounts: { "lynn-sco": 3 },
        asked: none,
      });
      expect([...marks]).toEqual([["4", over(3)]]);
    });

    test("a collection wanted once takes one copy", () => {
      const marks = giveMarks(four.slice(0, 2), {
        level: "warn",
        wanted,
        wantCounts: { "lynn-sco": 1 },
        asked: none,
      });
      expect([...marks]).toEqual([["2", over(1)]]);
    });

    test("a copy they asked for takes up the count first and is never marked", () => {
      const marks = giveMarks(four.slice(0, 2), {
        level: "warn",
        wanted,
        wantCounts: { "lynn-sco": 1 },
        asked: { ids: new Set(["2"]), anyCopy: new Map() },
      });
      expect([...marks]).toEqual([["1", over(1)]]);
    });

    test("an any-copy ask covers one copy, and the next one is past the count", () => {
      const marks = giveMarks(four.slice(0, 2), {
        level: "warn",
        wanted,
        wantCounts: { "lynn-sco": 1 },
        asked: { ids: new Set(), anyCopy: new Map([["lynn-sco", 1]]) },
      });
      expect([...marks]).toEqual([["2", over(1)]]);
    });

    describe("they asked for any two copies", () => {
      const asked = askedOf([{ objektId: null, collectionSlug: "lynn-sco", count: 2 }]);
      const marksOf = (picks: Parameters<typeof giveMarks>[0]) => [
        ...giveMarks(picks, { level: "warn", wanted, wantCounts: { "lynn-sco": 1 }, asked }),
      ];

      test("two copies carry no mark, and the third is past the count", () => {
        expect(marksOf(four.slice(0, 2))).toEqual([]);
        expect(marksOf(four.slice(0, 3))).toEqual([["3", over(1)]]);
      });

      test("before its copies are named, the ask still leaves none for another copy", () => {
        const ask = { key: "any:lynn-sco", objektId: null, collectionSlug: "lynn-sco", count: 2 };
        expect(marksOf([ask, pick("3", "lynn-sco")])).toEqual([["3", over(1)]]);
      });
    });

    test("an objekt they asked for leaves the any-copy ask to another copy", () => {
      const marks = giveMarks(four.slice(0, 3), {
        level: "warn",
        wanted,
        wantCounts: { "lynn-sco": 1 },
        asked: { ids: new Set(["1"]), anyCopy: new Map([["lynn-sco", 1]]) },
      });
      expect([...marks]).toEqual([["3", over(1)]]);
    });

    test("an any-copy ask off their Want marks no copy", () => {
      const marks = giveMarks(four.slice(0, 2), {
        level: "refuse",
        wanted: new Set<string>(),
        wantCounts: {},
        asked: { ids: new Set(), anyCopy: new Map([["lynn-sco", 1]]) },
      });
      expect(marks.size).toBe(0);
    });

    test("a collection only a rule wants has no count, so no mark", () => {
      const marks = giveMarks(four, { level: "warn", wanted, wantCounts: {}, asked: none });
      expect(marks.size).toBe(0);
    });

    test("a copy off their Want keeps that mark and takes up no count", () => {
      const marks = giveMarks([pick("9", "lynn-sco"), pick("1", "lynn-sco")], {
        level: "warn",
        wanted,
        wantCounts: { "lynn-sco": 1 },
        asked: none,
      });
      expect([...marks]).toEqual([["9", "warn"]]);
    });

    test("on a closed post it still only warns", () => {
      const marks = giveMarks(four.slice(0, 2), {
        level: "refuse",
        wanted,
        wantCounts: { "lynn-sco": 1 },
        asked: none,
      });
      expect([...marks]).toEqual([["2", over(1)]]);
    });
  });

  test("nothing is marked while the Want is unknown, or from a server that says nothing", () => {
    expect(giveMarks([pick("x")], { level: "warn", wanted: undefined, asked: none }).size).toBe(0);
    expect(markLevel(null, one, undefined)).toBeNull();
  });
});

describe("Offer on by post id", () => {
  const lists = [
    { slug: "doubles", name: "doubles", type: "have" as const, want: "hunting" },
    { slug: "sale", name: "for sale", type: "sale" as const, want: null },
  ];
  const wantLists = [
    { slug: "lookingfor", name: "looking for", buy: true },
    { slug: "hunting", name: "hunting", buy: false },
  ];
  const posts = [
    {
      postId: 1000200,
      lead: "doubles",
      want: "hunting",
      buy: false,
      openToOffers: true,
      tags: ["wtt" as const, "wtb" as const],
      number: 3,
    },
    { postId: 1000300, lead: "doubles", want: null, buy: false, openToOffers: true },
    { postId: 1000201, lead: "sale", want: null, buy: false, openToOffers: false },
    {
      postId: 1000100,
      lead: "lookingfor",
      want: null,
      buy: true,
      openToOffers: true,
      tags: ["wtt" as const],
      number: 7,
    },
  ];
  const choices = postChoicesOf({ lists, wantLists, posts }, { lists: true, buy: true });

  test("one choice per post, keyed by its id, named by its lead", () => {
    expect(choices.map((c) => [postKeyOf(c), c.slug, c.name, c.type, c.want, c.buy])).toEqual([
      ["1000200", "doubles", "doubles", "have", "hunting", false],
      ["1000300", "doubles", "doubles", "have", null, false],
      ["1000201", "sale", "for sale", "sale", null, false],
      ["1000100", "lookingfor", "looking for", "want", null, true],
    ]);
  });

  test("a choice carries its post's tags and number, a Buy post too, or none from an older server", () => {
    expect(choices.map((c) => [c.tags, c.number])).toEqual([
      [["wtt", "wtb"], 3],
      [undefined, undefined],
      [undefined, undefined],
      [["wtt"], 7],
    ]);
  });

  test("a counter offers no Buy post, and a partner asked by collection no list post", () => {
    expect(postChoicesOf({ lists, wantLists, posts }, { lists: true, buy: false })).toHaveLength(3);
    expect(
      postChoicesOf({ lists, wantLists, posts }, { lists: false, buy: true }).map(postKeyOf),
    ).toEqual(["1000100"]);
  });

  test("from a server before posts, choices are the lists, keyed by slug", () => {
    const old = postChoicesOf({ lists, wantLists }, { lists: true, buy: true });
    expect(old.map((c) => [postKeyOf(c), c.postId])).toEqual([
      ["doubles", null],
      ["sale", null],
      ["lookingfor", null],
    ]);
  });

  test("opens on the post the builder started from, then the matches' post, then the added one", () => {
    const from = { startPost: 1000300, matchesPostId: 1000201, addedPostId: 1000100 };
    expect(openPostOf(choices, from)).toBe("1000300");
    expect(openPostOf(choices, { ...from, startPost: undefined })).toBe("1000201");
    expect(openPostOf(choices, { addedPostId: 1000100 })).toBe("1000100");
  });

  test("the start and a row's matches win over the suggestion's post, as by slug before", () => {
    expect(openPostOf(choices, { startList: "sale", addedPostId: 1000200 })).toBe("1000201");
    expect(openPostOf(choices, { matchesPost: "sale", addedPostId: 1000100 })).toBe("1000201");
    expect(
      openPostOf(choices, { startList: "sale", matchesPostId: 1000300, addedPostId: 1000200 }),
    ).toBe("1000201");
  });

  test("an id among no choice falls to the slug inputs", () => {
    expect(openPostOf(choices, { startPost: 42, startList: "sale" })).toBe("1000201");
    expect(openPostOf(choices, { matchesPostId: 42 })).toBe("1000200");
  });

  test("the chosen key is kept only while it is a choice", () => {
    expect(chosenPostOf(choices, "1000300", "1000200")).toBe("1000300");
    expect(chosenPostOf(choices, "doubles", "1000200")).toBe("1000200");
  });

  test("the request names the post by id and by its lead's slug", () => {
    const base = { posts: choices, startWant: undefined, newAsk: true, counter: false };
    expect(offerOnOf({ ...base, postKey: "1000300" })).toEqual({
      gives: "none",
      input: { postId: 1000300, post: "doubles" },
    });
    expect(offerOnOf({ ...base, postKey: "1000200" })).toEqual({
      gives: { want: "hunting", buy: false },
      input: { postId: 1000200, post: "doubles" },
    });
    expect(offerOnOf({ ...base, postKey: "1000100", newAsk: false })).toEqual({
      gives: { want: "lookingfor", buy: true },
      input: { postId: 1000100, wantList: "lookingfor" },
    });
  });

  test("a choice with no post id sends the slug alone", () => {
    const old = postChoicesOf({ lists, wantLists }, { lists: true, buy: true });
    expect(
      offerOnOf({
        posts: old,
        postKey: "doubles",
        startWant: undefined,
        newAsk: true,
        counter: false,
      }).input,
    ).toEqual({ post: "doubles" });
  });
});

describe("mayLeaveEmpty", () => {
  const post = (...tags: ("wts" | "wtt" | "wtb")[]) => ({ tags });

  test.each<[string, Parameters<typeof mayLeaveEmpty>, { give: boolean; get: boolean }]>([
    ["WTS", [post("wts"), null], { give: true, get: false }],
    ["WTT", [post("wtt"), null], { give: false, get: false }],
    ["WTT and WTB", [post("wtt", "wtb"), null], { give: false, get: true }],
    ["WTB", [post("wtb"), null], { give: false, get: true }],
    ["WTS and WTT", [post("wts", "wtt"), null], { give: true, get: false }],
    ["closed with no want list", [post("wtt"), "none"], { give: true, get: false }],
    ["no post", [undefined, null], { give: true, get: true }],
    ["tags not read", [{}, null], { give: true, get: true }],
  ])("%s", (_, args, hints) => {
    expect(mayLeaveEmpty(...args)).toEqual(hints);
  });
});

describe("wantPostLineOf", () => {
  test("a post open to buying only", () => {
    expect(wantPostLineOf(["wtb"])).toBe("buying");
  });

  test("a post open to swaps only", () => {
    expect(wantPostLineOf(["wtt"])).toBe("swaps");
  });

  test("a post open to swaps or buying", () => {
    expect(wantPostLineOf(["wtt", "wtb"])).toBe("swaps_or_buying");
  });

  test("no tags, as from an older server", () => {
    expect(wantPostLineOf(undefined)).toBe("untagged");
    expect(wantPostLineOf([])).toBe("untagged");
  });
});

describe("giveMarks by version", () => {
  const give = (key: string, reprint?: true) => ({
    key,
    objektId: key,
    collectionSlug: "x",
    reprint,
  });
  const picks = [give("a"), give("b"), give("c", true), give("d", true)];
  const marked = (wantCounts: Record<string, number>) => [
    ...giveMarks(picks, {
      level: "warn",
      wanted: new Set(picks.map((pick) => pick.key)),
      wantCounts,
      asked: { ids: new Set(), anyCopy: new Map() },
    }),
  ];

  test("each version counts against its own", () => {
    expect(marked({ "x#original": 1, "x#reprint": 2 })).toEqual([
      ["b", { kind: "overCount", count: 1 }],
    ]);
  });

  test("a record with slugs only counts them together", () => {
    expect(marked({ x: 3 })).toEqual([["d", { kind: "overCount", count: 3 }]]);
  });
});
