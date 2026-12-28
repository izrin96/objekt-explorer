import type { ValidObjekt } from "@repo/lib/types/objekt";

import { getCollectionShortNo, isObjektOwned } from "./objekt-utils";
import { isReprint, reprintName } from "./reprint";

export function collectionName(
  slug: string,
  collection: Pick<ValidObjekt, "member" | "artist" | "season" | "collectionNo"> | undefined,
) {
  return collection ? `${collection.member} ${getCollectionShortNo(collection)}` : slug;
}

export function copyName(objekt: ValidObjekt) {
  const base = collectionName(objekt.slug, objekt);
  return reprintName(isObjektOwned(objekt) ? `${base} #${objekt.serial}` : base, isReprint(objekt));
}
