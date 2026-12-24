import { useLocation } from "@tanstack/react-router";

import { OfferPagePending } from "@/features/offers/offer-pending";

import { PersonPagePending } from "./person-page-view";

export function HandlePending() {
  const offer = useLocation({ select: (location) => location.pathname.endsWith("/offer") });
  return offer ? <OfferPagePending /> : <PersonPagePending />;
}
