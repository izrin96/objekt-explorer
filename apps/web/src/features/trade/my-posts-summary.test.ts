import { describe, expect, test } from "bun:test";

import { ownEmptyKind, postShown, summarizePosts } from "./my-posts-summary";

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
      shownByDefault: true,
    });
  });

  test("nothing idle or empty starts hidden", () => {
    expect(summarizePosts([listed, listed])).toMatchObject({ listed: 2, shownByDefault: false });
  });

  test("a post with nothing left is counted apart and starts shown", () => {
    expect(summarizePosts([listed, empty])).toMatchObject({
      listed: 1,
      idle: 0,
      empty: 1,
      overall: "listed",
      shownByDefault: true,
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
      shownByDefault: false,
    });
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
