import { describe, expect, test } from "bun:test";

import { postChoicesOf } from "./post-choice";

describe("a post's own name and text in Offer on", () => {
  const lists = [{ slug: "doubles", name: "doubles", type: "have" as const, want: null }];
  const wantLists = [{ slug: "wants", name: "looking for", buy: true }];
  const post = { want: null, openToOffers: true };
  const shown = (more: { name?: string; text?: string }) =>
    postChoicesOf(
      {
        lists,
        wantLists,
        posts: [
          { ...post, ...more, postId: 1, lead: "doubles", buy: false },
          { ...post, ...more, postId: 2, lead: "wants", buy: true },
        ],
      },
      { lists: true, buy: true },
    ).map((choice) => [choice.name, choice.text]);

  test("the post's own name wins over its list's", () => {
    expect(shown({ name: "RS trade", text: "rs only" })).toEqual([
      ["RS trade", "rs only"],
      ["RS trade", "rs only"],
    ]);
  });

  test("without them, the list's name and no text", () => {
    expect(shown({})).toEqual([
      ["doubles", undefined],
      ["looking for", undefined],
    ]);
  });
});
