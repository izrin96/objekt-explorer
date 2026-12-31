import type { MarketSummaryEntry } from "@repo/api/schemas/market";
import { OBJEKT_VERSIONS, type ObjektVersion } from "@repo/lib/reprint";
import type { FloorLine, MarketFields } from "@repo/lib/types/objekt";

/** One tile's figures, over both versions or one; null when that version has no listing. */
export function marketFigures(
  { count, minPrice, hasQyop, listedAt, versions }: MarketSummaryEntry,
  version?: ObjektVersion,
): MarketFields | null {
  const figures = { listingCount: count, listedAt, floorPrice: minPrice, hasQyop };
  // with no versions every listing is an original
  if (!versions) return version === "reprint" ? null : figures;

  const { original, reprint } = versions;
  if (version) {
    const side = versions[version];
    if (side.listedAt === null) return null;
    return {
      listingCount: side.count,
      listedAt: side.listedAt,
      floorPrice: side.minPrice,
      hasQyop: side.hasQyop,
      floorLines:
        reprint.count > 0
          ? [{ version, floorPrice: side.minPrice, hasQyop: side.hasQyop }]
          : undefined,
    };
  }

  if (reprint.count === 0) {
    // with both at 0, every listing is too new to be marked, and the price is theirs
    return original.count === 0
      ? figures
      : { ...figures, floorPrice: original.minPrice, hasQyop: original.hasQyop };
  }

  const floorLines: FloorLine[] = OBJEKT_VERSIONS.filter(
    (version) => versions[version].count > 0,
  ).map((version) => ({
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
