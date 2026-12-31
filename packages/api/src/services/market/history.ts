import { db } from "@repo/db";
import { collectionPriceHistory } from "@repo/db/schema";
import type { ObjektVersion } from "@repo/lib/reprint";
import { asc, eq } from "drizzle-orm";

import { versionHistory } from "../../lib/history-versions";
import type { PriceHistoryOutput } from "../../schemas/market";
import {
  historyCacheSeconds,
  rangeStart,
  type PriceHistoryRange,
} from "../../schemas/price-history";
import { getCache } from "../redis";
import { reprintableSlugs } from "../trade/feed/reprints";

const EMPTY_HISTORY_TTL = 60;

async function fetchPriceHistory(
  collectionSlug: string,
  range: PriceHistoryRange,
  version: ObjektVersion | undefined,
  now: Date,
): Promise<PriceHistoryOutput> {
  const t = collectionPriceHistory;
  // every day: tracking and hasReprint are over the whole history, one row a day on the primary key
  const [records, canBeReprint] = await Promise.all([
    db
      .select({
        date: t.date,
        floorUsd: t.floorUsd,
        medianUsd: t.medianUsd,
        listingCount: t.listingCount,
        originalFloorUsd: t.originalFloorUsd,
        originalMedianUsd: t.originalMedianUsd,
        originalListingCount: t.originalListingCount,
        reprintFloorUsd: t.reprintFloorUsd,
        reprintMedianUsd: t.reprintMedianUsd,
        reprintListingCount: t.reprintListingCount,
      })
      .from(t)
      .where(eq(t.collectionSlug, collectionSlug))
      .orderBy(asc(t.date)),
    version ? reprintableSlugs().then((slugs) => slugs.includes(collectionSlug)) : false,
  ]);

  return versionHistory(records, { version, start: rangeStart(range, now), canBeReprint });
}

export async function getPriceHistory(
  collectionSlug: string,
  range: PriceHistoryRange,
  version?: ObjektVersion,
) {
  const now = new Date();
  const load = () => fetchPriceHistory(collectionSlug, range, version, now);
  try {
    return await getCache(
      `market:history:2:${collectionSlug}:${range}:${version ?? "all"}`,
      (history) => (history.tracking === null ? EMPTY_HISTORY_TTL : historyCacheSeconds(now)),
      load,
    );
  } catch {
    console.warn("[market] Redis unavailable, falling back to direct DB query");
    return load();
  }
}
