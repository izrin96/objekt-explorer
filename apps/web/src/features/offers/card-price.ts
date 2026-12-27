import type { OfferView } from "@repo/api/schemas/offer";
import type { PostTag } from "@repo/api/schemas/trade-post";

export const postPays = (tags: readonly PostTag[] | undefined) => tags?.includes("wtb") === true;

export function noPriceNamed(
  offer: Pick<OfferView, "mine" | "topup" | "give" | "get" | "post">,
  saleSlugs: readonly string[],
) {
  const { give, get, post } = offer;
  if (offer.mine || offer.topup !== null || post === null) return false;
  if (get.length === 0) return give.length > 0 && saleSlugs.includes(post.slug);
  return give.length === 0 && postPays(post.tags);
}
