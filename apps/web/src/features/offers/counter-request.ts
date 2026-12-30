import type { OfferItemView, OfferView } from "@repo/api/schemas/offer";
import { reprintField } from "@repo/lib/reprint";

import type { OfferPrefill, OfferRequest } from "./builder/types";
import { type Collections, pickKey } from "./pick";
import { mergeCounts } from "./quantity";

export const prefillPick = (item: OfferItemView, kept = false) => ({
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

export const prefillTopup = ({ topup }: Pick<OfferView, "topup">): OfferPrefill["topup"] =>
  topup
    ? {
        amount: Number(topup.amount),
        currency: topup.currency,
        payer: topup.payer === "you" ? "from" : "to",
      }
    : undefined;

export function counterRequest(
  offer: OfferView,
  name: string,
  collections: Collections,
): OfferRequest {
  return {
    to: { conversationId: offer.conversationId },
    name,
    counter: offer.id,
    prefill: {
      give: mergeCounts(offer.give.map((item) => prefillPick(item))),
      get: mergeCounts(offer.get.map((item) => prefillPick(item, true))),
      topup: prefillTopup(offer),
      collections,
    },
  };
}
