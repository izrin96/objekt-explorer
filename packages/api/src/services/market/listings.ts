import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { objekts } from "@repo/db/indexer/schema";
import { listEntries, lists, messagePref, userAddress } from "@repo/db/schema";
import { normalizeCurrency } from "@repo/lib/currency";
import { copyKeys, type ObjektVersion, reprintField } from "@repo/lib/reprint";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { isMessageable, toMessagePref } from "../../lib/chat-rules";
import { listingMarks, versionsField } from "../../lib/listing-versions";
import type {
  MarketListingsInput,
  MarketStatsOutput,
  ViewerMarketListing,
  ViewerMarketListingsOutput,
} from "../../schemas/market";
import { notBlockedEither } from "../moderation/safety";
import { isReprint, versionsOfCopies } from "../objekt/reprint";
import { reprintableSlugs } from "../trade/feed/reprints";
import {
  countedListings,
  listingVersion,
  onlyVersion,
  pricedUsd,
  usdPriceExpr,
  versionJoins,
} from "./aggregate";
import { getUsdRates } from "./currency-rates";
import { recentlyListed } from "./versions";

async function fetchObjektMap(
  objektIds: string[],
): Promise<Map<string, { serial: number | null; transferable: boolean | null; reprint: boolean }>> {
  if (objektIds.length === 0) return new Map();

  const rows = await indexer
    .select({
      id: objekts.id,
      serial: objekts.serial,
      transferable: objekts.transferable,
      reprint: isReprint,
    })
    .from(objekts)
    .where(inArray(objekts.id, objektIds));

  return new Map(rows.map((o) => [o.id, o]));
}

function listingsWhere(rates: Record<string, number>, collectionSlug: string) {
  return and(countedListings(rates), eq(listEntries.collectionSlug, collectionSlug));
}

const ALL_ORIGINAL = versionJoins([], { tokens: [], versions: [] });

/** `versionJoins` for one collection. The indexer is read only when a copy was listed recently. */
async function collectionVersionJoins(collectionSlug: string) {
  const tokenIds = await recentlyListed(db, [collectionSlug]);
  if (tokenIds.length > 0 && !(await reprintableSlugs()).includes(collectionSlug)) {
    return ALL_ORIGINAL;
  }
  // with none read, the collection still counts as one that can be a reprint: a copy listed since is unknown
  return versionJoins([collectionSlug], listingMarks(tokenIds, await versionsOfCopies(tokenIds)));
}

export async function fetchListedKeys(slugs: string[]): Promise<Set<string>> {
  if (slugs.length === 0) return new Set();
  const rates = await getUsdRates();
  const rows = await db
    .select({ slug: listEntries.collectionSlug, objektId: listEntries.objektId })
    .from(listEntries)
    .innerJoin(lists, eq(listEntries.listId, lists.id))
    .where(
      and(
        countedListings(rates),
        sql`${listEntries.collectionSlug} = ANY(${sql.param(slugs)}::text[])`,
      ),
    );
  const versions = await versionsOfCopies(rows.flatMap((row) => row.objektId ?? []));
  return new Set(
    rows.flatMap((row) => copyKeys(row.slug!, row.objektId ? versions.get(row.objektId) : null)),
  );
}

/**
 * One collection's listings. With a viewer, `messageable` is false for a seller either of
 * them blocked; the public route drops the field.
 */
export async function findListings(input: MarketListingsInput, viewerId: string | null) {
  const [rates, joins] = await Promise.all([
    getUsdRates(),
    input.version ? collectionVersionJoins(input.collectionSlug) : ALL_ORIGINAL,
  ]);

  const where = and(
    listingsWhere(rates, input.collectionSlug),
    input.version && sql`${listingVersion} = ${input.version}`,
  );

  const baseQuery = () =>
    db
      .select({
        id: listEntries.id,
        price: listEntries.price,
        isQyop: listEntries.isQyop,
        note: listEntries.note,
        createdAt: listEntries.createdAt,
        objektId: listEntries.objektId,
        hideSerial: lists.hideSerial,
        currency: lists.currency,
        slug: lists.slug,
        profileSlug: lists.profileSlug,
        profileAddress: lists.profileAddress,
        ownerNickname: userAddress.nickname,
        messageAllow: messagePref.allow,
        blocked: viewerId
          ? sql<boolean>`NOT ${notBlockedEither(viewerId, sql`${lists.userId}`)}`
          : sql<boolean>`false`,
      })
      .from(listEntries)
      .innerJoin(lists, eq(listEntries.listId, lists.id))
      .leftJoin(userAddress, eq(lists.profileAddress, userAddress.address))
      .leftJoin(messagePref, eq(messagePref.userId, lists.userId))
      .leftJoin(...joins.reprintable)
      .leftJoin(...joins.marks)
      .where(where);

  const dir = input.sortDir === "desc" ? desc : asc;

  const paginatedRows =
    input.sortBy === "price"
      ? await baseQuery()
          .orderBy(
            sql`CASE WHEN ${listEntries.isQyop} THEN 1 WHEN ${listEntries.price} IS NULL THEN 2 ELSE 0 END`,
            dir(usdPriceExpr(rates)),
            dir(listEntries.id),
          )
          .offset(input.offset)
          .limit(input.limit + 1)
      : await baseQuery()
          .orderBy(dir(listEntries.createdAt), dir(listEntries.id))
          .offset(input.offset)
          .limit(input.limit + 1);

  const hasMore = paginatedRows.length > input.limit;
  const rows = hasMore ? paginatedRows.slice(0, input.limit) : paginatedRows;
  const nextOffset = hasMore ? input.offset + rows.length : undefined;

  const objektIds = rows.map((r) => r.objektId).filter((id): id is string => id !== null);
  const objektMap = await fetchObjektMap(objektIds);

  const items = rows.map((row) => {
    const objekt = row.objektId ? objektMap.get(row.objektId) : null;
    const nickname = row.ownerNickname || null;
    const currency = row.currency ? normalizeCurrency(row.currency) : null;
    const rate = currency ? (rates[currency] ?? 1) : 1;
    const usdPrice = row.price !== null ? row.price * rate : null;

    return {
      id: row.id,
      price: row.price,
      isQyop: row.isQyop,
      note: row.note,
      createdAt: row.createdAt,
      currency,
      usdPrice,
      list: {
        slug: row.slug,
        profileSlug: row.profileSlug,
        profile: row.profileAddress ? { nickname, address: row.profileAddress } : null,
      },
      serial: row.hideSerial ? null : (objekt?.serial ?? null),
      objektId: row.hideSerial ? null : row.objektId,
      messageable: !row.blocked && isMessageable(toMessagePref({ allow: row.messageAllow })),
      transferable: row.hideSerial ? null : (objekt?.transferable ?? null),
      ...reprintField(objekt?.reprint),
    } satisfies ViewerMarketListing;
  });

  return {
    items,
    hasMore,
    nextOffset,
  } satisfies ViewerMarketListingsOutput;
}

/** One collection's listing count, floor, median and highest price, and sellers. */
export async function fetchMarketStats(collectionSlug: string) {
  const [rates, joins] = await Promise.all([getUsdRates(), collectionVersionJoins(collectionSlug)]);
  const figuresOf = (which: ObjektVersion) => {
    const only = onlyVersion(which);
    return {
      total: sql<number>`(count(*) ${only})::int`,
      floorPrice: sql<number | null>`min(${pricedUsd(rates)}) ${only}`,
      medianPrice: sql<
        number | null
      >`(percentile_cont(0.5) WITHIN GROUP (ORDER BY ${pricedUsd(rates)}) ${only})::float8`,
      maxPrice: sql<number | null>`(max(${pricedUsd(rates)}) ${only})::float8`,
      sellers: sql<number>`(count(DISTINCT ${lists.profileAddress}) ${only})::int`,
    };
  };

  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      floorPrice: sql<number | null>`min(${pricedUsd(rates)})`,
      medianPrice: sql<
        number | null
      >`(percentile_cont(0.5) WITHIN GROUP (ORDER BY ${pricedUsd(rates)}))::float8`,
      maxPrice: sql<number | null>`max(${pricedUsd(rates)})::float8`,
      sellers: sql<number>`count(DISTINCT ${lists.profileAddress})::int`,
      allOriginal: sql<boolean>`coalesce(bool_and(${listingVersion} = 'original'), true)`,
      original: figuresOf("original"),
      reprint: figuresOf("reprint"),
    })
    .from(listEntries)
    .innerJoin(lists, eq(listEntries.listId, lists.id))
    .leftJoin(...joins.reprintable)
    .leftJoin(...joins.marks)
    .where(listingsWhere(rates, collectionSlug));

  // aggregate without GROUP BY always yields exactly one row
  const { allOriginal, original, reprint, ...both } = row!;
  return {
    ...both,
    ...versionsField(allOriginal, original, reprint),
  } satisfies MarketStatsOutput;
}
