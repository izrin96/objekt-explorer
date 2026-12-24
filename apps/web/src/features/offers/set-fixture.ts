import type { CandidateItem, PartnerSet } from "@repo/api/schemas/offer";

export const member = (
  collectionSlug: string,
  objektId: string | null = null,
  over: Partial<CandidateItem> = {},
): CandidateItem => ({
  collectionSlug,
  objektId,
  serial: objektId === null ? null : 1,
  serialEstimated: false,
  transferable: true,
  reserved: false,
  inOpenOffer: [],
  listSlug: "spares",
  copies: null,
  bySerial: false,
  ...over,
});

/** A set on "spares" for tests: `["a:1", "b:2"]` names tokens, `["a", "b"]` hides serials. */
export const partnerSet = (
  id: number,
  members: readonly string[],
  over: Partial<PartnerSet> = {},
): PartnerSet => {
  const listSlug = over.listSlug ?? "spares";
  return {
    id,
    listSlug,
    size: members.length,
    price: null,
    asks: null,
    ownRatioSum: members.length,
    open: true,
    items: members.map((text) => {
      const [slug = "", token = null] = text.split(":");
      return member(slug, token, { listSlug });
    }),
    ...over,
  };
};
