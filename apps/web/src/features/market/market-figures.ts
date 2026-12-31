import type { MarketSummaryEntry } from "@repo/api/schemas/market";
import type { FloorLine, MarketFields } from "@repo/lib/types/objekt";

/** What a Market tile and its filters take from a summary row. */
export function marketFigures({
  count,
  minPrice,
  hasQyop,
  listedAt,
  versions,
}: MarketSummaryEntry): MarketFields {
  const figures = { listingCount: count, listedAt, floorPrice: minPrice, hasQyop };
  if (!versions) return figures;

  const { original, reprint } = versions;
  if (reprint.count === 0) {
    // with both at 0, every listing is too new to be marked, and the price is theirs
    return original.count === 0
      ? figures
      : { ...figures, floorPrice: original.minPrice, hasQyop: original.hasQyop };
  }

  const floorLines: FloorLine[] = (["original", "reprint"] as const)
    .filter((version) => versions[version].count > 0)
    .map((version) => ({
      version,
      floorPrice: versions[version].minPrice,
      hasQyop: versions[version].hasQyop,
    }));
  const floors = floorLines.flatMap((line) => line.floorPrice ?? []);
  return {
    ...figures,
    floorPrice: floors.length > 0 ? Math.min(...floors) : null,
    hasQyop: floorLines.some((line) => line.hasQyop),
    floorLines,
  };
}
