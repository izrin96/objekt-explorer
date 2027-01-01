import type { ListObjekt } from "@repo/lib/types/objekt";

import { looseOf } from "@/features/list/set-entries";

type Entry = Pick<ListObjekt, "entryId" | "price" | "isQyop" | "set">;

/** A sale list's entries that ask nothing. A set's label says its price, so its objekts don't count. */
export function unpricedIds(entries: readonly Entry[], currency: string | null): number[] {
  if (currency === null) return [];
  return looseOf(entries).flatMap(({ entryId, price, isQyop }) =>
    price === null && !isQyop ? [entryId] : [],
  );
}
