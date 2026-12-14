import type { ListObjekt } from "@repo/lib/types/objekt";

export function untransferableOf(objekts: readonly ListObjekt[]): ListObjekt[] {
  return objekts.filter((objekt) => objekt.transferable === false);
}

/** Keeps collections too: they carry no `transferable`, and only a known false counts. */
export function withoutUntransferable(objekts: readonly ListObjekt[]): ListObjekt[] {
  return objekts.filter((objekt) => objekt.transferable !== false);
}

export function isUntransferableGroup(group: readonly ListObjekt[]): boolean {
  return group.length > 0 && group.every((objekt) => objekt.transferable === false);
}
