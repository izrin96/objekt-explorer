import { utcDate } from "@repo/api/schemas/price-history";
import { fetchPriceSnapshot } from "@repo/api/services/market/aggregate";
import { fetchReprintableSlugs, listingVersions } from "@repo/api/services/market/versions";
import { db } from "@repo/db";
import { collectionPriceHistory, currencyRates } from "@repo/db/schema";
import { UNDECIDED_MS } from "@repo/lib/reprint";
import { and, eq, sql } from "drizzle-orm";

import { log } from "../lib/log";
import { decidedSpan } from "../lib/want-alert-state";
import { readReprintCursor } from "./want-alerts/changes";
import { loadProgress } from "./want-alerts/progress";

// 12 parameters a row, far below Postgres's 65,535
const CHUNK = 1000;
const priceLog = log("price-history");

async function readUsdRates(): Promise<Record<string, number>> {
  const rows = await db
    .select({ code: currencyRates.code, rate: currencyRates.rate })
    .from(currencyRates);
  return Object.fromEntries(rows.map((r) => [r.code, r.rate]));
}

/** A copy minted before this has its mark if it is a reprint. Read it before any mark. */
async function decidedBefore() {
  const progress = await loadProgress();
  if (progress.kind === "unreadable") {
    throw new Error("Want alerts progress unreadable, so no copy can be called Original");
  }
  const stored = progress.kind === "row" ? progress.state.decidedUntil : undefined;
  const { until } = decidedSpan(stored, await readReprintCursor());
  return Math.min(Date.now() - UNDECIDED_MS, until);
}

export async function snapshotPriceHistory(rates?: Record<string, number>) {
  const usdRates = rates ?? (await readUsdRates());
  if (Object.keys(usdRates).length === 0) {
    priceLog.warn("No currency rates, skipping snapshot");
    return;
  }

  const date = utcDate(new Date());
  // before the transaction, so a slow indexer holds no lock on the table
  const reprintable = await fetchReprintableSlugs();
  const marks = await listingVersions(db, reprintable, await decidedBefore());

  const written = await db.transaction(async (tx) => {
    const snapshot = await fetchPriceSnapshot(tx, usdRates, reprintable, marks);

    for (let i = 0; i < snapshot.length; i += CHUNK) {
      await tx
        .insert(collectionPriceHistory)
        .values(
          snapshot.slice(i, i + CHUNK).map((row) => ({
            collectionSlug: row.slug,
            date,
            floorUsd: row.floorUsd,
            medianUsd: row.medianUsd,
            listingCount: row.listingCount,
            pricedCount: row.pricedCount,
            originalFloorUsd: row.originalFloorUsd,
            originalMedianUsd: row.originalMedianUsd,
            originalListingCount: row.originalListingCount,
            reprintFloorUsd: row.reprintFloorUsd,
            reprintMedianUsd: row.reprintMedianUsd,
            reprintListingCount: row.reprintListingCount,
          })),
        )
        .onConflictDoUpdate({
          target: [collectionPriceHistory.collectionSlug, collectionPriceHistory.date],
          set: {
            floorUsd: sql`excluded.floor_usd`,
            medianUsd: sql`excluded.median_usd`,
            listingCount: sql`excluded.listing_count`,
            pricedCount: sql`excluded.priced_count`,
            originalFloorUsd: sql`excluded.original_floor_usd`,
            originalMedianUsd: sql`excluded.original_median_usd`,
            originalListingCount: sql`excluded.original_listing_count`,
            reprintFloorUsd: sql`excluded.reprint_floor_usd`,
            reprintMedianUsd: sql`excluded.reprint_median_usd`,
            reprintListingCount: sql`excluded.reprint_listing_count`,
          },
          setWhere: sql`(${collectionPriceHistory.floorUsd}, ${collectionPriceHistory.medianUsd}, ${collectionPriceHistory.listingCount}, ${collectionPriceHistory.pricedCount}, ${collectionPriceHistory.originalFloorUsd}, ${collectionPriceHistory.originalMedianUsd}, ${collectionPriceHistory.originalListingCount}, ${collectionPriceHistory.reprintFloorUsd}, ${collectionPriceHistory.reprintMedianUsd}, ${collectionPriceHistory.reprintListingCount}) IS DISTINCT FROM (excluded.floor_usd, excluded.median_usd, excluded.listing_count, excluded.priced_count, excluded.original_floor_usd, excluded.original_median_usd, excluded.original_listing_count, excluded.reprint_floor_usd, excluded.reprint_median_usd, excluded.reprint_listing_count)`,
        });
    }

    const slugs = snapshot.map((row) => row.slug);
    await tx
      .delete(collectionPriceHistory)
      .where(
        and(
          eq(collectionPriceHistory.date, date),
          sql`${collectionPriceHistory.collectionSlug} <> ALL(${sql.param(slugs)}::varchar[])`,
        ),
      );
    return snapshot.length;
  });

  priceLog.info(`Snapshot ${date}: ${written} collections`);
}
