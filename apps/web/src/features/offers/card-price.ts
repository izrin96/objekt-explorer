import type { OfferView } from "@repo/api/schemas/offer";

export function noPriceNamed(
  offer: Pick<OfferView, "mine" | "topup" | "give" | "get" | "post">,
  saleSlugs: readonly string[],
) {
  return (
    !offer.mine &&
    offer.topup === null &&
    offer.get.length === 0 &&
    offer.give.length > 0 &&
    offer.post !== null &&
    saleSlugs.includes(offer.post.slug)
  );
}
