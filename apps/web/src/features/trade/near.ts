import type { NearVerb, SideNear } from "@repo/api/schemas/trade";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import type { SetTileView } from "@/features/list/set-tile-view";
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

export type ObjektAsk =
  | {
      set?: undefined;
      person: string;
      list: string;
      sale: boolean;
      price?: SalePrice;
      offer: () => void;
    }
  | { set: { name: string; label: string }; button?: { label: string; offer: () => void } };

export type OpenObjekt = (objekt: ValidObjekt, near?: NearOpen, ask?: ObjektAsk) => void;

export type OpenSideObjekt = (
  objekt: ValidObjekt,
  from?: { near?: NearOpen; price?: SalePrice; set?: SetTileView },
) => void;
