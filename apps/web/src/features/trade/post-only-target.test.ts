import { describe, expect, test } from "bun:test";

import type { PlanList } from "@repo/api/schemas/trade-post";

import { postOnlyTarget } from "./post-only-target";

const list = {
  slug: "abc",
  postOnly: true,
  discoverable: true,
  profileAddress: "0xAbC",
  linkedList: null,
  tradeHandle: null,
};

const owned = (extra: Partial<PlanList> = {}): PlanList => ({
  id: 1,
  slug: "abc",
  name: "#P-001",
  listType: "have",
  linkedListId: null,
  discoverable: true,
  isProfileBind: true,
  matchSale: true,
  matchHave: true,
  takesSwaps: false,
  postOnly: true,
  ...extra,
});

describe("postOnlyTarget", () => {
  test("a shelf list has its own page", () => {
    expect(postOnlyTarget({ ...list, postOnly: false }, null)).toBeNull();
  });

  test("the owner of a list in a post on Trade goes to Edit post", () => {
    expect(postOnlyTarget(list, [owned()])).toEqual({
      to: "/trade/new",
      search: { kind: "swap", have: "abc", edit: "abc" },
    });
  });

  test("the owner of a draft goes to Browse", () => {
    expect(postOnlyTarget(list, [owned({ discoverable: false })])).toEqual({ to: "/trade" });
  });

  test("anyone else goes to the post page while it is on Trade", () => {
    expect(postOnlyTarget(list, null)).toMatchObject({
      to: "/trade/@{$handle}/$slug",
      params: { handle: "0xabc", slug: "abc" },
    });
  });

  test("anyone else gets not found once it is off Trade", () => {
    expect(postOnlyTarget({ ...list, discoverable: false }, [])).toBe("not-found");
  });
});
