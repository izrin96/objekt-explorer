import type { OfferItemView, PartnerSet, TopupPayer } from "@repo/api/schemas/offer";
import type { Asked } from "@repo/api/schemas/offer-ask";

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
  sets?: PartnerSet[];
  asksPrice?: boolean;
  receiveAt?: string | null;
};

export type OfferFix = {
  id: number;
  answers: boolean;
  /** missing from an older server, which holds no fix to a ratio */
  meetsRatio?: boolean;
  asked: Asked;
  had: { give: boolean; get: boolean };
  buys: boolean;
  leftOut: OfferItemView[];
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
  getObjekts?: number;
  getLeftOut?: number;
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
  fix?: OfferFix;
  prefill?: OfferPrefill;
  startList?: string;
  startPost?: number;
  matches?: OfferMatches;
  addNear?: string;
  onSale?: boolean;
};
