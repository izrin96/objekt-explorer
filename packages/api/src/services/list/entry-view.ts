import { toIndexedArtist, type ValidArtist } from "@repo/cosmo/types/common";
import { db } from "@repo/db";
import { indexer } from "@repo/db/indexer";
import { collections, objekts } from "@repo/db/indexer/schema";
import type { ListEntry } from "@repo/db/schema";
import { chunkMap } from "@repo/lib";
import { reprintField } from "@repo/lib/reprint";
import { mapOwnedObjekt, overrideCollection } from "@repo/lib/server/objekt";
import type { ListEntryFields, ListObjekt } from "@repo/lib/types/objekt";
import { and, eq, inArray } from "drizzle-orm";

import { TOKEN_CHUNK_SIZE } from "../../constants";
import type { SetState } from "../../lib/list-sets";
import { getCollectionColumns, getPartialCollectionColumns } from "../objekt/collection-columns";
import { ownedObjektColumns } from "../objekt/reprint";
import { fetchCollectionsBySlug } from "./collections";

interface ListEntryTransformConfig {
  artists?: ValidArtist[];
  hideSerial?: boolean;
  sets?: ReadonlyMap<number, SetState>;
}

type EntryPick = Pick<
  ListEntry,
  | "collectionSlug"
  | "objektId"
  | "id"
  | "price"
  | "isQyop"
  | "note"
  | "ratio"
  | "bundleId"
  | "version"
>;

function entryFields(
  entry: EntryPick,
  sets?: ReadonlyMap<number, SetState>,
): ListEntryFields & { id: string } {
  const set = entry.bundleId === null ? undefined : sets?.get(entry.bundleId);
  return {
    id: entry.id.toString(),
    entryId: entry.id,
    price: entry.price,
    isQyop: entry.isQyop,
    note: entry.note,
    ratio: entry.ratio,
    ...(entry.version && { version: entry.version }),
    ...(set && {
      set: {
        id: set.id,
        size: set.size,
        price: set.price,
        asks: set.asks,
        missing: set.missing,
        ...(set.gone.has(entry.id) && { gone: true }),
      },
    }),
  };
}

async function buildProfileListEntries(
  entries: EntryPick[],
  config?: ListEntryTransformConfig,
): Promise<ListObjekt[]> {
  const objektIds = entries.map((e) => e.objektId).filter((a) => a !== null);

  if (objektIds.length === 0) return [];

  const objektsData = await chunkMap(objektIds, TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({
        objekt: ownedObjektColumns,
        collection: getCollectionColumns(),
      })
      .from(objekts)
      .innerJoin(collections, eq(collections.id, objekts.collectionId))
      .where(
        and(
          inArray(objekts.id, batch),
          ...(config?.artists?.length
            ? [inArray(collections.artist, config.artists.map(toIndexedArtist))]
            : []),
        ),
      ),
  );

  const objektMap = new Map(objektsData.map((o) => [o.objekt.id, o]));

  return entries
    .filter((e) => e.objektId !== null)
    .map((entry) => {
      const data = objektMap.get(entry.objektId!);
      if (!data) return null;
      const objekt = config?.hideSerial
        ? {
            ...overrideCollection(data.collection),
            transferable: data.objekt.transferable,
            ...reprintField(data.objekt.reprint),
          }
        : mapOwnedObjekt(data.objekt, data.collection);
      return Object.assign({}, objekt, entryFields(entry, config?.sets));
    })
    .filter((a) => a !== null);
}

async function buildNormalListEntries(
  entries: EntryPick[],
  config?: ListEntryTransformConfig,
): Promise<ListObjekt[]> {
  const validEntries = entries
    .toSorted((a, b) => a.id - b.id)
    .filter((a) => a.collectionSlug !== null);

  const slugs = validEntries.map((a) => a.collectionSlug!);
  const collectionsData = await fetchCollectionsBySlug(slugs, config?.artists ?? []);
  const collectionsMap = new Map(collectionsData.map((c) => [c.slug, c]));

  return validEntries
    .filter((a) => collectionsMap.has(a.collectionSlug!))
    .map((entry) => {
      const collectionSlug = entry.collectionSlug!;
      const collection = collectionsMap.get(collectionSlug)!;
      return Object.assign({}, collection, entryFields(entry, config?.sets));
    });
}

export async function buildListEntries(
  entries: EntryPick[],
  isProfileBind: boolean,
  config?: ListEntryTransformConfig,
): Promise<ListObjekt[]> {
  if (isProfileBind) {
    return buildProfileListEntries(entries, config);
  }
  return buildNormalListEntries(entries, config);
}

export async function fetchPartialOwnedListCollections(slug: string, userId: string) {
  const list = await db.query.lists.findFirst({
    columns: { isProfileBind: true },
    where: { slug, userId },
    with: {
      entries: {
        columns: {
          collectionSlug: true,
          objektId: true,
          version: true,
        },
        where: { ruleId: { isNull: true } },
      },
    },
  });

  if (!list) return [];

  if (list.isProfileBind) {
    const objektIds = list.entries.map((e) => e.objektId).filter((a) => a !== null);

    if (objektIds.length === 0) return [];

    const objektsData = await chunkMap(objektIds, TOKEN_CHUNK_SIZE, (batch) =>
      indexer
        .select({
          id: objekts.id,
          collection: {
            ...getPartialCollectionColumns(),
          },
        })
        .from(objekts)
        .innerJoin(collections, eq(collections.id, objekts.collectionId))
        .where(and(inArray(objekts.id, batch), eq(objekts.transferable, true))),
    );

    const objektToCollection = new Map(objektsData.map((o) => [o.id, o.collection]));

    return list.entries
      .filter((e) => e.objektId !== null)
      .map((e) => {
        const collection = objektToCollection.get(e.objektId!);
        return collection ?? null;
      })
      .filter((a) => a !== null);
  }

  const slugs = [...new Set(list.entries.map((e) => e.collectionSlug).filter((a) => a !== null))];

  if (slugs.length === 0) return [];

  const foundCollections = await chunkMap(slugs, TOKEN_CHUNK_SIZE, (batch) =>
    indexer
      .select({
        ...getPartialCollectionColumns(),
      })
      .from(collections)
      .where(inArray(collections.slug, batch)),
  );

  const slugToCollection = new Map(foundCollections.map((c) => [c.slug, c]));

  return list.entries
    .filter((e) => e.collectionSlug !== null)
    .map((e) => {
      const collection = slugToCollection.get(e.collectionSlug!);
      if (!collection) return null;
      return e.version ? Object.assign({}, collection, { version: e.version }) : collection;
    })
    .filter((a) => a !== null);
}
