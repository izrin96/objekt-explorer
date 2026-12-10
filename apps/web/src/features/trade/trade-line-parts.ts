import type { ListType } from "@repo/api/schemas/list";
import type { TradeLine } from "@repo/api/schemas/trade-post";

export type DetailPart =
  | "sell_only"
  | "sell_or_swap"
  | "partner"
  | "also_pay"
  | "buying_only"
  | "market";
export type LineHint = "needs_profile" | "follow";

export function lineDetail(
  line: Extract<TradeLine, { state: "in_post" }>,
  listType: ListType,
): DetailPart[] {
  const isSale = listType === "sale";
  const parts: (DetailPart | null)[] = [
    isSale ? (line.alsoSwap ? "sell_or_swap" : "sell_only") : null,
    line.partner ? "partner" : null,
    line.alsoPay ? "also_pay" : null,
    line.kind === "buy" ? "buying_only" : null,
    isSale ? "market" : null,
  ];
  return parts.filter((part) => part !== null);
}

export function lineHint(line: Exclude<TradeLine, { state: "in_post" }>): LineHint {
  return line.state === "needs_profile" ? "needs_profile" : "follow";
}
