import {
  type PlanList,
  type PostKind,
  partnerOf,
  postHolding,
  postsOf,
  rowBlock,
} from "@repo/api/schemas/trade-post";

import type { Slot } from "../post-kind-text";

export type FollowBlock =
  | { reason: "needs_profile" }
  /** the list is on Trade in another post, named by its anchor slug */
  | { reason: "in_post"; slug: string }
  /** its pair partner is, which a Swap with the other side empty would bring along */
  | { reason: "partner_in_post"; slug: string; partner: string };

export type FollowChoice = {
  list: PlanList;
  block: FollowBlock | null;
  /** the title of the post off Trade that holds the list, which posting brings back */
  bringsBack: string | null;
};

/**
 * What Follow a list… offers on a side: each of the viewer's shelf lists of the side's type, with
 * why `planPost` would refuse it (`rowBlock`), and the post off Trade that following it brings back
 * (`offTrade`, from `trade.myDrafts`). A post's own lists never appear.
 */
export function followChoices(
  lists: PlanList[],
  role: Slot,
  kind: PostKind,
  replaces: string | null,
  otherPicked: boolean,
  offTrade: readonly { slug: string; title: string }[],
): FollowChoice[] {
  const posts = postsOf(lists);
  return lists
    .filter((list) => list.listType === role && !list.postOnly)
    .map((list) => {
      const block = rowBlock(lists, list, kind, replaces, otherPicked);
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
