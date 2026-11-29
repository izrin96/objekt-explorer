import type { PublicList } from "@repo/api/schemas/list";
import { type PlanList, startForList } from "@repo/api/schemas/trade-post";

import { tradePostLink } from "@/features/list/list-link";

import { composerSearch } from "./composer/link";

/**
 * Where `/list/<slug>` of a post-only list goes. Null for a shelf list, which has its page. The
 * owner goes to Edit post while the list is in a post, else to Browse, where Your posts lists
 * drafts and posts off Trade; anyone else to the post page while it is on Trade (design.md 6g).
 */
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
