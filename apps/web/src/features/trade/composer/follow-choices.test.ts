import { describe, expect, test } from "bun:test";

import { type PlanList, postGroupOf } from "@repo/api/schemas/trade-post";

import { followChoices } from "./follow-choices";

const list = (over: Partial<PlanList> & Pick<PlanList, "id" | "slug" | "listType">): PlanList => ({
  name: over.slug,
  linkedListId: null,
  discoverable: false,
  isProfileBind: true,
  matchSale: true,
  matchHave: true,
  takesSwaps: false,
  ...over,
});

const pick = (choices: ReturnType<typeof followChoices>, slug: string) =>
  choices.find((choice) => choice.list.slug === slug);

describe("followChoices", () => {
  test("only shelf lists of the side's type, never a post's own", () => {
    const lists = [
      list({ id: 1, slug: "spares", listType: "have" }),
      list({ id: 2, slug: "own", listType: "have", postOnly: true }),
      list({ id: 3, slug: "hunt", listType: "want", isProfileBind: false }),
    ];
    expect(followChoices(lists, "have", "swap", null, false, []).map((c) => c.list.slug)).toEqual([
      "spares",
    ]);
    expect(followChoices(lists, "want", "swap", null, false, []).map((c) => c.list.slug)).toEqual([
      "hunt",
    ]);
  });

  test("an unbound have list is blocked for its profile", () => {
    const lists = [list({ id: 1, slug: "loose", listType: "have", isProfileBind: false })];
    expect(pick(followChoices(lists, "have", "swap", null, false, []), "loose")?.block).toEqual({
      reason: "needs_profile",
    });
  });

  test("a want list in a Buy post on Trade is blocked with that post's anchor", () => {
    const lists = [
      list({
        id: 1,
        slug: "store-hunt",
        listType: "want",
        isProfileBind: false,
        discoverable: true,
      }),
    ];
    expect(
      pick(followChoices(lists, "want", "swap", null, false, []), "store-hunt")?.block,
    ).toEqual({ reason: "in_post", slug: "store-hunt" });
  });

  test("a list whose partner is in another post is blocked on a Swap with the other side empty", () => {
    const lists = [
      list({ id: 1, slug: "spares", listType: "have", discoverable: true, linkedListId: 2 }),
      list({ id: 2, slug: "hunt", listType: "want", isProfileBind: false, linkedListId: 1 }),
    ];
    expect(pick(followChoices(lists, "want", "swap", null, false, []), "hunt")?.block).toEqual({
      reason: "partner_in_post",
      slug: "spares",
      partner: "spares",
    });
    expect(pick(followChoices(lists, "want", "swap", null, true, []), "hunt")?.block).toBeNull();
  });

  test("the edited post's own lists are not blocked", () => {
    const lists = [list({ id: 1, slug: "spares", listType: "have", discoverable: true })];
    expect(pick(followChoices(lists, "have", "swap", "spares", false, []), "spares")?.block).toBe(
      null,
    );
  });

  test("the lists of a post put back on Trade meanwhile are not blocked for its own composer", () => {
    const lists = [list({ id: 1, slug: "spares", listType: "have", discoverable: true })];
    const choices = followChoices(
      lists,
      "have",
      "swap",
      null,
      false,
      [],
      postGroupOf(lists, () => true),
    );
    expect(pick(choices, "spares")?.block).toBeNull();
  });

  test("a list in a post off Trade says posting brings that post back", () => {
    const lists = [list({ id: 1, slug: "store-hunt", listType: "want", isProfileBind: false })];
    const choice = pick(
      followChoices(lists, "want", "buy", null, false, [
        { slug: "store-hunt", title: "Store run #P-004" },
      ]),
      "store-hunt",
    );
    expect(choice).toMatchObject({ block: null, bringsBack: "Store run #P-004" });
    expect(
      pick(followChoices(lists, "want", "buy", null, false, []), "store-hunt")?.bringsBack,
    ).toBeNull();
  });
});
