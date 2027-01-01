export type Wants = "unread" | "empty" | "held";
export type OfferRuleRemove = "shown" | "disabled" | "none";

export function wantsOf(
  slug: string | null,
  entries: number | undefined,
  rules: number | undefined,
): Wants {
  if (slug === null) return "empty";
  if (entries || rules) return "held";
  return entries === undefined || rules === undefined ? "unread" : "empty";
}

/** Every side the post has is read and holds nothing; a post with no side yet says nothing. */
export function holdsNothing(sides: readonly Wants[]) {
  return sides.length > 0 && sides.every((side) => side === "empty");
}

export function offerRuleStateOf({
  takesSwaps,
  wants,
  stored,
  changed,
}: {
  takesSwaps: boolean;
  wants: Wants;
  stored: boolean;
  changed: boolean | null;
}): {
  open: boolean;
  remove: OfferRuleRemove;
  standing: boolean | null;
  holdsPost: boolean;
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
  return { open, remove, standing, holdsPost: pendingRemoval && wants === "unread" };
}
