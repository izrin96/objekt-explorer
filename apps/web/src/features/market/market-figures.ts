import type { MarketSummaryEntry } from "@repo/api/schemas/market";
import { OBJEKT_VERSIONS, type ObjektVersion } from "@repo/lib/reprint";
import type { FloorLine, MarketFields } from "@repo/lib/types/objekt";

export function marketFigures(
  { count, minPrice, hasQyop, listedAt, versions }: MarketSummaryEntry,
  version?: ObjektVersion,
): MarketFields | null {
  const figures = { listingCount: count, listedAt, floorPrice: minPrice, hasQyop };
  if (!versions) return version === "reprint" ? null : figures;

  const { original, reprint } = versions;
  const floorLines: FloorLine[] | undefined =
    reprint.count > 0
      ? OBJEKT_VERSIONS.filter(
          (side) => versions[side].count > 0 && (version === undefined || side === version),
        ).map((side) => ({
          version: side,
          floorPrice: versions[side].minPrice,
          hasQyop: versions[side].hasQyop,
        }))
      : undefined;

  if (version) {
    const side = versions[version];
    if (side.listedAt === null) return null;
    return {
      listingCount: side.count,
      listedAt: side.listedAt,
      floorPrice: side.minPrice,
      hasQyop: side.hasQyop,
      floorLines,
    };
  }

  if (!floorLines) {
    // with both at 0, every listing is too new to be marked, and the price is theirs
    return original.count === 0
      ? figures
      : { ...figures, floorPrice: original.minPrice, hasQyop: original.hasQyop };
  }

  const floors = floorLines.flatMap((line) => line.floorPrice ?? []);
  return {
    ...figures,
    floorPrice: floors.length > 0 ? Math.min(...floors) : null,
    hasQyop: floorLines.some((line) => line.hasQyop),
    floorLines,
  };
}
