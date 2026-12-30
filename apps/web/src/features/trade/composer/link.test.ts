import { describe, expect, test } from "bun:test";

import { type PlanList, startForList, startForPost } from "@repo/api/schemas/trade-post";

import { parseSearch, stringifySearch } from "@/features/filters/search-params";

import {
  NEW_POST,
  composerSearch,
  composerSearchSchema,
  picksChanged,
  resolveStart,
  returnAfter,
  saveUnchanged,
  returnPath,
  startAgain,
} from "./link";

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

const LISTS = [
  list({
    id: 1,
    slug: "binary-sale",
    listType: "sale",
    linkedListId: 2,
    discoverable: true,
    takesSwaps: true,
  }),
  list({
    id: 2,
    slug: "binary-hunt",
    listType: "want",
    linkedListId: 1,
    discoverable: true,
    isProfileBind: false,
  }),
  list({ id: 3, slug: "spares", listType: "have" }),
];

describe("composerSearch", () => {
  test("a new post links with no search", () => {
    expect(composerSearch(NEW_POST)).toEqual({});
  });

  test("an edit carries its picks, with replaces as edit, and round-trips", () => {
    const start = {
      kind: "sell" as const,
      have: null,
      want: "binary-hunt",
      sale: "binary-sale",
      alsoPay: true,
      alsoSwap: true,
      replaces: "binary-sale",
    };
    const search = composerSearch(start, "/list/binary-sale");
    expect(search).toEqual({
      kind: "sell",
      want: "binary-hunt",
      sale: "binary-sale",
      alsoPay: true,
      alsoSwap: true,
      edit: "binary-sale",
      from: "/list/binary-sale",
    });
    expect(resolveStart(composerSearchSchema.parse(search), LISTS)).toEqual(start);
  });

  test("its flags survive the URL, where the router hands them back as strings", () => {
    const start = {
      kind: "sell" as const,
      have: null,
      want: "binary-hunt",
      sale: "binary-sale",
      alsoPay: true,
      alsoSwap: true,
      replaces: "binary-sale",
    };
    const url = stringifySearch(composerSearch(start, "/list/binary-sale"));
    const parsed = composerSearchSchema.parse(parseSearch(url));
    expect(parsed.alsoPay).toBe(true);
    expect(parsed.alsoSwap).toBe(true);
    expect(resolveStart(parsed, LISTS)).toEqual(start);
  });

  test("an off-site from is left out", () => {
    expect(composerSearch(NEW_POST, "//evil.example")).toEqual({});
    expect(composerSearch(NEW_POST, "https://evil.example")).toEqual({});
  });
});

describe("composerSearchSchema", () => {
  test("a bad value falls back instead of failing the page", () => {
    const parsed = composerSearchSchema.parse({
      kind: "trade",
      have: "",
      alsoPay: 1,
      from: "/\\evil.example",
    });
    expect(parsed).toEqual({
      kind: undefined,
      have: undefined,
      want: undefined,
      sale: undefined,
      alsoPay: undefined,
      alsoSwap: undefined,
      edit: undefined,
      from: undefined,
    });
    expect(resolveStart(parsed, LISTS)).toEqual(NEW_POST);
  });

  test("a same-origin from is kept, with its search", () => {
    expect(composerSearchSchema.parse({ from: "/trade/for-you?match=mutual" }).from).toBe(
      "/trade/for-you?match=mutual",
    );
  });
});

describe("resolveStart", () => {
  test("drops a slug that isn't one of the viewer's lists of that side's type", () => {
    const start = resolveStart({ kind: "swap", have: "binary-hunt", want: "someone-elses" }, LISTS);
    expect(start).toEqual({ ...NEW_POST, kind: "swap" });
  });

  test("drops an edit that names none of the viewer's posts", () => {
    expect(resolveStart({ kind: "swap", have: "spares", edit: "spares" }, LISTS)).toEqual({
      ...NEW_POST,
      kind: "swap",
      have: "spares",
    });
  });

  test("an old Post it link keeps the viewer's shelf list, which the side then follows", () => {
    expect(resolveStart({ kind: "swap", have: "spares" }, LISTS)).toEqual({
      ...NEW_POST,
      kind: "swap",
      have: "spares",
    });
  });

  test("a shelf list of another type still drops", () => {
    expect(resolveStart({ kind: "swap", have: "binary-sale", want: "spares" }, LISTS)).toEqual({
      ...NEW_POST,
      kind: "swap",
    });
  });

  test("a post-only list of that type resolves", () => {
    const lists = [...LISTS, list({ id: 9, slug: "draft-have", listType: "have", postOnly: true })];
    expect(resolveStart({ kind: "swap", have: "draft-have" }, lists)).toEqual({
      ...NEW_POST,
      kind: "swap",
      have: "draft-have",
    });
  });

  test("an edit start keeps the lists of the post it names", () => {
    expect(
      resolveStart(
        { kind: "sell", sale: "binary-sale", want: "binary-hunt", edit: "binary-sale" },
        LISTS,
      ),
    ).toMatchObject({
      kind: "sell",
      sale: "binary-sale",
      want: "binary-hunt",
      replaces: "binary-sale",
    });
  });

  test("an edit link without picks opens on the post as it stands", () => {
    expect(resolveStart({ edit: "binary-sale" }, LISTS)).toEqual({
      kind: "sell",
      have: null,
      want: "binary-hunt",
      sale: "binary-sale",
      alsoPay: true,
      alsoSwap: true,
      replaces: "binary-sale",
    });
  });
});

describe("again", () => {
  const start = {
    ...NEW_POST,
    kind: "swap" as const,
    have: "spares",
    want: "binary-hunt",
    again: 7,
  };

  test("Post again's number survives the URL", () => {
    const url = stringifySearch(composerSearch(start, "/trade"));
    expect(resolveStart(composerSearchSchema.parse(parseSearch(url)), LISTS)).toEqual(start);
  });

  test("Continue and New post carry none", () => {
    const { again: _, ...draft } = start;
    expect(composerSearch({ ...draft, again: undefined })).not.toHaveProperty("again");
    expect(resolveStart(composerSearch(draft), LISTS)).not.toHaveProperty("again");
  });

  test("edit wins over again in one URL, and a start never sends both", () => {
    const search = composerSearchSchema.parse(parseSearch("?edit=binary-sale&again=7"));
    const resolved = resolveStart(search, LISTS);
    expect(resolved.replaces).toBe("binary-sale");
    expect(resolved).not.toHaveProperty("again");
    expect(
      resolveStart(composerSearchSchema.parse({ edit: "gone", again: "7" }), LISTS),
    ).not.toHaveProperty("again");
    expect(composerSearch({ ...start, replaces: "binary-sale" })).not.toHaveProperty("again");
  });

  test("a value that is no post number is dropped", () => {
    for (const again of ["0", "-7", "1.5", "x", "", "99999999999"]) {
      expect(composerSearchSchema.parse({ again }).again).toBeUndefined();
    }
  });
});

describe("startAgain", () => {
  const lists = [
    list({ id: 1, slug: "spares", listType: "have", linkedListId: 2 }),
    list({ id: 2, slug: "hunt", listType: "want", linkedListId: 1, isProfileBind: false }),
  ];
  const item = (number: number | null, ...slugs: string[]) => ({
    number,
    sides: slugs.map((slug) => ({ slug })),
  });

  test("a list page opens the post off Trade that holds its list", () => {
    const start = startForList(lists, "hunt");
    expect(startAgain(start, [item(3, "other"), item(7, "spares", "hunt")])).toEqual({
      ...start,
      again: 7,
    });
  });

  test("a list in no post off Trade, or only in a post not yet posted, starts a new post", () => {
    const start = startForList(lists, "spares");
    expect(startAgain(start, [])).toBe(start);
    expect(startAgain(start, [item(3, "other"), item(null, "spares", "hunt")])).toBe(start);
  });

  test("a post with a side the start does not open on is not named", () => {
    const start = startForList(lists, "spares");
    expect(startAgain(start, [item(7, "spares", "unseen")])).toBe(start);
  });

  test("an edit of a post on Trade stays that edit", () => {
    const start = startForPost(LISTS, "binary-sale");
    expect(startAgain(start, [item(7, "binary-sale")])).toBe(start);
  });
});

describe("returnPath", () => {
  test("Browse when from is missing or off-site", () => {
    expect(returnPath(undefined)).toBe("/trade");
    expect(returnPath("//evil.example")).toBe("/trade");
    expect(returnPath("javascript:alert(1)")).toBe("/trade");
    expect(returnPath("/\t/evil.example")).toBe("/trade");
  });

  test("from when it is a path", () => {
    expect(returnPath("/list/spares")).toBe("/list/spares");
  });
});

describe("picksChanged", () => {
  const start = { ...NEW_POST, kind: "swap" as const, have: "spares", want: "hunt" };
  const untyped = { name: null, description: null, openToOffers: null, ratio: false };

  test("the picks the page opened on are no change", () => {
    expect(picksChanged(start, { ...start, unpair: false }, untyped)).toBe(false);
  });

  test("another list, kind or Open to is a change", () => {
    expect(picksChanged(start, { ...start, have: "extras", unpair: false }, untyped)).toBe(true);
    expect(picksChanged(start, { ...start, kind: "sell", unpair: false }, untyped)).toBe(true);
    expect(picksChanged(start, { ...start, alsoPay: true, unpair: false }, untyped)).toBe(true);
  });

  test("a typed name or description is a change; untouched fields are not", () => {
    const same = { ...start, unpair: false };
    expect(picksChanged(start, same, { ...untyped, name: "Spares" })).toBe(true);
    expect(picksChanged(start, same, { ...untyped, description: "DM me" })).toBe(true);
    expect(picksChanged(start, same, { ...untyped, name: "" })).toBe(true);
    expect(picksChanged(start, same, untyped)).toBe(false);
  });

  test("removing or adding back Open to other offers is a change", () => {
    const same = { ...start, unpair: false };
    expect(picksChanged(start, same, { ...untyped, openToOffers: false })).toBe(true);
    expect(picksChanged(start, same, { ...untyped, openToOffers: true })).toBe(true);
  });

  test("a changed ratio is a change", () => {
    const same = { ...start, unpair: false };
    expect(picksChanged(start, same, { ...untyped, ratio: true })).toBe(true);
  });

  test("choosing to unpair is a change", () => {
    expect(picksChanged(start, { ...start, unpair: true }, untyped)).toBe(true);
  });
});

describe("saveUnchanged", () => {
  const stored = startForPost(LISTS, "binary-sale");
  const untyped = { name: null, description: null, openToOffers: null, ratio: false };
  const same = { ...stored, unpair: false };

  test("Edit post opened and not touched has nothing to save", () => {
    expect(saveUnchanged(LISTS, stored, same, untyped)).toBe(true);
  });

  test("any pick or typed field that differs lets Save through", () => {
    expect(saveUnchanged(LISTS, stored, { ...same, have: "spares" }, untyped)).toBe(false);
    expect(saveUnchanged(LISTS, stored, { ...same, unpair: true }, untyped)).toBe(false);
    expect(saveUnchanged(LISTS, stored, same, { ...untyped, name: "Spares" })).toBe(false);
    expect(saveUnchanged(LISTS, stored, same, { ...untyped, openToOffers: false })).toBe(false);
  });

  test("a pick put back to the stored value has nothing to save again", () => {
    const flipped = { ...same, alsoPay: !same.alsoPay };
    expect(saveUnchanged(LISTS, stored, flipped, untyped)).toBe(false);
    expect(saveUnchanged(LISTS, stored, { ...flipped, alsoPay: same.alsoPay }, untyped)).toBe(true);
  });

  test("a start with a list already added is a change against the stored post", () => {
    const opened = { ...stored, have: "spares" };
    expect(saveUnchanged(LISTS, opened, { ...opened, unpair: false }, untyped)).toBe(false);
  });

  test("a new post is never held back here", () => {
    expect(saveUnchanged(LISTS, NEW_POST, { ...NEW_POST, unpair: false }, untyped)).toBe(false);
  });
});

describe("returnAfter", () => {
  test("a save that keeps the anchor goes back where it came from", () => {
    expect(returnAfter("/trade/@rin/spares", "spares", "spares")).toBe("/trade/@rin/spares");
  });

  test("a new anchor moves the edited post's page to it", () => {
    expect(returnAfter("/trade/@rin/spares?x=1", "spares", "extras")).toBe(
      "/trade/@rin/extras?x=1",
    );
  });

  test("a post taken off Trade leaves its own page for Browse", () => {
    expect(returnAfter("/trade/@rin/spares", "spares", null)).toBe("/trade");
  });

  test("any other page is kept", () => {
    expect(returnAfter("/list/abc", "spares", null)).toBe("/list/abc");
    expect(returnAfter("/trade/@rin", "spares", "extras")).toBe("/trade/@rin");
    expect(returnAfter(undefined, null, "spares")).toBe("/trade");
  });
});
