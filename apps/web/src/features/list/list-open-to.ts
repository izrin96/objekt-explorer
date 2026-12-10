import type { ListType } from "@repo/api/schemas/list";
import { type OpenTo, openToOf, type SaleOpenTo, saleOpenToOf } from "@repo/api/schemas/open-to";

type OpenToList = {
  listType: ListType;
  discoverable?: boolean | null;
  matchSale?: boolean | null;
  matchHave?: boolean | null;
  isProfileBind?: boolean | null;
  takesSwaps?: boolean | null;
};

export function offTradeOpenTo(list: OpenToList): OpenTo | null {
  if (list.listType !== "want" || list.discoverable) return null;
  return openToOf({ matchSale: list.matchSale ?? true, matchHave: list.matchHave ?? true });
}

export function offTradeSaleOpenTo(list: OpenToList): SaleOpenTo | null {
  if (list.listType !== "sale" || !list.isProfileBind || list.discoverable) return null;
  return saleOpenToOf(list);
}
