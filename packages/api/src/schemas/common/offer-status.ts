export const OFFER_STATUSES = [
  "open",
  "accepted",
  "declined",
  "withdrawn",
  "countered",
  "cancelled",
  "expired",
] as const;
export type OfferStatus = (typeof OFFER_STATUSES)[number];
