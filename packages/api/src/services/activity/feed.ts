import { toIndexedArtist } from "@repo/cosmo/types/common";
import { indexer } from "@repo/db/indexer";
import { collections, objekts, transfers } from "@repo/db/indexer/schema";
import { Addresses } from "@repo/lib";
import { mapOwnedObjekt, mapTransfer } from "@repo/lib/server/objekt";
import { fetchPublicNicknames } from "@repo/lib/server/user";
import { type SQL, and, arrayOverlaps, desc, eq, inArray, ne, sql } from "drizzle-orm";

import type { ActivityFeedInput, ActivityFeedOutput } from "../../schemas/activity";
import type { CollectionFilters } from "../../schemas/common/filters";
import { getCollectionColumns } from "../objekt/collection-columns";
import { ownedObjektColumns } from "../objekt/reprint";
import { withSpinRewards } from "./spin-rewards";

const PAGE_SIZE = 300;
const FEW_COLLECTIONS = 100;
const FIRST_SEARCH_SIZE = 10_000;
const WIDER_SEARCH_SIZE = 50_000;

export async function fetchActivityPage(query: ActivityFeedInput): Promise<ActivityFeedOutput> {
  const transferResults = await fetchTransfers(query);

  const slicedResults = transferResults.slice(0, PAGE_SIZE);

  const addresses = slicedResults.flatMap((r) => [r.transfer.from, r.transfer.to]);

  const nicknameOf = await fetchPublicNicknames(Array.from(new Set(addresses)));

  const items = slicedResults.map((t) => {
    return {
      nickname: {
        from: nicknameOf(t.transfer.from),
        to: nicknameOf(t.transfer.to),
      },
      transfer: mapTransfer(t.transfer),
      objekt: mapOwnedObjekt(t.objekt, t.collection),
    };
  });

  const hasNextPage = transferResults.length > PAGE_SIZE;
  const nextCursor = hasNextPage
    ? {
        timestamp: new Date(transferResults[PAGE_SIZE - 1]!.transfer.timestamp).toISOString(),
        id: transferResults[PAGE_SIZE - 1]!.transfer.id,
      }
    : undefined;

  return { items: await withSpinRewards(items), nextCursor };
}

export function getCollectionFilters(query: CollectionFilters): SQL[] {
  const filters: SQL[] = [];
  if (query.artist.length)
    filters.push(inArray(collections.artist, query.artist.map(toIndexedArtist)));
  if (query.member.length) filters.push(arrayOverlaps(collections.members, query.member));
  if (query.season.length) filters.push(inArray(collections.season, query.season));
  if (query.class.length) filters.push(inArray(collections.class, query.class));
  if (query.on_offline.length) filters.push(inArray(collections.onOffline, query.on_offline));
  if (query.collection.length) filters.push(inArray(collections.collectionNo, query.collection));
  return filters;
}

/**
 * The collections a query's collection filters pick: `all` with no filters, `none` when no
 * collection matches, else `some` with `ids`, a subquery for `inArray`.
 */
export async function collectionScope(query: CollectionFilters) {
  const filters = getCollectionFilters(query);
  if (filters.length === 0) return { kind: "all" } as const;
  const scope = indexer
    .select({ id: collections.id })
    .from(collections)
    .where(and(...filters));
  const [any] = await indexer
    .select({ id: collections.id })
    .from(collections)
    .where(and(...filters))
    .limit(1);
  // `ids` sits in an object: a query builder is a thenable, so returning it bare would hand back
  // its rows
  return any === undefined ? ({ kind: "none" } as const) : ({ kind: "some", ids: scope } as const);
}

const transferSelect = {
  transfer: {
    id: transfers.id,
    from: transfers.from,
    to: transfers.to,
    timestamp: transfers.timestamp,
    hash: transfers.hash,
  },
  objekt: ownedObjektColumns,
  collection: getCollectionColumns(),
};

function getTypeFilters(type: ActivityFeedInput["type"]): SQL[] {
  const typeFilters = {
    mint: [eq(transfers.from, Addresses.NULL)],
    transfer: [ne(transfers.from, Addresses.NULL), ne(transfers.to, Addresses.SPIN)],
    spin: [eq(transfers.to, Addresses.SPIN)],
    all: [],
  };
  return typeFilters[type];
}

/**
 * As one `collection_id IN (…)` read, the planner walks back through every transfer when it expects
 * a match soon. For a collection quiet since long before the cursor, that ran for an hour.
 */
function newestInCollections(transferFilters: SQL[], collectionFilters: SQL[]) {
  return indexer.transaction(async (tx) => {
    // a statement goes on after its reader leaves, and holds one of the pool's few connections
    await tx.execute(sql`SET LOCAL statement_timeout = '10s'`);

    const searchRecent = (size: number) => {
      const recent = tx
        .select({
          id: transfers.id,
          timestamp: transfers.timestamp,
          collectionId: transfers.collectionId,
        })
        .from(transfers)
        .where(and(...transferFilters))
        .orderBy(desc(transfers.timestamp), desc(transfers.id))
        .limit(size)
        .as("recent");
      const picked = tx
        .select({ id: collections.id })
        .from(collections)
        .where(and(...collectionFilters));
      return tx
        .select({ id: recent.id })
        .from(recent)
        .where(inArray(recent.collectionId, picked))
        .orderBy(desc(recent.timestamp), desc(recent.id))
        .limit(PAGE_SIZE + 1);
    };

    const readEachCollection = () => {
      const newest = tx
        .select({ id: transfers.id, timestamp: transfers.timestamp })
        .from(transfers)
        .where(and(eq(transfers.collectionId, collections.id), ...transferFilters))
        .orderBy(desc(transfers.timestamp), desc(transfers.id))
        .limit(PAGE_SIZE + 1)
        .as("newest");
      return tx
        .select({ id: newest.id })
        .from(collections)
        .crossJoinLateral(newest)
        .where(and(...collectionFilters))
        .orderBy(desc(newest.timestamp), desc(newest.id))
        .limit(PAGE_SIZE + 1);
    };

    const collectionsUpToLimit = await tx
      .select({ id: collections.id })
      .from(collections)
      .where(and(...collectionFilters))
      .limit(FEW_COLLECTIONS + 1);
    if (collectionsUpToLimit.length <= FEW_COLLECTIONS) return readEachCollection();

    let found = await searchRecent(FIRST_SEARCH_SIZE);
    const widerSearchShouldFillPage =
      found.length * (WIDER_SEARCH_SIZE / FIRST_SEARCH_SIZE) > PAGE_SIZE;
    if (found.length <= PAGE_SIZE && widerSearchShouldFillPage) {
      found = await searchRecent(WIDER_SEARCH_SIZE);
    }
    return found.length > PAGE_SIZE ? found : readEachCollection();
  });
}

async function fetchTransfers(query: ActivityFeedInput) {
  const typeFilters = getTypeFilters(query.type);
  // a row comparison, so the (timestamp, id) indexes seek to the cursor; the same test spelled
  // with OR is only a filter, and a deep page walked every newer transfer
  const cursorFilter = query.cursor
    ? [
        sql`(${transfers.timestamp}, ${transfers.id}) < (${query.cursor.timestamp}::timestamptz, ${query.cursor.id}::uuid)`,
      ]
    : [];

  const scope = await collectionScope(query);
  if (scope.kind === "none") return [];

  if (scope.kind === "some") {
    const ids = await newestInCollections(
      [...cursorFilter, ...typeFilters],
      getCollectionFilters(query),
    );

    if (ids.length === 0) return [];

    const results = await indexer
      .select(transferSelect)
      .from(transfers)
      .innerJoin(objekts, eq(transfers.objektId, objekts.id))
      .innerJoin(collections, eq(transfers.collectionId, collections.id))
      .where(
        inArray(
          transfers.id,
          ids.map((t) => t.id),
        ),
      )
      .orderBy(desc(transfers.timestamp), desc(transfers.id));
    return results;
  }

  return indexer
    .select(transferSelect)
    .from(transfers)
    .innerJoin(objekts, eq(transfers.objektId, objekts.id))
    .innerJoin(collections, eq(transfers.collectionId, collections.id))
    .where(and(...cursorFilter, ...typeFilters))
    .orderBy(desc(transfers.timestamp), desc(transfers.id))
    .limit(PAGE_SIZE + 1);
}
