import type { ObjektVersion } from "@repo/lib/reprint";
import type { ListEntryFields, ValidObjekt } from "@repo/lib/types/objekt";

import { m } from "@/paraglide/messages";

export function entryVersion(objekt: ValidObjekt): ObjektVersion | undefined {
  return (objekt as ValidObjekt & Pick<ListEntryFields, "version">).version;
}

export function isReprint(objekt: ValidObjekt): boolean {
  return ("reprint" in objekt && objekt.reprint === true) || entryVersion(objekt) === "reprint";
}

export function versionOf(objekt: ValidObjekt): ObjektVersion | null {
  const said = entryVersion(objekt);
  if (said) return said;
  if (isReprint(objekt)) return "reprint";
  return "transferable" in objekt ? "original" : null;
}

export function sameVersion<T extends ValidObjekt>(copies: readonly T[], objekt: ValidObjekt): T[] {
  const version = versionOf(objekt);
  return copies.filter((copy) => versionOf(copy) === version);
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
  return { ...front, reprint: undefined, version: undefined };
}

export function reprintName(name: string, reprint: boolean | undefined): string {
  return reprint ? m.objekt_reprint_name({ name }) : name;
}

export function versionName(name: string, version: ObjektVersion | null | undefined): string {
  if (!version) return name;
  const label = version === "reprint" ? m.objekt_reprint() : m.objekt_original();
  return m.want_version_name({ name, version: label });
}
