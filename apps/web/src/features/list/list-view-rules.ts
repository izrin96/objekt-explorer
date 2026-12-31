import { truncateAddress } from "@repo/lib/address";
import { canBeReprint } from "@repo/lib/reprint";

import type { NearOpen, NearVerb } from "@/features/trade/near";

import type { VersionedEntry } from "./keeps-version";

export function isTradeRole(listType: string): listType is "have" | "want" | "sale" {
  return listType === "have" || listType === "want" || listType === "sale";
}

export function offersVersion(
  list: { listType: string; isProfileBind: boolean },
  entries: readonly VersionedEntry[],
): boolean {
  if (list.isProfileBind) return true;
  if (list.listType === "want") return entries.some(canBeReprint);
  return entries.some(({ version }) => version !== undefined);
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

export function matchedRules<T extends { ruleId: number }, R extends { id: number }>(
  tiles: readonly T[],
  rules: readonly R[],
): (T & { rule: R })[] {
  const byId = new Map(rules.map((rule) => [rule.id, rule]));
  return tiles.flatMap((tile) => {
    const rule = byId.get(tile.ruleId);
    return rule ? [{ ...tile, rule }] : [];
  });
}

export function matchesBody({
  matched,
  rulesMatched,
  objekts,
  shown,
  hasRules,
  scopeNarrowed,
}: {
  matched: ReadonlySet<string> | null;
  rulesMatched: number;
  objekts: readonly { slug: string }[];
  shown: number;
  hasRules: boolean;
  scopeNarrowed: boolean;
}): "nothing-matches" | "rules-match" | "filters-hide" | "artists-hide" | "list-behind" | null {
  if (!matched) return null;
  if (matched.size > 0) {
    if (shown > 0) return null;
    if (objekts.some(({ slug }) => matched.has(slug))) return "filters-hide";
    return scopeNarrowed ? "artists-hide" : "list-behind";
  }
  if (rulesMatched > 0) return objekts.length > 0 ? "rules-match" : null;
  return objekts.length > 0 || hasRules ? "nothing-matches" : null;
}

type NearMatches = {
  slugs: ReadonlySet<string>;
  skip?: ReadonlySet<number>;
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
  objekt: { slug: string; entryId?: number } | null,
  near: NearMatches | null,
  list: NearList,
): NearOpen | null {
  if (!objekt || !near?.slugs.has(objekt.slug) || !isTradeRole(list.listType)) return null;
  if (objekt.entryId !== undefined && near.skip?.has(objekt.entryId)) return null;
  return {
    verb: near.side.verb,
    role: list.listType,
    theirList: list.name,
    myListIds: near.listIdsOf[objekt.slug] ?? [],
    person:
      list.user?.name ?? (list.profileAddress ? truncateAddress(list.profileAddress) : undefined),
  };
}
