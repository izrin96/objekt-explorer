import { describe, expect, test } from "bun:test";

import { type HistoryRecord, versionHistory } from "./history-versions";

const unsplit = (date: string): HistoryRecord => ({
  date,
  floorUsd: 2,
  medianUsd: 3,
  listingCount: 4,
  originalFloorUsd: null,
  originalMedianUsd: null,
  originalListingCount: null,
  reprintFloorUsd: null,
  reprintMedianUsd: null,
  reprintListingCount: null,
});

const split = (date: string, patch: Partial<HistoryRecord> = {}): HistoryRecord => ({
  ...unsplit(date),
  originalFloorUsd: 5,
  originalMedianUsd: 6,
  originalListingCount: 3,
  reprintFloorUsd: 2,
  reprintMedianUsd: 2.5,
  reprintListingCount: 1,
  ...patch,
});

const point = (date: string, floorUsd: number, medianUsd: number, listingCount: number) => ({
  date,
  floorUsd,
  medianUsd,
  listingCount,
});

const records = [
  unsplit("2026-12-26"),
  unsplit("2026-12-27"),
  unsplit("2026-12-29"),
  split("2026-12-30"),
];

const read = (
  version: "original" | "reprint" | undefined,
  { start = null, canBeReprint = true, rows = records } = {} as {
    start?: string | null;
    canBeReprint?: boolean;
    rows?: HistoryRecord[];
  },
) => versionHistory(rows, { version, start, canBeReprint });

describe("versionHistory", () => {
  test("without a version every record is as before", () => {
    const history = read(undefined);
    expect(history.points).toEqual(records.map((r) => point(r.date, 2, 3, 4)));
    expect(history.tracking).toEqual({ since: "2026-12-26", snapshots: 4, hasReprint: true });
    expect(history.mixed).toBeNull();
  });

  test("Original: the record before the sale, then its own split days", () => {
    const history = read("original");
    expect(history.points).toEqual([point("2026-12-26", 2, 3, 4), point("2026-12-30", 5, 6, 3)]);
    expect(history.tracking).toEqual({ since: "2026-12-26", snapshots: 2, hasReprint: true });
    expect(history.mixed).toEqual({ from: "2026-12-27", to: "2026-12-29" });
  });

  test("RS: nothing before the sale, then its own split days", () => {
    const history = read("reprint");
    expect(history.points).toEqual([point("2026-12-30", 2, 2.5, 1)]);
    expect(history.tracking).toEqual({ since: "2026-12-30", snapshots: 1, hasReprint: true });
    expect(history.mixed).toEqual({ from: "2026-12-27", to: "2026-12-29" });
  });

  test("a split day with no floor is no record, even with listings", () => {
    const noFloor = split("2026-12-30", {
      originalFloorUsd: null,
      originalMedianUsd: null,
      reprintFloorUsd: null,
      reprintMedianUsd: null,
    });
    expect(read("original", { rows: [noFloor] }).points).toEqual([]);
    expect(read("reprint", { rows: [noFloor] })).toEqual({
      points: [],
      tracking: null,
      mixed: null,
    });
    // it still counted an RS
    expect(read(undefined, { rows: [noFloor] }).tracking?.hasReprint).toBe(true);
  });

  test("a collection that can't be a reprint: Original is the record on every day", () => {
    const rows = [
      unsplit("2026-12-27"),
      split("2026-12-30", {
        originalFloorUsd: 2,
        originalMedianUsd: 3,
        originalListingCount: 4,
        reprintFloorUsd: null,
        reprintMedianUsd: null,
        reprintListingCount: 0,
      }),
    ];
    const history = read("original", { rows, canBeReprint: false });
    expect(history.points).toEqual([point("2026-12-27", 2, 3, 4), point("2026-12-30", 2, 3, 4)]);
    expect(history.tracking?.hasReprint).toBe(false);
    expect(history.mixed).toBeNull();
    expect(read("reprint", { rows, canBeReprint: false }).mixed).toBeNull();
  });

  test("the range cuts points and mixed, never tracking", () => {
    const some = read("original", { start: "2026-12-29" });
    expect(some.points).toEqual([point("2026-12-30", 5, 6, 3)]);
    expect(some.tracking).toEqual({ since: "2026-12-26", snapshots: 2, hasReprint: true });
    expect(some.mixed).toEqual({ from: "2026-12-29", to: "2026-12-29" });
    expect(read("original", { start: "2026-12-30" }).mixed).toBeNull();
  });
});
