export type Wants = "unread" | "empty" | "held";
export type OfferRuleRemove = "shown" | "disabled" | "none";
export type OfferRuleLine = "needs_wants" | "turn_off_swaps" | "off_want" | "not_only_money";

export function wantsOf(
  slug: string | null,
  entries: number | undefined,
  rules: number | undefined,
): Wants {
  if (slug === null) return "empty";
  if (entries || rules) return "held";
  return entries === undefined || rules === undefined ? "unread" : "empty";
}

export function holdsNothing(sides: readonly Wants[]) {
  return sides.length > 0 && sides.every((side) => side === "empty");
}

export function offerRuleStateOf({
  kind,
  takesSwaps,
  wants,
  stored,
  changed,
}: {
  kind: "swap" | "sell" | "buy" | null;
  takesSwaps: boolean;
  wants: Wants;
  stored: boolean;
  changed: boolean | null;
}): {
  open: boolean;
  remove: OfferRuleRemove;
  standing: boolean | null;
  holdsPost: boolean;
  speaksOfWants: boolean;
  line: OfferRuleLine | null;
} {
  const pendingRemoval = takesSwaps && changed === false;
  const standing = pendingRemoval && wants === "empty" ? null : changed;
  const open = standing ?? stored;
  const remove =
    !open || (takesSwaps && wants === "empty")
      ? "none"
      : takesSwaps && wants === "unread"
        ? "disabled"
        : "shown";
  // a Buy post's owner is the one who pays, so the money-only lines never fit it
  const speaksOfWants = kind === "buy" || wants !== "empty";
  const line: OfferRuleLine | null =
    remove === "disabled"
      ? null
      : remove === "shown"
        ? speaksOfWants
          ? "off_want"
          : "not_only_money"
        : !open
          ? null
          : kind === "sell"
            ? "turn_off_swaps"
            : "needs_wants";
  return {
    open,
    remove,
    standing,
    holdsPost: pendingRemoval && wants === "unread",
    speaksOfWants,
    line,
  };
}
