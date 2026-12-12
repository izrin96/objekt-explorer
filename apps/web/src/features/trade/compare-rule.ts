import { canBeOnTrade, inOwnMatches, pickedSides } from "@repo/api/schemas/list";
import type { PostType } from "@repo/api/schemas/trade";

export type TradeList = {
  id: number;
  slug: string;
  name: string;
  listType: "have" | "want" | "sale";
  linkedListId: number | null;
};

export function tradeListsOf(
  lists: readonly {
    id: number;
    slug: string;
    name: string;
    listType: TradeList["listType"] | "general";
    isProfileBind: boolean;
    postOnly?: boolean;
    discoverable?: boolean | null;
    linkedList?: { id: number } | null;
  }[],
): TradeList[] {
  return lists.flatMap((list) =>
    list.listType !== "general" &&
    canBeOnTrade(list.listType, list.isProfileBind) &&
    inOwnMatches(list)
      ? [
          {
            id: list.id,
            slug: list.slug,
            name: list.name,
            listType: list.listType,
            linkedListId: list.linkedList?.id ?? null,
          },
        ]
      : [],
  );
}

export function pickOf(list: TradeList, tradeLists: readonly TradeList[]) {
  const sides = pickedSides(list, tradeLists);
  return {
    paired: sides.paired,
    ways: { have: sides.haveListIds.length > 0, want: sides.wantListIds.length > 0 },
  };
}

export type Scope = { mutual: boolean; type: PostType };

export function scopeOf(mode: string, type: PostType): Scope {
  const mutual = mode === "mutual";
  return { mutual, type: mutual ? "wtt" : type };
}

export type CompareRefusal = "oneWay";

export function compareRefusal(
  list: TradeList,
  tradeLists: readonly TradeList[],
  scope: Scope,
): CompareRefusal | null {
  const { ways } = pickOf(list, tradeLists);
  return scope.mutual && !(ways.have && ways.want) ? "oneWay" : null;
}

export const canCompare = (list: TradeList, tradeLists: readonly TradeList[], scope: Scope) =>
  compareRefusal(list, tradeLists, scope) === null;

export function comparedList(
  slug: string | undefined,
  tradeLists: readonly TradeList[],
  scope: Scope,
) {
  return tradeLists.find((item) => item.slug === slug && canCompare(item, tradeLists, scope));
}

export type CompareOption =
  | { kind: "pair"; have: TradeList; want: TradeList }
  | { kind: "one"; list: TradeList };

export function compareOptions(tradeLists: readonly TradeList[]): CompareOption[] {
  const options: CompareOption[] = [];
  const placed = new Set<number>();
  for (const item of tradeLists) {
    if (placed.has(item.id)) continue;
    placed.add(item.id);
    const { paired } = pickOf(item, tradeLists);
    if (!paired || placed.has(paired.id)) {
      options.push({ kind: "one", list: item });
      continue;
    }
    placed.add(paired.id);
    const [have, want] = item.listType === "want" ? [paired, item] : [item, paired];
    options.push({ kind: "pair", have, want });
  }
  return options;
}

export function compareValue(list: TradeList, tradeLists: readonly TradeList[]) {
  const { paired } = pickOf(list, tradeLists);
  return paired && list.listType === "want" ? paired.slug : list.slug;
}
