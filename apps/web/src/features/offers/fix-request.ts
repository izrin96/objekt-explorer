import type { Outputs } from "@repo/api";

import type { OfferRequest } from "./builder/types";
import { prefillPick, prefillTopup } from "./counter-request";
import { mergeCounts } from "./quantity";
import { picksOfSet } from "./set-picks";

export type Fix = NonNullable<Outputs["offer"]["fix"]>;

export function fixRequest(fix: Fix, name: string): OfferRequest {
  const { offer, asked } = fix;
  const { mine, post, topup } = offer;
  return {
    to: { conversationId: offer.conversationId },
    name,
    ...(mine && post?.id != null && { startPost: post.id }),
    onSale: mine && post?.tags?.includes("wts") === true,
    fix: {
      id: offer.id,
      answers: !mine,
      asked: {
        // no read of what they want finds one already sent, since it has left the wallet
        ids: new Set([...asked.objektIds, ...fix.sent]),
        anyCopy: new Map(Object.entries(asked.anyCopy)),
      },
      had: {
        give: offer.give.length > 0 || topup?.payer === "you",
        get: offer.get.length > 0 || topup?.payer === "them",
      },
      gaveObjekts: offer.give.length > 0,
      leftOut: fix.leftOut,
    },
    prefill: {
      give: mergeCounts(fix.give.map((item) => prefillPick(item))),
      get: [
        ...mergeCounts(
          fix.get.map((item) => ({
            ...prefillPick(item, item.kept),
            ...(item.setGone && { setGone: true as const }),
          })),
        ),
        ...fix.sets.flatMap(picksOfSet),
      ],
      topup: prefillTopup(offer),
      note: mine ? (offer.note ?? undefined) : undefined,
      asksPrice: mine && offer.give.length === 0 && topup === null,
      collections: fix.collections,
      sets: fix.sets,
    },
  };
}
