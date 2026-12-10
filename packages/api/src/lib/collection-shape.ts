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
