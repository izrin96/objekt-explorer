import type { PartnerSet, TopupPayer } from "@repo/api/schemas/offer";

import type { NearGroup } from "@/features/offers/near-picks";
import type { Collections, OfferPick } from "@/features/offers/pick";
import type { OfferAddress } from "@/features/offers/queries";

type TopupDraft = { amount: number; currency: string; payer: TopupPayer };

export type OfferPrefill = {
  give?: OfferPick[];
  get?: OfferPick[];
  topup?: TopupDraft;
  note?: string;
  collections?: Collections;
  /** the sets `get` holds picks of */
  sets?: PartnerSet[];
};

export type OfferMatches = {
  partnerId: string;
  list?: string;
  mutual?: boolean;
  postId?: number;
  post?: string;
  lead?: string;
};

export type AddedMatches = {
  keys: { give: string[]; get: string[] };
  matched: { give: number; get: number };
  /** objekts under You get, where a set asks for two copies under one key */
  getCount?: number;
  /** of `matched.get`, those with no room */
  leftOut?: number;
  postName: string | null;
  postSlug: string | null;
  postId: number | null;
  wantSlug: string | null;
  near: NearGroup[];
  nearKeys: { give: string[]; get: string[] };
  nearTopup?: Pick<NearGroup, "verb" | "picks">;
};

export type OfferRequest = {
  to: OfferAddress;
  name: string;
  counter?: number;
  prefill?: OfferPrefill;
  startList?: string;
  startPost?: number;
  matches?: OfferMatches;
  addNear?: string;
  onSale?: boolean;
};
