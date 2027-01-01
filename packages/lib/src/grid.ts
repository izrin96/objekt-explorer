import { getCollectionEdition } from "./collection-edition";
import type { ValidObjekt } from "./types/objekt";

export type GridEdition = 1 | 2 | 3;

/** The collection numbers one Special Grid takes, by edition. */
export const GRID_NUMBERS: Record<GridEdition, readonly number[]> = {
  1: [101, 102, 103, 104, 105, 106, 107, 108],
  2: [109, 110, 111, 112, 113, 114, 115, 116],
  3: [117, 118, 119, 120],
};

type GridFields = Pick<ValidObjekt, "artist" | "season" | "collectionNo" | "class" | "onOffline">;

/**
 * The number an objekt fills in a grid, online or physical alike; null when no grid takes it.
 * idntt names no editions, and its one grid is edition 1 here.
 */
export function gridSlot(objekt: GridFields): { edition: GridEdition; number: number } | null {
  const isIdntt = objekt.artist === "idntt";
  if (objekt.class !== (isIdntt ? "Basic" : "First")) return null;
  const number = parseInt(objekt.collectionNo);
  const editions: GridEdition[] = isIdntt ? [1] : [1, 2, 3];
  const edition = editions.find((e) => GRID_NUMBERS[e].includes(number));
  return edition ? { edition, number } : null;
}

/** The edition whose grid gives this online Special; null for any other objekt. */
export function gridReward(objekt: GridFields): GridEdition | null {
  if (objekt.class !== "Special" || objekt.onOffline !== "online") return null;
  if (objekt.artist === "idntt") {
    return [301, 302].includes(parseInt(objekt.collectionNo)) ? 1 : null;
  }
  return getCollectionEdition(objekt);
}
