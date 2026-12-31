import type { ObjektVersion } from "@repo/lib/reprint";

import type { MarketSummaryEntry } from "../schemas/market";

/** `unknown` counts in neither version. */
export type ListingMark = ObjektVersion | "unknown";

/** Two arrays to join on. */
export type ListingVersions = { tokens: string[]; versions: ListingMark[] };

/** No `versions` means every listing is an original, so one unknown listing is enough to send it. */
export function versionsField<T>(
  allOriginal: boolean,
  original: T,
  reprint: T,
): { versions?: { original: T; reprint: T } } {
  return allOriginal ? {} : { versions: { original, reprint } };
}

/** Each token once, or the join counts its listing twice. A missing token or a null is unknown. */
export function listingMarks(
  tokenIds: readonly string[],
  found: ReadonlyMap<string, ObjektVersion | null>,
): ListingVersions {
  const tokens = [...new Set(tokenIds)];
  return { tokens, versions: tokens.map((tokenId) => found.get(tokenId) ?? "unknown") };
}

type Figures = {
  count: number;
  minPrice: number | null;
  hasQyop: boolean;
  listedAt: number;
};

/** Figures of one copy listed since the sale opened or, with `recentCopy` null, of all older listings. */
export type SummaryRow = { slug: string; recentCopy: string | null; figures: Figures };

const NO_LISTINGS = { count: 0, minPrice: null, hasQyop: false, listedAt: null };

const together = (a: Figures, b: Figures): Figures => ({
  count: a.count + b.count,
  minPrice:
    a.minPrice === null || b.minPrice === null
      ? (a.minPrice ?? b.minPrice)
      : Math.min(a.minPrice, b.minPrice),
  hasQyop: a.hasQyop || b.hasQyop,
  listedAt: Math.max(a.listedAt, b.listedAt),
});

export function summaryEntries(
  rows: readonly SummaryRow[],
  reprintable: ReadonlySet<string>,
  found: ReadonlyMap<string, ObjektVersion | null>,
): MarketSummaryEntry[] {
  return [...Map.groupBy(rows, (row) => row.slug)].map(([slug, ofSlug]) => {
    const canBeReprint = reprintable.has(slug);
    const parts: Record<ListingMark, Figures[]> = { original: [], reprint: [], unknown: [] };
    for (const { recentCopy, figures } of ofSlug) {
      const version =
        canBeReprint && recentCopy !== null ? (found.get(recentCopy) ?? "unknown") : "original";
      parts[version].push(figures);
    }
    const total = (which: ObjektVersion) =>
      parts[which].length > 0 ? parts[which].reduce(together) : NO_LISTINGS;
    return {
      slug,
      ...ofSlug.map((row) => row.figures).reduce(together),
      ...versionsField(
        parts.original.length === ofSlug.length,
        total("original"),
        total("reprint"),
      ),
    };
  });
}
