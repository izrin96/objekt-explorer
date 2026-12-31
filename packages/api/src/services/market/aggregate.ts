import { db } from "@repo/db";
import { listEntries, lists } from "@repo/db/schema";
import { CURRENCY_ALIASES } from "@repo/lib/currency";
import { type ObjektVersion, REPRINT_2026 } from "@repo/lib/reprint";
import { and, eq, isNotNull, isNull, sql, type SQL } from "drizzle-orm";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";

import { type ListingVersions, versionsField } from "../../lib/listing-versions";
import type { MarketSummaryEntry } from "../../schemas/market";
import { notTradeSanctioned } from "../moderation/safety";

export function usdPriceExpr(
  rates: Record<string, number>,
  currency: AnyPgColumn = lists.currency,
  price: AnyPgColumn = listEntries.price,
) {
  const aliased = Object.entries(CURRENCY_ALIASES).flatMap(([alias, code]) =>
    rates[code] === undefined ? [] : [[alias, rates[code]] as const],
  );
  const table = Object.fromEntries(
    [...aliased, ...Object.entries(rates)].filter(([code]) => code !== "USD"),
  );

  if (Object.keys(table).length === 0) {
    console.warn("[market] No currency rates available — prices sorted as-is");
    return sql`${price}`;
  }

  return sql`(${price} * coalesce((${JSON.stringify(table)}::jsonb ->> upper(${currency}))::float8, 1))`;
}

type SaleListCols = {
  listType: AnyPgColumn;
  discoverable: AnyPgColumn;
  userId: AnyPgColumn;
  profileAddress: AnyPgColumn;
};

function shownSaleList(l: SaleListCols) {
  return and(
    eq(l.listType, "sale"),
    eq(l.discoverable, true),
    sql`(${l.profileAddress} IS NULL OR EXISTS (
      SELECT 1 FROM user_address ua
      WHERE ua.address = ${l.profileAddress} AND ua.user_id = ${l.userId}
    ))`,
  );
}

type EntryCols = {
  id: AnyPgColumn;
  price: AnyPgColumn;
  isQyop: AnyPgColumn;
  createdAt: AnyPgColumn;
};

function listingRank(rates: Record<string, number>, e: EntryCols, currency: AnyPgColumn) {
  const tier = sql`CASE WHEN ${e.isQyop} THEN 1 WHEN ${e.price} IS NULL THEN 2 ELSE 0 END`;
  const usd = sql`coalesce(${usdPriceExpr(rates, currency, e.price)}, 0)`;
  return { tier, usd };
}

const dupEntry = alias(listEntries, "dup_entry");
const dupList = alias(lists, "dup_list");

function cheapestOfCopy(rates: Record<string, number>): SQL {
  const mine = listingRank(rates, listEntries, lists.currency);
  const other = listingRank(rates, dupEntry, dupList.currency);
  return sql`NOT EXISTS (
    SELECT 1 FROM ${listEntries} AS ${dupEntry} JOIN ${lists} AS ${dupList} ON ${dupList.id} = ${dupEntry.listId}
    WHERE ${dupEntry.objektId} = ${listEntries.objektId}
      AND ${dupList.userId} = ${lists.userId}
      AND ${dupEntry.id} <> ${listEntries.id}
      AND NOT ${lists.hideSerial}
      AND NOT ${dupList.hideSerial}
      AND ${dupEntry.collectionSlug} IS NOT NULL
      AND ${dupEntry.bundleId} IS NULL
      AND ${shownSaleList(dupList)}
      AND (${other.tier}, ${other.usd}, ${listEntries.createdAt}, ${listEntries.id})
        < (${mine.tier}, ${mine.usd}, ${dupEntry.createdAt}, ${dupEntry.id})
  )`;
}

export function countedListings(rates: Record<string, number>) {
  return and(
    shownSaleList(lists),
    isNotNull(listEntries.collectionSlug),
    isNull(listEntries.bundleId),
    notTradeSanctioned(sql`${lists.userId}`),
    cheapestOfCopy(rates),
  );
}

export function pricedUsd(rates: Record<string, number>) {
  return sql`CASE WHEN ${listEntries.isQyop} OR ${listEntries.price} IS NULL THEN NULL ELSE ${usdPriceExpr(rates)} END`;
}

/** `original`, `reprint` or `unknown`, in a statement with both of `versionJoins`. */
export const listingVersion = sql`CASE WHEN r.slug IS NULL OR ${listEntries.createdAt} < ${REPRINT_2026.opensAt}::timestamptz THEN 'original' ELSE coalesce(v.version, 'unknown') END`;

export const onlyVersion = (which: ObjektVersion) =>
  sql`FILTER (WHERE ${listingVersion} = ${which})`;

/** Joined, because `= ANY` over the tokens is several times slower on the full summary. */
export function versionJoins(reprintable: string[], marks: ListingVersions) {
  return {
    reprintable: [
      sql`unnest(${sql.param(reprintable)}::text[]) AS r(slug)`,
      sql`r.slug = ${listEntries.collectionSlug}`,
    ],
    marks: [
      sql`unnest(${sql.param(marks.tokens)}::text[], ${sql.param(marks.versions)}::text[]) AS v(token_id, version)`,
      sql`v.token_id = ${listEntries.objektId}`,
    ],
  } satisfies Record<string, [SQL, SQL]>;
}

export async function fetchMarketSummary(
  rates: Record<string, number>,
  reprintable: string[],
  marks: ListingVersions,
): Promise<MarketSummaryEntry[]> {
  const figuresOf = (which: ObjektVersion) => {
    const only = onlyVersion(which);
    return {
      count: sql<number>`(count(*) ${only})::int`,
      minPrice: sql<number | null>`min(${pricedUsd(rates)}) ${only}`,
      hasQyop: sql<boolean>`coalesce(bool_or(${listEntries.isQyop}) ${only}, false)`,
      listedAt: sql<number | null>`extract(epoch from max(${listEntries.createdAt}) ${only})::int`,
    };
  };
  const joins = versionJoins(reprintable, marks);

  const rows = await db
    .select({
      slug: sql<string>`${listEntries.collectionSlug}`,
      count: sql<number>`count(*)::int`,
      minPrice: sql<number | null>`min(${pricedUsd(rates)})`,
      hasQyop: sql<boolean>`bool_or(${listEntries.isQyop})`,
      listedAt: sql<number>`extract(epoch from max(${listEntries.createdAt}))::int`,
      allOriginal: sql<boolean>`bool_and(${listingVersion} = 'original')`,
      original: figuresOf("original"),
      reprint: figuresOf("reprint"),
    })
    .from(listEntries)
    .innerJoin(lists, eq(listEntries.listId, lists.id))
    .leftJoin(...joins.reprintable)
    .leftJoin(...joins.marks)
    .where(countedListings(rates))
    .groupBy(listEntries.collectionSlug);

  return rows.map(({ allOriginal, original, reprint, ...both }) => ({
    ...both,
    ...versionsField(allOriginal, original, reprint),
  }));
}

type Executor = Pick<typeof db, "select">;

export type PriceSnapshotRow = {
  slug: string;
  listingCount: number;
  pricedCount: number;
  floorUsd: number;
  medianUsd: number;
  originalListingCount: number;
  originalFloorUsd: number | null;
  originalMedianUsd: number | null;
  reprintListingCount: number;
  reprintFloorUsd: number | null;
  reprintMedianUsd: number | null;
};

export async function fetchPriceSnapshot(
  executor: Executor,
  rates: Record<string, number>,
  reprintable: string[],
  marks: ListingVersions,
): Promise<PriceSnapshotRow[]> {
  const priced = pricedUsd(rates);
  const figuresOf = (which: ObjektVersion) => {
    const only = onlyVersion(which);
    return {
      count: sql<number>`(count(*) ${only})::int`,
      floor: sql<number | null>`(min(${priced}) ${only})::float8`,
      median: sql<
        number | null
      >`(percentile_cont(0.5) WITHIN GROUP (ORDER BY ${priced}) ${only})::float8`,
    };
  };
  const original = figuresOf("original");
  const reprint = figuresOf("reprint");
  const joins = versionJoins(reprintable, marks);

  return executor
    .select({
      slug: sql<string>`${listEntries.collectionSlug}`,
      listingCount: sql<number>`count(*)::int`,
      pricedCount: sql<number>`count(${priced})::int`,
      floorUsd: sql<number>`min(${priced})::float8`,
      medianUsd: sql<number>`(percentile_cont(0.5) WITHIN GROUP (ORDER BY ${priced}))::float8`,
      originalListingCount: original.count,
      originalFloorUsd: original.floor,
      originalMedianUsd: original.median,
      reprintListingCount: reprint.count,
      reprintFloorUsd: reprint.floor,
      reprintMedianUsd: reprint.median,
    })
    .from(listEntries)
    .innerJoin(lists, eq(listEntries.listId, lists.id))
    .leftJoin(...joins.reprintable)
    .leftJoin(...joins.marks)
    .where(countedListings(rates))
    .groupBy(listEntries.collectionSlug)
    .having(sql`count(${priced}) > 0`);
}
