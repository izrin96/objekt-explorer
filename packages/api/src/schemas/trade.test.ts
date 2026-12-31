import { describe, expect, test } from "bun:test";

import {
  filterFits,
  fullestFilter,
  mutualCountInputSchema,
  peopleInputSchema,
  postNameSchema,
  savePostInputSchema,
  tradePostInputSchema,
} from "./trade";

describe("people cursor", () => {
  const cursor = { bumpedAt: "2026-10-07T09:12:30.123Z", userId: "u1", order: "a1b2c3", at: 24 };

  test("takes an order and a position, and a lead", () => {
    expect(peopleInputSchema.parse({ cursor }).cursor).toEqual(cursor);
    expect(peopleInputSchema.parse({ cursor: { ...cursor, lead: "u9" } }).cursor?.lead).toBe("u9");
  });

  test("takes the cursor as JSON, as /api/v1 sends it", () => {
    expect(peopleInputSchema.parse({ cursor: JSON.stringify(cursor) }).cursor).toEqual(cursor);
  });

  test("refuses a cursor that is not JSON, rather than starting over", () => {
    expect(peopleInputSchema.safeParse({ cursor: "{bad" }).success).toBe(false);
  });

  test("refuses a cursor without its order or position", () => {
    const { order: _, ...noOrder } = cursor;
    const { at: __, ...noAt } = cursor;
    for (const bad of [noOrder, noAt]) {
      expect(peopleInputSchema.safeParse({ cursor: bad }).success).toBe(false);
    }
  });

  test("refuses a negative or fractional position and an empty order", () => {
    for (const extra of [{ at: -1 }, { at: 1.5 }, { order: "" }, { order: "x".repeat(65) }]) {
      expect(peopleInputSchema.safeParse({ cursor: { ...cursor, ...extra } }).success).toBe(false);
    }
  });

  test("refuses a time Postgres would choke on", () => {
    for (const bumpedAt of [
      "yesterday",
      "",
      "2026-10-07 09:12:30.123456+00",
      "2026-13-40T00:00:00Z",
    ]) {
      expect(peopleInputSchema.safeParse({ cursor: { ...cursor, bumpedAt } }).success).toBe(false);
    }
  });
});

const both = { have: true, want: true };
const haveOnly = { have: true, want: false };
const wantOnly = { have: false, want: true };

describe("filterFits", () => {
  test("both ways fits every view", () => {
    const filters = ["all", "mutual", "they_want", "they_have"] as const;
    expect(filters.map((filter) => filterFits(filter, both))).toEqual([true, true, true, true]);
  });

  test("one way fits Everyone and its own direction only", () => {
    expect(filterFits("all", haveOnly)).toBe(true);
    expect(filterFits("mutual", haveOnly)).toBe(false);
    expect(filterFits("they_want", haveOnly)).toBe(true);
    expect(filterFits("they_have", haveOnly)).toBe(false);
    expect(filterFits("they_have", wantOnly)).toBe(true);
  });
});

describe("fullestFilter", () => {
  test("Mutual both ways, else the list's own way", () => {
    expect(fullestFilter(both)).toBe("mutual");
    expect(fullestFilter(haveOnly)).toBe("they_want");
    expect(fullestFilter(wantOnly)).toBe("they_have");
  });
});

describe("feed inputs", () => {
  test("match and Compare with are optional", () => {
    const parsed = peopleInputSchema.parse({});
    expect(parsed.match).toBeUndefined();
    expect(parsed.list).toBeUndefined();
    expect(peopleInputSchema.safeParse({ match: "sometimes" }).success).toBe(false);
    expect(mutualCountInputSchema.parse({})).toEqual({});
  });
});

describe("tradePostInputSchema", () => {
  test("a tab of the build before this one sends { postId, listId }: it parses to postId alone", () => {
    expect(tradePostInputSchema.parse({ postId: 1000123, listId: 812 })).toEqual({
      postId: 1000123,
    });
    expect(tradePostInputSchema.parse({ postId: 1000123 })).toEqual({ postId: 1000123 });
  });

  test("a tab from before post ids sends { listId } alone, which is refused", () => {
    expect(tradePostInputSchema.safeParse({ listId: 812 }).success).toBe(false);
  });

  test("refuses an input naming no post, and ids that are not positive integers", () => {
    for (const bad of [{}, { postId: 0 }, { postId: -1 }, { postId: 1.5 }]) {
      expect(tradePostInputSchema.safeParse(bad).success).toBe(false);
    }
  });
});

describe("post name", () => {
  const name = (text: string) => postNameSchema.parse(text);

  test("is one line with single spaces", () => {
    expect(name("Spare\nSeoYeons")).toBe("Spare SeoYeons");
    expect(name("Spare\r\n\tSeoYeons\u2028x")).toBe("Spare SeoYeons x");
    expect(name("  a  b  ")).toBe("a b");
    expect(name("a\fb\vc\u0085d")).toBe("a b c d");
  });

  test("is null when nothing visible is left", () => {
    expect(name("   ")).toBeNull();
    expect(name("")).toBeNull();
    expect(name("\u200b")).toBeNull();
    expect(name("\u202Ea\u2066")).toBe("a");
  });

  test("holds 60 characters, counted as Postgres counts them", () => {
    expect(name("x".repeat(60))).toBe("x".repeat(60));
    expect(postNameSchema.safeParse("x".repeat(61)).success).toBe(false);
    expect(name("😀".repeat(60))).toBe("😀".repeat(60));
    expect(postNameSchema.safeParse("😀".repeat(61)).success).toBe(false);
  });

  test("absent keeps, null clears", () => {
    const base = { kind: "swap", have: "a" } as const;
    expect(savePostInputSchema.parse(base).name).toBeUndefined();
    expect(savePostInputSchema.parse({ ...base, name: null }).name).toBeNull();
    expect(savePostInputSchema.parse({ ...base, name: " " }).name).toBeNull();
  });
});

describe("savePostInputSchema ratio", () => {
  const ratioOf = (ratio?: unknown) =>
    savePostInputSchema.parse({ kind: "swap", have: "a", ratio }).ratio;

  test("carries whether it was typed, and takes the input of a tab from before", () => {
    const one = { give: 1, get: 1 };
    expect(ratioOf()).toBeUndefined();
    expect(ratioOf(one)).toEqual(one);
    expect(ratioOf({ ...one, typed: true })).toEqual({ ...one, typed: true });
  });
});

describe("savePostInputSchema again", () => {
  const base = { kind: "buy" as const, want: "hunt" };

  test("absent stays absent, beside replaces or not", () => {
    expect(savePostInputSchema.parse(base).again).toBeUndefined();
    expect(savePostInputSchema.parse({ ...base, replaces: "hunt" }).again).toBeUndefined();
  });

  test("names a post by its number; replaces may be null beside it, never a slug", () => {
    expect(savePostInputSchema.parse({ ...base, again: 7, replaces: null }).again).toBe(7);
    expect(savePostInputSchema.safeParse({ ...base, again: 7, replaces: "hunt" }).success).toBe(
      false,
    );
  });

  test("refuses what is no post number", () => {
    for (const again of [0, -7, 1.5, 2 ** 31, "7"]) {
      expect(savePostInputSchema.safeParse({ ...base, again }).success).toBe(false);
    }
  });
});

describe("version filter", () => {
  test("takes either version, or none", () => {
    expect(peopleInputSchema.parse({ version: "original" }).version).toBe("original");
    expect(peopleInputSchema.parse({ version: "reprint" }).version).toBe("reprint");
    expect(peopleInputSchema.parse({}).version).toBeUndefined();
  });

  test("refuses any other value", () => {
    expect(peopleInputSchema.safeParse({ version: "first" }).success).toBe(false);
  });
});
