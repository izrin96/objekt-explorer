import type { ListObjekt } from "@repo/lib/types/objekt";

export function untransferableOf(objekts: readonly ListObjekt[]): ListObjekt[] {
  return objekts.filter((objekt) => objekt.transferable === false);
}

/**
 * The objekts Trade leaves out, by why. A listed collection, or an objekt of a list whose profile
 * is unlinked, doesn't tell whether it is still owned.
 */
export function splitLeftOut(leftOut: readonly ListObjekt[], listProfileIsLinked: boolean) {
  const unowned: ListObjekt[] = [];
  const untransferable: ListObjekt[] = [];
  const unknown: ListObjekt[] = [];
  for (const objekt of leftOut) {
    if (objekt.transferable === false) untransferable.push(objekt);
    else if (listProfileIsLinked && objekt.transferable === true) unowned.push(objekt);
    else unknown.push(objekt);
  }
  return { unowned, untransferable, unknown };
}

/** Keeps collections too: they carry no `transferable`, and only a known false counts. */
export function withoutUntransferable(objekts: readonly ListObjekt[]): ListObjekt[] {
  return objekts.filter((objekt) => objekt.transferable !== false);
}

export function isUntransferableGroup(group: readonly ListObjekt[]): boolean {
  return group.length > 0 && group.every((objekt) => objekt.transferable === false);
}
