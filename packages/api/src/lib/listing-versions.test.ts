import { describe, expect, test } from "bun:test";

import { listingMarks, summaryEntries, versionsField } from "./listing-versions";

test("marks every copy, and one too new or not indexed as unknown", () => {
  const found = new Map([
    ["marked", "reprint"],
    ["unmarked", "original"],
    ["too-new", null],
  ] as const);
  expect(listingMarks(["marked", "unmarked", "too-new", "not-indexed"], found)).toEqual({
    tokens: ["marked", "unmarked", "too-new", "not-indexed"],
    versions: ["reprint", "original", "unknown", "unknown"],
  });
});

test("names a copy listed twice once", () => {
  expect(listingMarks(["a", "a"], new Map([["a", "reprint"]]))).toEqual({
    tokens: ["a"],
    versions: ["reprint"],
  });
});

test("gives the figures apart unless every listing is an original", () => {
  expect(versionsField(true, 5, 0)).toEqual({});
  expect(versionsField(false, 5, 0)).toEqual({ versions: { original: 5, reprint: 0 } });
});

describe("summaryEntries", () => {
  const none = { count: 0, minPrice: null, hasQyop: false, listedAt: null };
  const older = { count: 2, minPrice: 5, hasQyop: false, listedAt: 100 };
  const one = (minPrice: number | null, listedAt: number) => ({
    count: 1,
    minPrice,
    hasQyop: minPrice === null,
    listedAt,
  });
  const row = (recentCopy: string | null, figures: typeof older | ReturnType<typeof one>) => ({
    slug: "a",
    recentCopy,
    figures,
  });
  const reprintable = new Set(["a"]);
  const found = new Map([
    ["rs", "reprint"],
    ["rs-qyop", "reprint"],
    ["original", "original"],
    ["too-new", null],
  ] as const);

  test("keeps collections apart, with no versions when every listing is an original", () => {
    const rows = [
      row(null, older),
      row("original", one(1, 200)),
      { ...row("not-indexed", older), slug: "never-reprinted" },
    ];
    expect(summaryEntries(rows, reprintable, found)).toEqual([
      { slug: "a", count: 3, minPrice: 1, hasQyop: false, listedAt: 200 },
      { slug: "never-reprinted", ...older },
    ]);
  });

  test("adds each recent copy to its version and to the whole", () => {
    const rows = [
      row(null, older),
      row("rs", one(3, 300)),
      row("rs-qyop", one(null, 250)),
      row("original", one(4, 200)),
    ];
    expect(summaryEntries(rows, reprintable, found)).toEqual([
      {
        slug: "a",
        count: 5,
        minPrice: 3,
        hasQyop: true,
        listedAt: 300,
        versions: {
          original: { count: 3, minPrice: 4, hasQyop: false, listedAt: 200 },
          reprint: { count: 2, minPrice: 3, hasQyop: true, listedAt: 300 },
        },
      },
    ]);
  });

  test("counts a copy too new or not indexed in the whole and in neither version", () => {
    const recent = [row("too-new", one(1, 300)), row("not-indexed", one(2, 250))];
    expect(summaryEntries([row(null, older), ...recent], reprintable, found)).toEqual([
      {
        slug: "a",
        count: 4,
        minPrice: 1,
        hasQyop: false,
        listedAt: 300,
        versions: { original: older, reprint: none },
      },
    ]);
    expect(summaryEntries(recent, reprintable, found)[0]!.versions).toEqual({
      original: none,
      reprint: none,
    });
  });

  test("gives no floor when no listing of the version has a price", () => {
    expect(
      summaryEntries([row("rs-qyop", one(null, 250))], reprintable, found)[0]!.versions,
    ).toEqual({
      original: none,
      reprint: one(null, 250),
    });
  });
});
