import { toIndexedArtist, type ValidArtist } from "@repo/cosmo/types/common";
import type { IndexedObjekt } from "@repo/lib/types/objekt";

import type {
  CollectionListInput,
  CollectionListOutput,
  SlimCollectionListOutput,
} from "../schemas/collections";

export type ListShape = Pick<CollectionListInput, "originals" | "ids">;
export type ShapedList = CollectionListOutput | SlimCollectionListOutput;

export function shapeRows(rows: IndexedObjekt[], { originals, ids }: ListShape): ShapedList {
  for (const row of rows) {
    if (!originals) {
      delete row.originalFrontImage;
      delete row.originalBackImage;
    }
  }
  if (ids) return { collections: rows };
  return {
    collections: rows.map((row): Omit<IndexedObjekt, "id"> => {
      delete (row as Partial<IndexedObjekt>).id;
      return row;
    }),
  };
}

/**
 * The rows of the given artists, in `rows`' order, shaped. `rows` may be a shared cache: it is
 * never changed, each kept row is copied before `shapeRows` deletes fields from it.
 */
export function shapeArtistRows(
  rows: readonly IndexedObjekt[],
  artists: readonly ValidArtist[],
  shape: ListShape,
): ShapedList {
  const indexed = new Set<string>(artists.map(toIndexedArtist));
  const kept = [];
  for (const row of rows) if (indexed.has(row.artist)) kept.push({ ...row });
  return shapeRows(kept, shape);
}
