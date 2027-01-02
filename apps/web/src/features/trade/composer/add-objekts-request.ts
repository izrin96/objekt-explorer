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

export type Kept<T> = { ticked: ReadonlyMap<string, T>; price: AddPrice };

export const NOTHING_KEPT: Kept<never> = {
  ticked: new Map<string, never>(),
  price: { price: null, isQyop: false, note: "" },
};

export function withoutHeld<T>(
  ticked: ReadonlyMap<string, T>,
  held: Iterable<string>,
): ReadonlyMap<string, T> {
  const gone = new Set(held);
  return new Map([...ticked].filter(([key]) => !gone.has(key)));
}

export function heldKeys(entries: readonly { slug: string; tokenId?: string }[]): string[] {
  return entries.flatMap(({ slug, tokenId }) => (tokenId === undefined ? [slug] : [tokenId, slug]));
}

export function afterAdd<T>(kept: Kept<T>, sent: Iterable<string>): Kept<T> {
  const ticked = withoutHeld(kept.ticked, sent);
  return ticked.size === 0 ? NOTHING_KEPT : { ...kept, ticked };
}
