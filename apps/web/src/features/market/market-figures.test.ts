import { describe, expect, test } from "bun:test";

import type { MarketSummaryEntry } from "@repo/api/schemas/market";

import { marketFigures } from "./market-figures";

const side = (count: number, minPrice: number | null, hasQyop = false) => ({
  count,
  minPrice,
  hasQyop,
  listedAt: count > 0 ? 100 : null,
});

const entry = (versions?: MarketSummaryEntry["versions"]): MarketSummaryEntry => ({
  slug: "a",
  count: 17,
  minPrice: 1,
  hasQyop: false,
  listedAt: 200,
  versions,
});

const whole = { listingCount: 17, listedAt: 200, floorPrice: 1, hasQyop: false };

describe("marketFigures", () => {
  test("no versions is the row as it is", () => {
    expect(marketFigures(entry())).toEqual(whole);
  });

  test("both versions give two lines and sort by the lower", () => {
    expect(marketFigures(entry({ original: side(12, 5), reprint: side(5, 2) }))).toEqual({
      ...whole,
      floorPrice: 2,
      floorLines: [
        { version: "original", floorPrice: 5, hasQyop: false },
        { version: "reprint", floorPrice: 2, hasQyop: false },
      ],
    });
  });

  test("RS alone is one line, and a copy too new does not set its floor", () => {
    expect(marketFigures(entry({ original: side(0, null), reprint: side(3, 3) }))).toEqual({
      ...whole,
      floorPrice: 3,
      floorLines: [{ version: "reprint", floorPrice: 3, hasQyop: false }],
    });
  });

  test("an original beside one too new shows the original's price", () => {
    expect(marketFigures(entry({ original: side(1, 5), reprint: side(0, null) }))).toEqual({
      ...whole,
      floorPrice: 5,
    });
  });

  test("only copies too new show their price", () => {
    expect(marketFigures(entry({ original: side(0, null), reprint: side(0, null) }))).toEqual(
      whole,
    );
  });

  test("QYOP on either side", () => {
    expect(
      marketFigures(entry({ original: side(2, null, true), reprint: side(5, 2) })),
    ).toMatchObject({
      floorPrice: 2,
      floorLines: [
        { version: "original", floorPrice: null, hasQyop: true },
        { version: "reprint", floorPrice: 2, hasQyop: false },
      ],
    });
    expect(
      marketFigures(entry({ original: side(2, 5), reprint: side(5, null, true) })),
    ).toMatchObject({
      floorPrice: 5,
      floorLines: [
        { version: "original", floorPrice: 5, hasQyop: false },
        { version: "reprint", floorPrice: null, hasQyop: true },
      ],
    });
  });

  test("a version takes its own figures and only its line", () => {
    const both = entry({ original: side(12, 5), reprint: side(5, 2) });
    expect(marketFigures(both, "original")).toEqual({
      listingCount: 12,
      listedAt: 100,
      floorPrice: 5,
      hasQyop: false,
      floorLines: [{ version: "original", floorPrice: 5, hasQyop: false }],
    });
    expect(marketFigures(both, "reprint")).toEqual({
      listingCount: 5,
      listedAt: 100,
      floorPrice: 2,
      hasQyop: false,
      floorLines: [{ version: "reprint", floorPrice: 2, hasQyop: false }],
    });
  });

  test("RS alone has nothing under Original", () => {
    const rs = entry({ original: side(0, null), reprint: side(3, 3) });
    expect(marketFigures(rs, "original")).toBeNull();
    expect(marketFigures(rs, "reprint")).toMatchObject({ listingCount: 3, floorPrice: 3 });
  });

  test("an original beside one too new: one unnamed line under Original, nothing under RS", () => {
    const beside = entry({ original: side(1, 5), reprint: side(0, null) });
    expect(marketFigures(beside, "original")).toEqual({
      listingCount: 1,
      listedAt: 100,
      floorPrice: 5,
      hasQyop: false,
      floorLines: undefined,
    });
    expect(marketFigures(beside, "reprint")).toBeNull();
  });

  test("only copies too new are in neither version", () => {
    const tooNew = entry({ original: side(0, null), reprint: side(0, null) });
    expect(marketFigures(tooNew, "original")).toBeNull();
    expect(marketFigures(tooNew, "reprint")).toBeNull();
  });

  test("no versions: all under Original, none under RS", () => {
    expect(marketFigures(entry(), "original")).toEqual(whole);
    expect(marketFigures(entry(), "reprint")).toBeNull();
  });

  test("QYOP stays on its own side", () => {
    const qyop = entry({ original: side(2, null, true), reprint: side(5, 2) });
    expect(marketFigures(qyop, "original")).toMatchObject({ floorPrice: null, hasQyop: true });
    expect(marketFigures(qyop, "reprint")).toMatchObject({ floorPrice: 2, hasQyop: false });
  });
});
