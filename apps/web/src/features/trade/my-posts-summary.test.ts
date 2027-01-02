import { describe, expect, test } from "bun:test";

import { ownEmptyKind, postShown, startsShown, summarizePosts } from "./my-posts-summary";

const listed = { listed: true, empty: false, tradeBlocked: false };
const idle = { ...listed, listed: false };
const empty = { ...listed, empty: true };
const blocked = { ...listed, tradeBlocked: true };

describe("postShown", () => {
  test("each state alone", () => {
    expect([listed, idle, empty, blocked].map(postShown)).toEqual([
      "listed",
      "idle",
      "empty",
      "hidden",
    ]);
  });

  test("nothing left wins over idle: a bump wouldn't bring it back", () => {
    expect(postShown({ ...empty, listed: false })).toBe("empty");
  });

  test("a trade block wins over everything", () => {
    expect(postShown({ listed: false, empty: true, tradeBlocked: true })).toBe("hidden");
  });
});

describe("summarizePosts", () => {
  test("six posts, one idle", () => {
    expect(summarizePosts([listed, listed, listed, listed, listed, idle])).toMatchObject({
      listed: 5,
      idle: 1,
      empty: 0,
      overall: "listed",
    });
  });

  test("a post with nothing left is counted apart", () => {
    expect(summarizePosts([listed, empty])).toMatchObject({
      listed: 1,
      idle: 0,
      empty: 1,
      overall: "listed",
    });
  });

  test("none listed: an idle post comes before an empty one", () => {
    expect(summarizePosts([empty, idle]).overall).toBe("idle");
    expect(summarizePosts([empty, { ...empty, listed: false }]).overall).toBe("empty");
  });

  test("under a trade block nothing is listed, idle or empty", () => {
    const posts = [blocked, { ...idle, tradeBlocked: true }, { ...empty, tradeBlocked: true }];
    expect(summarizePosts(posts)).toEqual({
      listed: 0,
      idle: 0,
      empty: 0,
      hidden: 3,
      overall: "hidden",
    });
  });
});

describe("startsShown", () => {
  test("listed posts start hidden, with or without one not on Trade", () => {
    expect([startsShown([listed, listed], 0), startsShown([listed, listed], 1)]).toEqual([
      false,
      false,
    ]);
  });

  test("an idle or empty post starts shown", () => {
    expect([startsShown([listed, idle], 0), startsShown([listed, empty], 1)]).toEqual([true, true]);
  });

  test("a trade block alone starts hidden", () => {
    expect(startsShown([blocked], 1)).toBe(false);
  });

  test("nothing on Trade starts shown only when something is off it", () => {
    expect([startsShown([], 0), startsShown([], 3)]).toEqual([false, true]);
  });
});

describe("ownEmptyKind", () => {
  test("no posts", () => {
    expect(ownEmptyKind([])).toBe("none");
  });

  test("a trade block wins over idle and listed posts", () => {
    expect(ownEmptyKind([{ ...idle, tradeBlocked: true }])).toBe("blocked");
    expect(ownEmptyKind([blocked])).toBe("blocked");
  });

  test("every post idle", () => {
    expect(ownEmptyKind([idle, idle])).toBe("idle");
    expect(ownEmptyKind([empty, idle])).toBe("idle");
  });

  test("listed but nothing left to show", () => {
    expect(ownEmptyKind([listed, idle])).toBe("empty");
    expect(ownEmptyKind([empty, { ...empty, listed: false }])).toBe("empty");
  });
});
