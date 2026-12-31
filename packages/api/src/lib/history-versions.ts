import { type ObjektVersion, REPRINT_2026 } from "@repo/lib/reprint";

import type { PriceHistoryOutput } from "../schemas/market";

const SALE_DAY = REPRINT_2026.opensAt.slice(0, 10);

type Point = PriceHistoryOutput["points"][number];

/** One row of the history table. `originalListingCount` is null in a day recorded before the split. */
export type HistoryRecord = Point & {
  originalFloorUsd: number | null;
  originalMedianUsd: number | null;
  originalListingCount: number | null;
  reprintFloorUsd: number | null;
  reprintMedianUsd: number | null;
  reprintListingCount: number | null;
};

const isSplit = (record: HistoryRecord) => record.originalListingCount !== null;

function pointOf(
  date: string,
  floorUsd: number | null,
  medianUsd: number | null,
  listingCount: number | null,
): Point | null {
  return floorUsd === null || medianUsd === null || listingCount === null
    ? null
    : { date, floorUsd, medianUsd, listingCount };
}

function versionPoint(record: HistoryRecord, version: ObjektVersion, canBeReprint: boolean) {
  const { date, floorUsd, medianUsd, listingCount } = record;
  if (version === "original") {
    if (date < SALE_DAY || !canBeReprint) return { date, floorUsd, medianUsd, listingCount };
    return pointOf(
      date,
      record.originalFloorUsd,
      record.originalMedianUsd,
      record.originalListingCount,
    );
  }
  return pointOf(date, record.reprintFloorUsd, record.reprintMedianUsd, record.reprintListingCount);
}

/**
 * The history answer from every record of one collection, ascending by date. `canBeReprint`
 * matters with a version only.
 */
export function versionHistory(
  records: HistoryRecord[],
  {
    version,
    start,
    canBeReprint,
  }: { version?: ObjektVersion; start: string | null; canBeReprint: boolean },
): PriceHistoryOutput {
  const recorded = records.flatMap((record) => {
    const point = version
      ? versionPoint(record, version, canBeReprint)
      : {
          date: record.date,
          floorUsd: record.floorUsd,
          medianUsd: record.medianUsd,
          listingCount: record.listingCount,
        };
    return point ? [point] : [];
  });
  const inRange = <T extends { date: string }>(days: T[]) =>
    start ? days.filter((day) => day.date >= start) : days;

  const unsplit =
    version && canBeReprint
      ? inRange(records).filter((record) => record.date >= SALE_DAY && !isSplit(record))
      : [];

  return {
    points: inRange(recorded),
    tracking: recorded[0]
      ? {
          since: recorded[0].date,
          snapshots: recorded.length,
          hasReprint: records.some((record) => (record.reprintListingCount ?? 0) > 0),
        }
      : null,
    mixed: unsplit[0] ? { from: unsplit[0].date, to: unsplit.at(-1)!.date } : null,
  };
}
