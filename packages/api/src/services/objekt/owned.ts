import { toIndexedArtist } from "@repo/cosmo/types/common";
import { indexer } from "@repo/db/indexer";
import { collections, objekts, transfers } from "@repo/db/indexer/schema";
import { Addresses, chunkMap } from "@repo/lib";
import { heldKey } from "@repo/lib/held-by-key";
import { mapOwnedObjekt, overrideCollection } from "@repo/lib/server/objekt";
import type { HeldObjekt, IndexedObjekt } from "@repo/lib/types/objekt";
import { type SQL, and, count, desc, eq, inArray, lt, lte, or, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

import { TOKEN_CHUNK_SIZE } from "../../constants";
import type {
  HeldByOutput,
  OwnedByFilters,
  OwnedByOutput,
  OwnedCopiesOutput,
  OwnedCopy,
} from "../../schemas/objekts";
import { getCache, redis, redisFailOpen } from "../redis";
import { getCollectionColumns } from "./collection-columns";
import { getValidPins } from "./pins";
import { isReprint, ownedObjektColumns } from "./reprint";

const PER_PAGE = 8000;
const COPIES_PER_PAGE = 40_000;

function buildCollectionFilters(query: OwnedByFilters) {
  if (!query.artist?.length) return [];
  return [inArray(collections.artist, query.artist.map(toIndexedArtist))];
}

function cursorWhere(query: OwnedByFilters, receivedAt: AnyPgColumn) {
  if (!query.cursor) return undefined;
  return or(
    lt(receivedAt, query.cursor.receivedAt),
    and(eq(receivedAt, query.cursor.receivedAt), lt(objekts.id, query.cursor.id)),
  );
}

function cursorAfter(lastResult: { objekt: { receivedAt: Date | string; id: string } }) {
  return {
    receivedAt: new Date(lastResult.objekt.receivedAt).toISOString(),
    id: lastResult.objekt.id,
  };
}

const orderBy = (receivedAt: AnyPgColumn) => [desc(receivedAt), desc(objekts.id)];

export function isCheckpointUnavailable(address: string, query: OwnedByFilters): boolean {
  return !!query.at && address.toLowerCase() === Addresses.SPIN;
}

export async function fetchOwnedObjekts(
  address: string,
  query: OwnedByFilters,
): Promise<OwnedByOutput> {
  const { rows, nextCursor } = await ownedRows(
    address,
    query,
    ownedObjektColumns,
    getCollectionColumns(),
    PER_PAGE,
  );
  return {
    nextCursor,
    objekts: rows.map((row) => mapOwnedObjekt(row.objekt, row.collection)),
  };
}

/**
 * The same pages as `fetchOwnedObjekts` with each copy's own fields only: every row would
 * otherwise repeat its collection's twenty-odd fields, about 85% of the response.
 */
export async function fetchOwnedCopies(
  address: string,
  query: OwnedByFilters,
): Promise<OwnedCopiesOutput> {
  const { rows, nextCursor } = await ownedRows(
    address,
    query,
    COPY_COLUMNS,
    { slug: collections.slug },
    COPIES_PER_PAGE,
  );
  return {
    nextCursor,
    copies: rows.map(({ objekt, collection }) => {
      const copy: OwnedCopy = {
        id: objekt.id,
        slug: collection.slug,
        serial: objekt.serial,
        receivedAt: new Date(objekt.receivedAt).toISOString(),
        mintedAt: new Date(objekt.mintedAt).toISOString(),
        transferable: objekt.transferable,
      };
      if (objekt.reprint) copy.reprint = true;
      return copy;
    }),
  };
}

const COPY_COLUMNS = {
  id: objekts.id,
  serial: objekts.serial,
  receivedAt: objekts.receivedAt,
  mintedAt: objekts.mintedAt,
  transferable: objekts.transferable,
  reprint: isReprint,
};

async function ownedRows<
  O extends Pick<typeof objekts._.columns, "id" | "receivedAt"> & Record<string, AnyPgColumn | SQL>,
  C extends Record<string, AnyPgColumn>,
>(address: string, query: OwnedByFilters, objektColumns: O, collectionColumns: C, perPage: number) {
  const addr = address.toLowerCase();

  const collectionFilters = buildCollectionFilters(query);

  if (query.at) {
    const latest = indexer.$with("latest").as(
      indexer
        .selectDistinctOn([transfers.objektId], {
          objektId: transfers.objektId,
          to: transfers.to,
          timestamp: transfers.timestamp,
        })
        .from(transfers)
        .where(
          and(
            lte(transfers.timestamp, query.at),
            or(eq(transfers.from, addr), eq(transfers.to, addr)),
          ),
        )
        .orderBy(transfers.objektId, desc(transfers.timestamp)),
    );

    const mainQuery = indexer
      .with(latest)
      .select({
        objekt: {
          ...objektColumns,
          receivedAt: latest.timestamp,
        },
        collection: collectionColumns,
      })
      .from(latest)
      .innerJoin(objekts, eq(latest.objektId, objekts.id))
      .innerJoin(collections, eq(collections.id, objekts.collectionId))
      .where(and(eq(latest.to, addr), ...collectionFilters, cursorWhere(query, latest.timestamp)))
      .orderBy(...orderBy(latest.timestamp))
      .limit(perPage + 1);

    return page(await mainQuery, perPage);
  }

  const mainQuery = indexer
    .select({
      objekt: objektColumns,
      collection: collectionColumns,
    })
    .from(objekts)
    .innerJoin(collections, eq(objekts.collectionId, collections.id))
    .where(
      and(eq(objekts.owner, addr), ...collectionFilters, cursorWhere(query, objekts.receivedAt)),
    )
    .orderBy(...orderBy(objekts.receivedAt))
    .limit(perPage + 1);

  return page(await mainQuery, perPage);
}

function page<R extends { objekt: { receivedAt: Date | string; id: string } }>(
  results: R[],
  perPage: number,
) {
  const hasNext = results.length > perPage;
  return {
    nextCursor: hasNext ? cursorAfter(results[perPage - 1]!) : undefined,
    rows: results.slice(0, perPage),
  };
}

const CACHE_TTL = 60 * 5;

/** Drops Spin's cached held list, which carries collection colours, after a colour save. */
export function forgetSpinHeld() {
  return redisFailOpen("held-by evict", () => redis.del(heldKey(Addresses.SPIN)));
}

async function countHeld(addr: string) {
  const held = indexer.$with("held").as(
    indexer
      .select({
        collectionId: objekts.collectionId,
        copies: count().as("copies"),
        minSerial: sql<number>`min(${objekts.serial})`.as("min_serial"),
        minSerialTokenId:
          sql<string>`(array_agg(${objekts.id} order by ${objekts.serial}, ${objekts.id}))[1]`.as(
            "min_serial_token_id",
          ),
        firstReceivedAt: sql<string | Date>`min(${objekts.receivedAt})`.as("first_received_at"),
      })
      .from(objekts)
      .where(eq(objekts.owner, addr))
      .groupBy(objekts.collectionId),
  );

  const results = await indexer
    .with(held)
    .select({
      collection: getCollectionColumns(),
      copies: held.copies,
      minSerial: held.minSerial,
      firstReceivedAt: held.firstReceivedAt,
      minSerialTokenId: held.minSerialTokenId,
    })
    .from(held)
    .innerJoin(collections, eq(collections.id, held.collectionId));

  return results;
}

export async function fetchHeldObjekts(
  address: string,
  artist: OwnedByFilters["artist"],
): Promise<HeldByOutput> {
  const addr = address.toLowerCase();

  const rows =
    addr === Addresses.SPIN
      ? await getCache(heldKey(addr), CACHE_TTL, () => countHeld(addr))
      : await countHeld(addr);
  const all = rows.map((row): HeldObjekt =>
    Object.assign(overrideCollection(row.collection), {
      copies: row.copies,
      minSerial: row.minSerial,
      minSerialTokenId: row.minSerialTokenId,
      firstReceivedAt: new Date(row.firstReceivedAt).toISOString(),
    }),
  );
  const artists = artist?.map((a) => a.toLowerCase());

  return {
    collections: artists?.length
      ? all.filter((collection) => artists.includes(collection.artist.toLowerCase()))
      : all,
  };
}

/** The tokens of `tokenIds` that `address` holds now, deduplicated, in the order given. */
export async function ownedTokenIds(address: string, tokenIds: number[]) {
  const wanted = [...new Set(tokenIds)];
  if (wanted.length === 0) return [];
  const rows = await chunkMap(wanted.map(String), TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({ id: objekts.id })
      .from(objekts)
      .where(and(inArray(objekts.id, batch), eq(objekts.owner, address.toLowerCase()))),
  );
  const held = new Set(rows.map((row) => row.id));
  return wanted.filter((tokenId) => held.has(String(tokenId)));
}

const SHOWCASE_SCAN = 40;

/** A profile's first `limit` collections as its grid leads with them: its pins, then the newest received. */
export async function fetchShowcase(address: string, limit: number): Promise<IndexedObjekt[]> {
  const owner = address.toLowerCase();
  const read = (where: SQL | undefined) =>
    indexer
      .select({ id: objekts.id, collection: getCollectionColumns() })
      .from(objekts)
      .innerJoin(collections, eq(collections.id, objekts.collectionId))
      .where(where)
      .orderBy(desc(objekts.receivedAt), desc(objekts.id))
      .limit(SHOWCASE_SCAN);

  const pinned = (await getValidPins(address)).slice(0, SHOWCASE_SCAN).map((p) => `${p.tokenId}`);
  const [pinRows, newest] = await Promise.all([
    pinned.length > 0 ? read(inArray(objekts.id, pinned)) : [],
    read(eq(objekts.owner, owner)),
  ]);
  const place = new Map(pinned.map((id, i) => [id, i]));
  const rows = [...pinRows.toSorted((a, b) => place.get(a.id)! - place.get(b.id)!), ...newest];
  const bySlug = new Map(rows.map((row) => [row.collection.slug, row.collection]));
  return [...bySlug.values()].slice(0, limit).map(overrideCollection);
}
