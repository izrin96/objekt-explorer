import { m } from "@/paraglide/messages";

import type { OfferSide } from "./pick";

/**
 * Where You get draws from: the partner's lists on Trade, or nothing when they have no have or sale
 * list there, since every ask comes from a post.
 */
export type GetSource = "lists" | "none";

export const sourceOf = (theirs: { partnerLists?: boolean }): GetSource =>
  theirs.partnerLists === false ? "none" : "lists";

/**
 * `source` is undefined while the partner's lists load, so the label never flips; `post` is the
 * name of the post the offer is on, which You get asks from
 */
export const addLabel = (
  side: OfferSide,
  source: GetSource | undefined,
  name: string,
  post?: string | null,
) =>
  side === "give"
    ? m.offer_add_mine()
    : source === undefined
      ? m.offer_add_theirs_pending({ name })
      : post
        ? m.offer_add_from_post({ post })
        : m.offer_add_theirs({ name });

export const pickerDescription = (side: OfferSide, name: string) =>
  side === "give" ? m.offer_picker_mine_desc() : m.offer_picker_theirs_desc({ name });
