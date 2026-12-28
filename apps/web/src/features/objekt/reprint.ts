import type { ValidObjekt } from "@repo/lib/types/objekt";

import { m } from "@/paraglide/messages";

export function isReprint(objekt: ValidObjekt): boolean {
  return "reprint" in objekt && objekt.reprint === true;
}

export function allReprints(copies: readonly ValidObjekt[]): boolean {
  return copies.length > 0 && copies.every(isReprint);
}

const reprints = new WeakMap<ValidObjekt, ValidObjekt>();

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

export function stackFront<T extends ValidObjekt>(copies: readonly T[]): T | undefined {
  const front = copies[0];
  if (!front || !isReprint(front) || allReprints(copies)) return front;
  return { ...front, reprint: undefined };
}

export function reprintName(name: string, reprint: boolean | undefined): string {
  return reprint ? m.objekt_reprint_name({ name }) : name;
}
