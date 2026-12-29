import { describe, expect, test } from "bun:test";

import { m } from "@/paraglide/messages";

import {
  askText,
  convertedAskText,
  entriesAsk,
  entriesDiffer,
  notedPrices,
  pricedEntries,
  sharedNote,
  stackPriceText,
} from "./list-price";

const rm = (amount: number) => `RM ${amount}`;

describe("stackPriceText", () => {
  test("one price when the copies agree", () => {
    expect(stackPriceText({ price: { min: 10, max: 10 } }, rm)).toEqual({
      text: "RM 10",
      muted: false,
    });
  });

  test("the lowest and highest when they differ, QYOP copies aside", () => {
    expect(stackPriceText({ price: { min: 10, max: 15 }, qyop: true }, rm).text).toBe(
      "RM 10–RM 15",
    );
  });

  test("QYOP when none is priced", () => {
    expect(stackPriceText({ qyop: true }, rm)).toEqual({
      text: m.list_manage_objekt_set_price_qyop(),
      muted: false,
    });
  });

  test("No price, muted, otherwise", () => {
    expect(stackPriceText({}, rm)).toEqual({ text: m.list_price_none(), muted: true });
  });
});

const entry = (price: number | null, over: { isQyop?: boolean; note?: string | null } = {}) => ({
  price,
  isQyop: false,
  note: null,
  ...over,
});
const qyop = entry(null, { isQyop: true });

describe("entriesAsk", () => {
  test("the lowest and highest of two prices, in any order", () => {
    expect(entriesAsk([entry(12), entry(5)])).toEqual({ price: { min: 5, max: 12 } });
  });

  test("equal prices are one", () => {
    expect(entriesAsk([entry(5), entry(5)])).toEqual({ price: { min: 5, max: 5 } });
  });

  test("an entry without a price is left out", () => {
    expect(entriesAsk([entry(null), entry(5)])).toEqual({ price: { min: 5, max: 5 } });
  });

  test("QYOP beside a price keeps both", () => {
    expect(entriesAsk([qyop, entry(5)])).toEqual({ price: { min: 5, max: 5 }, qyop: true });
  });

  test("QYOP alone, and nothing set", () => {
    expect(entriesAsk([qyop, entry(null)])).toEqual({ qyop: true });
    expect(entriesAsk([entry(null), entry(null)])).toEqual({});
  });
});

describe("askText", () => {
  test("one price reads as a price", () => {
    expect(askText({ price: { min: 5, max: 5 } }, "USD", true)).toEqual({
      text: "$5.00",
      muted: false,
    });
  });

  test("two prices read as a range", () => {
    expect(askText({ price: { min: 5, max: 12 } }, "USD", false).text).toBe("$5.00–$12.00");
  });

  test("nothing set offers Set price to the owner only", () => {
    expect(askText({}, "USD", true)).toEqual({ text: m.objekt_set_price(), muted: true });
    expect(askText({}, "USD", false)).toEqual({ text: m.list_price_none(), muted: true });
  });
});

describe("convertedAskText", () => {
  const ask = { price: { min: 5, max: 12 } };

  test("converts both ends", () => {
    expect(convertedAskText(ask, "USD", (amount) => rm(amount * 4))).toBe("RM 20–RM 48");
  });

  test("one amount when both ends read the same", () => {
    expect(convertedAskText(ask, "USD", () => "RM 20")).toBe("RM 20");
  });

  test("nothing with conversion off or no price", () => {
    expect(convertedAskText(ask, "USD", () => null)).toBeUndefined();
    expect(convertedAskText({ qyop: true }, "USD", rm)).toBeUndefined();
  });
});

describe("sharedNote", () => {
  test("shows a note every entry has", () => {
    expect(sharedNote([{ note: "Reprint" }, { note: "Reprint" }])).toBe("Reprint");
    expect(sharedNote([{ note: "Reprint" }])).toBe("Reprint");
  });

  test("shows none when notes differ or one is missing", () => {
    expect(sharedNote([{ note: "Original" }, { note: "Reprint" }])).toBeNull();
    expect(sharedNote([{ note: "Reprint" }, { note: null }])).toBeNull();
    expect(sharedNote([{ note: null }, { note: null }])).toBeNull();
  });
});

describe("entriesDiffer", () => {
  test("true when a price, QYOP or note differs", () => {
    expect(entriesDiffer([entry(12), entry(5)])).toBe(true);
    expect(entriesDiffer([entry(null), qyop])).toBe(true);
    expect(entriesDiffer([entry(5, { note: "Original" }), entry(5)])).toBe(true);
  });

  test("false for one entry, equal ones and none", () => {
    expect(entriesDiffer([entry(5)])).toBe(false);
    expect(entriesDiffer([entry(5), entry(5)])).toBe(false);
    expect(entriesDiffer([])).toBe(false);
  });
});

describe("notedPrices", () => {
  const numbered = (entryId: number, ...rest: Parameters<typeof entry>) => ({
    ...entry(...rest),
    entryId,
  });
  const shown = (entries: Parameters<typeof notedPrices>[0]) =>
    notedPrices(entries)?.map(({ note, entries: same }) => [note, same.map((e) => e.entryId)]);

  test("one line for each price and note, oldest first", () => {
    const reprint = numbered(2, 5, { note: "Reprint" });
    expect(shown([reprint, numbered(1, 12, { note: "Original" })])).toEqual([
      ["Original", [1]],
      ["Reprint", [2]],
    ]);
  });

  test("copies with the same price and note share a line", () => {
    const reprint = (id: number) => numbered(id, 5, { note: "Reprint" });
    expect(shown([reprint(3), numbered(1, 12), reprint(2)])).toEqual([
      [null, [1]],
      ["Reprint", [2, 3]],
    ]);
  });

  test("keeps the note of an entry with no price", () => {
    expect(shown([numbered(1, null, { note: "Reprint" }), numbered(2, 5)])).toEqual([
      ["Reprint", [1]],
      [null, [2]],
    ]);
  });

  test("leaves out an entry with neither, and keeps the other's note", () => {
    expect(shown([numbered(1, null), numbered(2, 5, { note: "Reprint" })])).toEqual([
      ["Reprint", [2]],
    ]);
  });

  test("QYOP is a line of its own", () => {
    const open = numbered(2, null, { isQyop: true, note: "Low serial" });
    expect(shown([numbered(1, 12), open])).toEqual([
      [null, [1]],
      ["Low serial", [2]],
    ]);
  });

  test("nothing to tell apart: no notes, or one note for all", () => {
    expect(notedPrices([numbered(1, 12), numbered(2, 5)])).toBeNull();
    const same = { note: "Reprint" };
    expect(notedPrices([numbered(1, 12, same), numbered(2, 5, same)])).toBeNull();
    expect(notedPrices([numbered(1, null), numbered(2, null)])).toBeNull();
  });
});

describe("notedPrices with versions", () => {
  const of = (
    entryId: number,
    version: "original" | "reprint" | undefined,
    price: number | null,
    note: string | null = null,
  ) => ({ ...entry(price, { note }), entryId, ...(version && { version }) });
  const shown = (entries: Parameters<typeof notedPrices>[0]) =>
    notedPrices(entries)?.map(({ version, note, entries: same }) => [
      version,
      note,
      same.map((e) => e.entryId),
    ]);

  test("Original and RS get a line each, RS last though added first", () => {
    expect(shown([of(1, "reprint", 5), of(2, "original", 12)])).toEqual([
      ["original", null, [2]],
      ["reprint", null, [1]],
    ]);
  });

  test("two RS copies at one price need no lines", () => {
    expect(notedPrices([of(1, "reprint", 5), of(2, "reprint", 5)])).toBeNull();
  });

  test("no version beside RS is told apart", () => {
    expect(shown([of(1, undefined, 12), of(2, "reprint", 5)])).toEqual([
      [null, null, [1]],
      ["reprint", null, [2]],
    ]);
  });

  test("a version with no price keeps its line", () => {
    expect(shown([of(1, "original", 12), of(2, "reprint", null)])).toEqual([
      ["original", null, [1]],
      ["reprint", null, [2]],
    ]);
  });

  test("one version with two notes names it on both lines", () => {
    expect(shown([of(1, "reprint", 5, "mint"), of(2, "reprint", 5, "bent")])).toEqual([
      ["reprint", "mint", [1]],
      ["reprint", "bent", [2]],
    ]);
  });

  test("old rows keep their notes, RS still last", () => {
    expect(
      shown([
        of(1, "reprint", 5),
        of(2, undefined, 12, "Original"),
        of(3, undefined, 5, "Reprint"),
      ]),
    ).toEqual([
      [null, "Original", [2]],
      [null, "Reprint", [3]],
      ["reprint", null, [1]],
    ]);
  });
});

describe("pricedEntries", () => {
  const row = (
    entryId: number,
    slug: string,
    version?: "original" | "reprint",
    season = "Atom01",
  ) => ({
    entryId,
    slug,
    ...(version && { version }),
    artist: "triples" as const,
    season,
    onOffline: "online" as const,
  });
  const ids = (rows: { entryId: number }[]) => rows.map((e) => e.entryId);

  test("one collection that can have a version takes every entry of it, the pressed first", () => {
    const list = [row(1, "a", "original"), row(2, "b"), row(3, "a", "reprint"), row(4, "a")];
    expect(ids(pricedEntries([list[2]!], list))).toEqual([3, 1, 4]);
  });

  test("a collection that can't takes its copies", () => {
    const list = [1, 2, 3].map((id) => row(id, "c", undefined, "Cream02"));
    expect(ids(pricedEntries([list[1]!], list))).toEqual([2, 1, 3]);
  });

  test("two collections take each pressed version of each", () => {
    const list = [
      row(1, "a", "original"),
      row(2, "a", "reprint"),
      row(3, "a", "reprint"),
      row(4, "b"),
      row(5, "b"),
    ];
    expect(ids(pricedEntries([list[1]!, list[3]!], list))).toEqual([2, 4, 3, 5]);
  });

  test("Original takes the entries with no version with it", () => {
    const list = [row(1, "a", "original"), row(2, "a"), row(3, "a", "reprint"), row(4, "b")];
    expect(ids(pricedEntries([list[0]!, list[3]!], list))).toEqual([1, 4, 2]);
  });
});
