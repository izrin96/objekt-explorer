import { db } from "@repo/db";
import { listEntries, lists } from "@repo/db/schema";
import { UNDECIDED_MS } from "@repo/lib/reprint";
import { tradeVersionKey } from "@repo/lib/server/list-touch";
import { and, eq, isNotNull } from "drizzle-orm";

import {
  addressesByUser,
  collectionVerdict,
  copyPairsOf,
  groupByMatchKey,
  withVersions,
} from "../../../lib/trade-rank";
import { listTradeStateSql } from "../../../lib/trade-sql";
import { narrowIndex, ruleOnlyWant, type Viewer, wantIndexes } from "../../../lib/trade-viewer";
import { unique } from "../../../lib/unique";
import { reprintsAmong } from "../../objekt/reprint";
import { getCache, redis, redisFailOpen } from "../../redis";
import { boundOfferList, matchableList, ownMatchList } from "../lists";
import { fetchAddresses, fetchHoldings } from "../matches/holdings";

const HAVE_TTL_SECONDS = 300;

async function computeHaveIndex(userId: string): Promise<[string, number[]][]> {
  const [entries, addressRows] = await Promise.all([
    db
      .select({
        listId: listEntries.listId,
        slug: listEntries.collectionSlug,
        objektId: listEntries.objektId,
      })
      .from(listEntries)
      .innerJoin(lists, eq(lists.id, listEntries.listId))
      .where(
        and(
          eq(lists.userId, userId),
          boundOfferList,
          ownMatchList,
          isNotNull(listEntries.collectionSlug),
        ),
      ),
    fetchAddresses([userId]),
  ]);
  if (entries.length === 0) return [];

  const addresses = addressesByUser(addressRows).get(userId) ?? new Set<string>();
  const owned = entries.map((entry) => ({
    listId: entry.listId,
    slug: entry.slug!,
    objektId: entry.objektId,
  }));
  const tokenIds = unique(owned.flatMap((entry) => entry.objektId ?? []));
  const [holdings, reprints] = await Promise.all([
    fetchHoldings(
      tokenIds,
      copyPairsOf(
        owned.map((entry) => ({ slug: entry.slug, objektId: entry.objektId, addresses })),
      ),
    ),
    reprintsAmong(tokenIds),
  ]);
  const versioned = withVersions(holdings, tokenIds, reprints, Date.now() - UNDECIDED_MS);
  return [...groupByMatchKey(owned, versioned)].flatMap(([key, group]) => {
    const { verdict, listIds } = collectionVerdict(group, addresses, versioned);
    return verdict === "ok" ? [[key, listIds] as [string, number[]]] : [];
  });
}

export async function hasTradeList(userId: string) {
  const [row] = await db
    .select({ id: lists.id })
    .from(lists)
    .where(and(eq(lists.userId, userId), matchableList, ownMatchList))
    .limit(1);
  return row !== undefined;
}

export async function fetchViewer(userId: string): Promise<Viewer> {
  const version =
    (await redisFailOpen("trade version", () => redis.get(tradeVersionKey(userId)))) ?? "0";
  const [haveIndex, saleLists, wantLists, wantRows] = await Promise.all([
    getCache(`trade:have-lists:3:${userId}:${version}`, HAVE_TTL_SECONDS, () =>
      computeHaveIndex(userId),
    ),
    db
      .select({ id: lists.id, takesSwaps: listTradeStateSql("lists", "takesSwaps") })
      .from(lists)
      .where(and(eq(lists.userId, userId), eq(lists.listType, "sale"), ownMatchList)),
    db
      .select({
        id: lists.id,
        matchSale: listTradeStateSql("lists", "matchSale"),
        matchHave: listTradeStateSql("lists", "matchHave"),
      })
      .from(lists)
      .where(and(eq(lists.userId, userId), eq(lists.listType, "want"), ownMatchList)),
    db
      .selectDistinct({
        listId: listEntries.listId,
        slug: listEntries.collectionSlug,
        ruleId: listEntries.ruleId,
        version: listEntries.version,
      })
      .from(listEntries)
      .innerJoin(lists, eq(lists.id, listEntries.listId))
      .where(
        and(
          eq(lists.userId, userId),
          eq(lists.listType, "want"),
          ownMatchList,
          isNotNull(listEntries.collectionSlug),
        ),
      ),
  ]);
  const { want, handWant, ruleRows } = wantIndexes(
    wantRows.map((row) => ({ ...row, slug: row.slug! })),
  );
  const have = new Map(haveIndex);
  const saleIds = new Set(saleLists.map((list) => list.id));
  const swapSaleIds = new Set(saleLists.flatMap((list) => (list.takesSwaps ? [list.id] : [])));
  const noSaleIds = new Set(wantLists.flatMap((list) => (list.matchSale ? [] : [list.id])));
  const noHaveIds = new Set(wantLists.flatMap((list) => (list.matchHave ? [] : [list.id])));
  return {
    have,
    want,
    tradeHave: narrowIndex(have, (id) => !saleIds.has(id) || swapSaleIds.has(id)),
    saleHave: narrowIndex(have, (id) => saleIds.has(id)),
    tradeWant: narrowIndex(want, (id) => !noHaveIds.has(id)),
    saleWant: narrowIndex(want, (id) => !noSaleIds.has(id)),
    ruleWant: ruleOnlyWant(ruleRows, handWant),
    ruleRows,
    handWant,
  };
}
