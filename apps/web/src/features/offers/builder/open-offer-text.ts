import { offerNo } from "@/features/offers/format";
import { m } from "@/paraglide/messages";

export function openOfferToName<Offer>(open: Offer | null | undefined, counter: boolean) {
  return counter ? null : (open ?? null);
}

export function openOfferText(offer: { id: number; mine: boolean }, name: string): string {
  const params = { name, offer: offerNo(offer.id) };
  return offer.mine ? m.offer_open_mine(params) : m.offer_open_theirs(params);
}
