import type { MarketObjekt } from "@repo/lib/types/objekt";

import { m } from "@/paraglide/messages";

type Floor = Pick<MarketObjekt, "floorPrice" | "hasQyop">;

export function getPriceLabel(objekt: Floor, formatUsd: (usd: number) => string): string {
  if (objekt.floorPrice !== null) {
    return m.market_floor_price({ price: formatUsd(objekt.floorPrice) });
  }
  return objekt.hasQyop ? m.objekt_qyop() : m.market_price_ask();
}

export function hasFloorPrice(objekt: Floor): boolean {
  return objekt.floorPrice !== null;
}
