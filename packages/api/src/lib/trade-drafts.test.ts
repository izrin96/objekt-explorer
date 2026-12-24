import { describe, expect, test } from "bun:test";

import { type DraftRow, draftItemIds, notPostedOf } from "./trade-drafts";

let next = 1;
const row = (extra: Partial<DraftRow> = {}): DraftRow => {
  const id = next++;
  return {
    id,
    slug: `s${id}`,
    listName: "#P-001",
    postOnly: true,
    listType: "have",
    matchHave: true,
    matchSale: false,
    takesSwaps: false,
    createdAt: "2026-11-29T10:00:00.000Z",
    updatedAt: "2026-11-29T10:00:00.000Z",
    count: 0,
    rules: 0,
    missingSets: 0,
    postId: null,
    number: null,
    name: null,
    openToOffers: null,
    onTrade: false,
    ...extra,
  };
};

describe("notPostedOf, drafts", () => {
  test("a have side makes a Swap", () => {
    const [item] = notPostedOf([row({ slug: "h" })]);
    expect(item?.start).toEqual({
      kind: "swap",
      have: "h",
      want: null,
      sale: null,
      alsoPay: false,
      alsoSwap: false,
    });
    expect(item?.number).toBeNull();
    expect(item?.key).toBe("h");
  });

  test("a sale side makes a Sell, also swap when a want side is there", () => {
    const items = notPostedOf([
      row({ slug: "s", listType: "sale" }),
      row({ slug: "w", listType: "want", matchSale: true }),
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]?.start).toMatchObject({
      kind: "sell",
      sale: "s",
      want: "w",
      alsoSwap: true,
      alsoPay: true,
    });
  });

  test("a sale list that takes swaps is also swap without a want side", () => {
    const [item] = notPostedOf([row({ listType: "sale", takesSwaps: true })]);
    expect(item?.start).toMatchObject({ kind: "sell", alsoSwap: true });
    const [plain] = notPostedOf([row({ listType: "sale" })]);
    expect(plain?.start).toMatchObject({ kind: "sell", alsoSwap: false });
  });

  test("a want side alone is a Swap when it matches haves, else a Buy", () => {
    const [swap] = notPostedOf([row({ listType: "want", matchHave: true, matchSale: true })]);
    expect(swap?.start).toMatchObject({ kind: "swap", alsoPay: true });
    const [buy] = notPostedOf([row({ listType: "want", matchHave: false, matchSale: true })]);
    expect(buy?.start).toMatchObject({ kind: "buy", alsoPay: false });
  });

  test("lists made together are one draft; lists made apart are two", () => {
    const items = notPostedOf([
      row({ listType: "have" }),
      row({ listType: "want" }),
      row({ listType: "have", createdAt: "2026-11-29T11:00:00.000Z" }),
    ]);
    expect(items.map((item) => item.sides.length).toSorted((a, b) => a - b)).toEqual([1, 2]);
  });

  test("a group with two lists of one role splits, repeating the other roles once each", () => {
    const items = notPostedOf([
      row({ slug: "h1", listType: "have" }),
      row({ slug: "h2", listType: "have" }),
      row({ slug: "w", listType: "want" }),
    ]);
    expect(items).toHaveLength(2);
    expect(items.map((item) => item.start.have).toSorted((a, b) => a!.localeCompare(b!))).toEqual([
      "h1",
      "h2",
    ]);
    for (const item of items) {
      expect(item.start.want).toBe("w");
      expect(item.sides.map((side) => side.role)).toEqual(["have", "want"]);
    }
  });

  test("newest update first", () => {
    const items = notPostedOf([
      row({ slug: "old", createdAt: "a", updatedAt: "2026-11-01T00:00:00.000Z" }),
      row({ slug: "new", createdAt: "b", updatedAt: "2026-11-20T00:00:00.000Z" }),
    ]);
    expect(items.map((item) => item.key)).toEqual(["new", "old"]);
  });

  test("a side carries its counts", () => {
    const [item] = notPostedOf([row({ slug: "w", listType: "want", count: 4, rules: 2 })]);
    expect(item?.sides).toEqual([
      { role: "want", slug: "w", count: 4, rules: 2, follows: false, listName: null },
    ]);
  });
});

describe("notPostedOf, posts off Trade", () => {
  test("a new post off Trade is listed with its number", () => {
    const items = notPostedOf([
      row({ slug: "h", postId: 9, number: 7 }),
      row({ slug: "w", listType: "want", postId: 9, number: 7 }),
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ number: 7, key: "h" });
    expect(items[0]?.sides).toHaveLength(2);
  });

  test("a named post off Trade carries its name; a draft has none", () => {
    const [posted] = notPostedOf([row({ slug: "h", postId: 9, number: 7, name: "Spares" })]);
    expect(posted?.name).toBe("Spares");
    expect(notPostedOf([row({ slug: "d" })])[0]?.name).toBeNull();
  });

  test("a new post off Trade carries its row's Want item; a draft stores none", () => {
    const [closed] = notPostedOf([row({ slug: "h", postId: 9, number: 7, openToOffers: false })]);
    expect(closed?.openToOffers).toBe(false);
    const [open] = notPostedOf([row({ slug: "o", postId: 10, number: 8, openToOffers: true })]);
    expect(open?.openToOffers).toBe(true);
    expect(notPostedOf([row({ slug: "d" })])[0]?.openToOffers).toBeNull();
  });

  test("a row on Trade gives no item", () => {
    expect(notPostedOf([row({ postId: 9, number: 7, onTrade: true })])).toEqual([]);
  });

  test("a mixed row gives one item, its shelf side following its list", () => {
    const items = notPostedOf([
      row({ slug: "spares", postId: 9, number: 7, postOnly: false, listName: "spares" }),
      row({ slug: "w", listType: "want", postId: 9, number: 7 }),
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]?.number).toBe(7);
    expect(items[0]?.sides).toEqual([
      { role: "have", slug: "spares", count: 0, rules: 0, follows: true, listName: "spares" },
      { role: "want", slug: "w", count: 0, rules: 0, follows: false, listName: null },
    ]);
  });

  test("an all-shelf row gives one item with both sides following", () => {
    const items = notPostedOf([
      row({ slug: "spares", postId: 9, number: 3, postOnly: false, listName: "spares" }),
      row({
        slug: "hunt",
        listType: "want",
        postId: 9,
        number: 3,
        postOnly: false,
        listName: "binary hunt",
      }),
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]?.start).toMatchObject({ kind: "swap", have: "spares", want: "hunt" });
    expect(items[0]?.sides.map((side) => [side.follows, side.listName])).toEqual([
      [true, "spares"],
      [true, "binary hunt"],
    ]);
  });

  test("a row with a side on Trade gives no item, shelf or not", () => {
    expect(
      notPostedOf([
        row({ slug: "spares", postId: 9, number: 3, postOnly: false, onTrade: true }),
        row({ slug: "w", listType: "want", postId: 9, number: 3, onTrade: true }),
      ]),
    ).toEqual([]);
  });

  test("a shelf list in no row is no draft", () => {
    expect(notPostedOf([row({ slug: "spares", postOnly: false })])).toEqual([]);
  });

  test("drafts split as before beside a post off Trade", () => {
    const items = notPostedOf([
      row({ slug: "d1", listType: "have" }),
      row({ slug: "d2", listType: "have" }),
      row({ slug: "spares", postId: 9, number: 3, postOnly: false, listName: "spares" }),
    ]);
    expect(items.map((item) => item.number)).toEqual([null, null, 3]);
  });
});

describe("draftItemIds", () => {
  test("a one-item draft deletes every list", () => {
    const have = row({ slug: "h" });
    const want = row({ slug: "w", listType: "want" });
    expect(draftItemIds([have, want], "h")).toEqual([have.id, want.id]);
  });

  test("an item of a split draft deletes only its own lists", () => {
    const sale1 = row({ slug: "s1", listType: "sale" });
    const sale2 = row({ slug: "s2", listType: "sale" });
    const want = row({ slug: "w", listType: "want" });
    expect(draftItemIds([sale1, sale2, want], "s2")).toEqual([sale2.id]);
  });

  test("a list the group does not hold names nothing", () => {
    expect(draftItemIds([row({ slug: "h" })], "x")).toEqual([]);
  });
});

describe("notPostedOf, sets", () => {
  test("an item counts the sets missing an objekt on each of its sides", () => {
    const items = notPostedOf([
      row({ slug: "s", listType: "sale", missingSets: 2 }),
      row({ slug: "w", listType: "want" }),
      row({ slug: "h", createdAt: "2026-11-28T10:00:00.000Z", missingSets: 1 }),
    ]);
    expect(Object.fromEntries(items.map((item) => [item.key, item.missingSets]))).toEqual({
      h: 1,
      s: 2,
    });
  });
});
