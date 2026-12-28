import type { OfferItemView, OfferView } from "@repo/api/schemas/offer";
import { reprintField } from "@repo/lib/reprint";

import type { OfferRequest } from "./builder/types";
import { type Collections, pickKey } from "./pick";
import { mergeCounts } from "./quantity";

export function counterRequest(
  offer: OfferView,
  name: string,
  collections: Collections,
): OfferRequest {
  const pick = (item: OfferItemView, kept = false) => ({
    key: pickKey(item),
    collectionSlug: item.collectionSlug,
    objektId: item.objektId,
    serial: item.serial,
    serialEstimated: item.serialEstimated,
    ...reprintField(item.reprint),
    listSlug: item.listSlug,
    flags: null,
    kept,
  });
  return {
    to: { conversationId: offer.conversationId },
    name,
    counter: offer.id,
    prefill: {
      give: mergeCounts(offer.give.map((item) => pick(item))),
      get: mergeCounts(offer.get.map((item) => pick(item, true))),
      topup: offer.topup
        ? {
            amount: Number(offer.topup.amount),
            currency: offer.topup.currency,
            payer: offer.topup.payer === "you" ? "from" : "to",
          }
        : undefined,
      collections,
    },
  };
}
