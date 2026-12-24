import {
  type PlanList,
  type PostGroup,
  type PostKind,
  partnerOf,
  postHolding,
  postsOf,
  rowBlock,
} from "@repo/api/schemas/trade-post";

import type { Slot } from "../post-kind-text";

export type FollowBlock =
  | { reason: "needs_profile" }
  | { reason: "in_post"; slug: string }
  | { reason: "partner_in_post"; slug: string; partner: string };

export type FollowChoice = {
  list: PlanList;
  block: FollowBlock | null;
  bringsBack: string | null;
};

export function followChoices(
  lists: PlanList[],
  role: Slot,
  kind: PostKind,
  replaces: string | null,
  otherPicked: boolean,
  offTrade: readonly { slug: string; title: string }[],
  edited: PostGroup<PlanList> | null = null,
): FollowChoice[] {
  const posts = postsOf(lists);
  return lists
    .filter((list) => list.listType === role && !list.postOnly)
    .map((list) => {
      const block = rowBlock(lists, list, kind, replaces, otherPicked, edited);
      let reason: FollowBlock | null = null;
      if (block?.reason === "needs_profile") reason = block;
      else if (block?.reason === "in_post") {
        const partner = partnerOf(lists, list);
        reason =
          partner === null || postHolding(posts, list.id) !== null
            ? { reason: "in_post", slug: block.slug }
            : { reason: "partner_in_post", slug: block.slug, partner: partner.name };
      }
      return {
        list,
        block: reason,
        bringsBack: offTrade.find((entry) => entry.slug === list.slug)?.title ?? null,
      };
    });
}
