import type { PublicList } from "@repo/api/schemas/list";
import { type PlanList, startForList } from "@repo/api/schemas/trade-post";

import { tradePostLink } from "@/features/list/list-link";

import { composerSearch } from "./composer/link";

export function postOnlyTarget(
  list: Pick<
    PublicList,
    "slug" | "discoverable" | "profileAddress" | "linkedList" | "tradeHandle"
  > & {
    postOnly: boolean;
  },
  own: PlanList[] | null,
) {
  if (!list.postOnly) return null;
  if (own?.some((owned) => owned.slug === list.slug)) {
    const start = startForList(own, list.slug);
    return start.replaces
      ? ({ to: "/trade/new", search: composerSearch(start) } as const)
      : ({ to: "/trade" } as const);
  }
  return (list.discoverable ? tradePostLink(list) : null) ?? ("not-found" as const);
}
