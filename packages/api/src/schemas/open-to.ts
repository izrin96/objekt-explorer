import type { ListType } from "./list";

/** A want list's Open to as stored: whether sale lists match it, and whether have lists do. */
export type OpenToFlags = { matchSale: boolean; matchHave: boolean };

/** Swaps only, Swaps or buying, Buying only. */
export type OpenTo = "swaps" | "both" | "buying";

const FLAGS: Record<OpenTo, OpenToFlags> = {
  swaps: { matchSale: false, matchHave: true },
  both: { matchSale: true, matchHave: true },
  buying: { matchSale: true, matchHave: false },
};

/** `lists_open_to_something` keeps both flags from being false; if a row ever has, it reads as buying. */
export function openToOf({ matchSale, matchHave }: OpenToFlags): OpenTo {
  if (!matchHave) return "buying";
  return matchSale ? "both" : "swaps";
}

export function pickByOpenTo<T>(flags: OpenToFlags, byOpenTo: Record<OpenTo, T>): T {
  return byOpenTo[openToOf(flags)];
}

export function pairRefusesOpenTo(want: OpenToFlags): boolean {
  return !want.matchHave;
}

export function flagsOf(openTo: OpenTo): OpenToFlags {
  return { ...FLAGS[openTo] };
}

/** A want list's Open to as saved. A list open to nothing would break `lists_open_to_something`, so a want list that stops matching sale lists always matches have lists. */
export function resolveOpenTo(listType: ListType, input: OpenToFlags): OpenToFlags {
  if (listType !== "want") return flagsOf("both");
  return { matchSale: input.matchSale, matchHave: input.matchSale ? input.matchHave : true };
}

export type OpenToEdit =
  | { action: "keep" }
  | { action: "refuse" }
  | { action: "write"; flags: OpenToFlags };

export function openToEdit(
  list: { listType: ListType; discoverable: boolean; linkedListId: number | null },
  openTo: OpenTo | undefined,
): OpenToEdit {
  if (openTo === undefined || list.listType !== "want" || list.discoverable) {
    return { action: "keep" };
  }
  const flags = flagsOf(openTo);
  if (list.linkedListId !== null && pairRefusesOpenTo(flags)) return { action: "refuse" };
  return { action: "write", flags };
}

/** A sale list's Open to: Sell only, or Sell or swap (`takes_swaps`). */
export type SaleOpenTo = "sell" | "both";

export type SaleOpenToEdit =
  | { action: "keep" }
  | { action: "refuse" }
  | { action: "write"; takesSwaps: boolean };

export function saleOpenToEdit(
  list: {
    listType: ListType;
    discoverable: boolean;
    isProfileBind: boolean;
    linkedListId: number | null;
  },
  saleOpenTo: SaleOpenTo | undefined,
): SaleOpenToEdit {
  if (
    saleOpenTo === undefined ||
    list.listType !== "sale" ||
    !list.isProfileBind ||
    list.discoverable
  ) {
    return { action: "keep" };
  }
  if (saleOpenTo === "sell" && list.linkedListId !== null) return { action: "refuse" };
  return { action: "write", takesSwaps: saleOpenTo === "both" };
}

export const saleOpenToOf = (list: { takesSwaps?: boolean | null }): SaleOpenTo =>
  list.takesSwaps ? "both" : "sell";

/** Whether a list's objekts can be swapped for: a have list always, a sale list when it takes swaps. */
export function offersSwaps(list: { listType: ListType; takesSwaps?: boolean | null }) {
  return list.listType === "have" || (list.listType === "sale" && list.takesSwaps === true);
}

export function saleMatchesWant(offer: { listType: ListType }, want: { matchSale: boolean }) {
  return offer.listType === "sale" && want.matchSale;
}
