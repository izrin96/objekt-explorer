import { describe, expect, test } from "bun:test";

import {
  offersMeet,
  ratioChanged,
  type RatioLineState,
  ratioLineOf,
  ratioToSend,
  sideFollows,
  typedAfterCopy,
  type TypedRatio,
} from "./ratio-line";

type Facts = Parameters<typeof ratioLineOf>[0];

const facts = (over: Partial<Facts> = {}): Facts => ({
  swap: true,
  says: null,
  have: null,
  want: null,
  keepsLists: false,
  ...over,
});
const line = (give: number | null, get: number | null): RatioLineState => ({
  kind: "line",
  ratio: { give, get },
});
const sends = (over: Partial<Facts>, typed: TypedRatio = null) =>
  ratioToSend(ratioLineOf(facts(over), typed));

describe("ratioLineOf", () => {
  test("a new post with no ratio anywhere has none, and says so when saved", () => {
    expect(ratioLineOf(facts(), null)).toEqual({ kind: "none" });
    expect(sends({})).toEqual({ give: 1, get: 1 });
  });

  test("a followed list fills it, Has before Wants", () => {
    expect(ratioLineOf(facts({ have: 2 }), null)).toEqual(line(1, 2));
    expect(ratioLineOf(facts({ want: 2 }), null)).toEqual(line(2, 1));
    expect(ratioLineOf(facts({ have: 2, want: 3 }), null)).toEqual(line(1, 2));
  });

  test("what was typed or removed stays whatever the lists have", () => {
    expect(ratioLineOf(facts({ have: 2 }), { give: 3, get: 1 })).toEqual(line(3, 1));
    expect(ratioLineOf(facts({ have: 2 }), "none")).toEqual({ kind: "none" });
  });

  test("what the post said wins over its lists, none included", () => {
    expect(ratioLineOf(facts({ says: { give: 4, get: 4 }, have: 2 }), null)).toEqual(line(4, 4));
    expect(ratioLineOf(facts({ says: "none", have: 2 }), null)).toEqual({ kind: "none" });
  });

  test("an old post with one side set shows it and saves it", () => {
    expect(sends({ have: 3, keepsLists: true })).toEqual({ give: 1, get: 3 });
    expect(sends({ want: 3, keepsLists: true })).toEqual({ give: 3, get: 1 });
  });

  test("an old post with both sides set keeps them, and a save leaves them", () => {
    const old = { have: 2, want: 3, keepsLists: true };
    expect(ratioLineOf(facts(old), null)).toEqual({ kind: "both", have: 2, want: 3 });
    expect(sends(old)).toBeUndefined();
    expect(sends(old, { give: 1, get: 2 })).toEqual({ give: 1, get: 2 });
    expect(sends(old, "none")).toEqual({ give: 1, get: 1 });
    expect(ratioLineOf(facts({ ...old, keepsLists: false }), null)).toEqual(line(1, 2));
  });

  test("a Sell or Buy post has no line, and what was typed is there when it swaps again", () => {
    const typed = { give: 2, get: 1 };
    expect(ratioLineOf(facts({ swap: false, have: 2 }), typed)).toEqual({ kind: "off" });
    expect(sends({ swap: false, have: 2 }, typed)).toBeUndefined();
    expect(ratioLineOf(facts({ have: 2 }), typed)).toEqual(line(2, 1));
  });

  test("an emptied field counts as 1", () => {
    expect(sends({}, { give: null, get: 3 })).toEqual({ give: 1, get: 3 });
  });
});

describe("ratioChanged", () => {
  test("only what differs from what Save would send untouched", () => {
    const said = facts({ says: { give: 2, get: 1 } });
    expect(ratioChanged(said, null)).toBe(false);
    expect(ratioChanged(said, { give: 2, get: 1 })).toBe(false);
    expect(ratioChanged(said, { give: 2, get: null })).toBe(false);
    expect(ratioChanged(said, { give: 3, get: 1 })).toBe(true);
    expect(ratioChanged(said, "none")).toBe(true);
  });

  test("an opened line left at 1 and 1 is no change", () => {
    expect(ratioChanged(facts(), { give: 1, get: 1 })).toBe(false);
    expect(ratioChanged(facts(), "none")).toBe(false);
  });

  test("Set one ratio is a change as it stands", () => {
    const old = facts({ have: 2, want: 3, keepsLists: true });
    expect(ratioChanged(old, { give: 1, get: 2 })).toBe(true);
  });

  test("nothing counts while the post is no Swap", () => {
    expect(ratioChanged(facts({ swap: false }), { give: 3, get: 1 })).toBe(false);
  });
});

describe("sideFollows", () => {
  test("the line on both sides, nothing for none, each its own on an old post", () => {
    const pair = { give: 3, get: 1 };
    expect(sideFollows({ kind: "line", ratio: pair }, "have")).toEqual(pair);
    expect(sideFollows({ kind: "line", ratio: pair }, "want")).toEqual(pair);
    expect(sideFollows({ kind: "line", ratio: { give: 1, get: null } }, "want")).toBeNull();
    expect(sideFollows({ kind: "none" }, "have")).toBeNull();
    expect(sideFollows({ kind: "both", have: 2, want: 3 }, "want")).toBe(3);
  });
});

describe("typedAfterCopy", () => {
  const none = { kind: "none" } as const;
  const set = { kind: "line", ratio: { give: 3, get: 1 } } as const;

  test("a copied list's ratio fills an empty line only", () => {
    expect(typedAfterCopy(none, null, { side: "have", ratio: 2 })).toEqual({ give: 1, get: 2 });
    expect(typedAfterCopy(none, null, { side: "want", ratio: 2 })).toEqual({ give: 2, get: 1 });
    expect(typedAfterCopy(none, null, { side: "want", ratio: null })).toBeNull();
    expect(typedAfterCopy(none, "none", { side: "have", ratio: 2 })).toBe("none");
    expect(typedAfterCopy(set, null, { side: "have", ratio: 2 })).toBeNull();
    expect(typedAfterCopy({ kind: "off" }, null, { side: "want", ratio: 2 })).toBeNull();
  });

  test("a copy in place of the followed list keeps the line it had filled", () => {
    const copied = { side: "have", ratio: 2, replaces: true } as const;
    expect(typedAfterCopy(set, null, copied)).toEqual(set.ratio);
    expect(typedAfterCopy({ kind: "both", have: 2, want: 3 }, null, copied)).toEqual({
      give: 1,
      get: 2,
    });
    expect(
      typedAfterCopy({ kind: "both", have: 2, want: 3 }, null, { ...copied, replaces: false }),
    ).toBeNull();
  });
});

describe("offersMeet", () => {
  const hasOnly = { have: true, want: false };
  const wantsOnly = { have: false, want: true };
  const both = { have: true, want: true };
  const neither = { have: false, want: false };

  test("shows with a Has, with or without Wants, and before a side is started", () => {
    for (const sides of [hasOnly, both, neither]) {
      expect(offersMeet(line(2, 1), sides)).toEqual({ give: 2, get: 1 });
    }
  });

  test("an empty field is 1", () => {
    expect(offersMeet(line(2, null), hasOnly)).toEqual({ give: 2, get: 1 });
    expect(offersMeet(line(null, 3), hasOnly)).toEqual({ give: 1, get: 3 });
  });

  test("nothing at 1 and 1, typed or left empty, or with no line", () => {
    expect(offersMeet(line(1, 1), both)).toBeNull();
    expect(offersMeet(line(null, null), both)).toBeNull();
    expect(offersMeet({ kind: "none" }, both)).toBeNull();
    expect(offersMeet({ kind: "off" }, both)).toBeNull();
  });

  test("nothing on a post with only Wants", () => {
    expect(offersMeet(line(2, 1), wantsOnly)).toBeNull();
  });

  test("nothing on an old post that keeps both sides", () => {
    expect(offersMeet({ kind: "both", have: 2, want: 3 }, both)).toBeNull();
  });
});
