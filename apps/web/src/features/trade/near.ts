import type { NearVerb, SideNear } from "@repo/api/schemas/trade";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import type { SalePrice } from "@/features/offers/buy-label";

export type { NearVerb, SideNear };

export type NearOpen = {
  verb: NearVerb;
  role: "have" | "want" | "sale";
  theirList: string;
  myListIds: readonly number[];
  person?: string;
  makeOffer?: () => void;
};

export type ObjektAsk = {
  person: string;
  list: string;
  sale: boolean;
  price?: SalePrice;
  offer: () => void;
};

export type OpenObjekt = (objekt: ValidObjekt, near?: NearOpen, ask?: ObjektAsk) => void;

export type OpenSideObjekt = (objekt: ValidObjekt, near?: NearOpen, price?: SalePrice) => void;
