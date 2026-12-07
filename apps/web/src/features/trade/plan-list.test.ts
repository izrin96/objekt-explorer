import { describe, expect, test } from "bun:test";

import { fromPartial } from "@total-typescript/shoehorn";

import { toPlanList } from "./plan-list";

describe("toPlanList", () => {
  test("carries a full list over", () => {
    const list = fromPartial<Parameters<typeof toPlanList>[0]>({
      id: 1,
      slug: "have",
      name: "Have",
      listType: "have",
      linkedList: { id: 2 },
      discoverable: true,
      isProfileBind: true,
      matchSale: false,
      matchHave: false,
      takesSwaps: true,
      openToOffers: false,
    });
    expect(toPlanList(list)).toEqual({
      id: 1,
      slug: "have",
      name: "Have",
      listType: "have",
      linkedListId: 2,
      discoverable: true,
      isProfileBind: true,
      matchSale: false,
      matchHave: false,
      takesSwaps: true,
      postOnly: false,
      openToOffers: false,
    });
  });

  test("a list without postOnly maps to false, and a post-only list keeps it", () => {
    const base = { id: 1, slug: "a", name: "A", listType: "have", isProfileBind: true } as const;
    expect(toPlanList(fromPartial<Parameters<typeof toPlanList>[0]>(base)).postOnly).toBe(false);
    expect(
      toPlanList(fromPartial<Parameters<typeof toPlanList>[0]>({ ...base, postOnly: true }))
        .postOnly,
    ).toBe(true);
  });

  test("a list in no row, or from a server before the item, has no Want item to seed", () => {
    const base = { id: 1, slug: "a", name: "A", listType: "have", isProfileBind: true } as const;
    expect(toPlanList(fromPartial<Parameters<typeof toPlanList>[0]>(base)).openToOffers).toBe(null);
  });

  test("a want list from before Open to is open to both and takes no swaps", () => {
    const list = fromPartial<Parameters<typeof toPlanList>[0]>({
      id: 1,
      slug: "want",
      name: "Want",
      listType: "want",
      linkedList: null,
      isProfileBind: false,
    });
    expect(toPlanList(list)).toMatchObject({
      linkedListId: null,
      discoverable: false,
      matchSale: true,
      matchHave: true,
      takesSwaps: false,
    });
  });
});
