import type { ValidObjekt } from "@repo/lib/types/objekt";

import { collectionName } from "@/features/objekt/collection-name";
import { isObjektOwned } from "@/features/objekt/objekt-utils";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

export function tickedName(objekt: ValidObjekt) {
  const base = collectionName(objekt.slug, objekt);
  return isObjektOwned(objekt) ? `${base} #${objekt.serial}` : base;
}

export function tileName(name: string, { length }: readonly unknown[]) {
  return length > 1 ? m.want_count_name({ name, count: formatCount(length) }) : name;
}
