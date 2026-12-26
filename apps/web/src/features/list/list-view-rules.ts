import { truncateAddress } from "@repo/lib/address";

import type { NearOpen, NearVerb } from "@/features/trade/near";

export function isTradeRole(listType: string): listType is "have" | "want" | "sale" {
  return listType === "have" || listType === "want" || listType === "sale";
}

export function rulesOnly({
  rules,
  entries,
  comparing,
  scopeNarrowed,
}: {
  rules: readonly unknown[] | undefined;
  entries: readonly unknown[] | undefined;
  comparing: boolean;
  scopeNarrowed: boolean;
}): boolean {
  if (comparing || scopeNarrowed) return false;
  return rules !== undefined && rules.length > 0 && entries?.length === 0;
}

type NearMatches = {
  slugs: ReadonlySet<string>;
  listIdsOf: Readonly<Record<string, readonly number[] | undefined>>;
  side: { verb: NearVerb };
};

type NearList = {
  listType: string;
  name: string;
  user?: { name?: string | null } | null;
  profileAddress?: string | null;
};

export function activeNearOf(
  objekt: { slug: string } | null,
  near: NearMatches | null,
  list: NearList,
): NearOpen | null {
  if (!objekt || !near?.slugs.has(objekt.slug) || !isTradeRole(list.listType)) return null;
  return {
    verb: near.side.verb,
    role: list.listType,
    theirList: list.name,
    myListIds: near.listIdsOf[objekt.slug] ?? [],
    person:
      list.user?.name ?? (list.profileAddress ? truncateAddress(list.profileAddress) : undefined),
  };
}
