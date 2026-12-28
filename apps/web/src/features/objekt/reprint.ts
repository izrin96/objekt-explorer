import type { ValidObjekt } from "@repo/lib/types/objekt";

import { m } from "@/paraglide/messages";

export function isReprint(objekt: ValidObjekt): boolean {
  return "reprint" in objekt && objekt.reprint === true;
}

/** Whether a tile that stands for these copies is marked: only when every one is a reprint. */
export function allReprints(copies: readonly ValidObjekt[]): boolean {
  return copies.length > 0 && copies.every(isReprint);
}

const reprints = new WeakMap<ValidObjekt, ValidObjekt>();

/**
 * The collection as the reprint copy it stands for, for a card or a drawer that is handed only the
 * collection. The same object each time, so a memoized tile stays memoized.
 */
export function asReprint(
  collection: ValidObjekt | undefined,
  reprint: boolean | undefined,
): ValidObjekt | undefined {
  if (!collection || !reprint) return collection;
  let copy = reprints.get(collection);
  if (!copy) {
    copy = Object.assign({}, collection, { reprint: true as const });
    reprints.set(collection, copy);
  }
  return copy;
}

/** A copy's name where no chip fits: an accessible name, a dialog's line, a timeline's sentence. */
export function reprintName(name: string, reprint: boolean | undefined): string {
  return reprint ? m.objekt_reprint_name({ name }) : name;
}
