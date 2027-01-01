import type { ListType } from "@repo/api/schemas/list";

import { addToListInput } from "@/features/list/add-to-list-source";

export type AddList = { slug: string; listType: ListType; isProfileBind: boolean };

export type AddPrice = { price: number | null; isQyop: boolean; note: string };

export function addSourceOf(list: AddList): "owned" | "collections" | null {
  if (list.listType === "want") return "collections";
  if ((list.listType === "have" || list.listType === "sale") && list.isProfileBind) return "owned";
  return null;
}

export function addObjektsRequest(list: AddList, keys: readonly string[], price: AddPrice) {
  const source = addSourceOf(list);
  if (source === null || keys.length === 0) return null;
  return addToListInput({
    slug: list.slug,
    skipDups: true,
    from:
      source === "owned"
        ? { type: "objekts", tokenIds: [...keys] }
        : { type: "collections", slugs: [...keys] },
    isSale: list.listType === "sale",
    ...price,
  });
}

/** What was ticked and typed in a side's Add objekts, kept while the composer is open. */
export type Kept<T> = { ticked: ReadonlyMap<string, T>; price: AddPrice };

export const NOTHING_KEPT: Kept<never> = {
  ticked: new Map<string, never>(),
  price: { price: null, isQyop: false, note: "" },
};

/** Ticks the side has not come to hold: a tick's key is a copy's token id or a collection slug. */
export function withoutHeld<T>(
  ticked: ReadonlyMap<string, T>,
  held: Iterable<string>,
): ReadonlyMap<string, T> {
  const gone = new Set(held);
  return new Map([...ticked].filter(([key]) => !gone.has(key)));
}
