import type { Slot } from "../post-kind-text";

export type SideDraft = {
  profileAddress: string | null;
  currency: string;
  hideSerial: boolean;
  removeOnReceive: boolean;
};

export const EMPTY_SIDE: SideDraft = {
  profileAddress: null,
  currency: "",
  hideSerial: false,
  removeOnReceive: true,
};

export type SideDrafts = Record<Slot, SideDraft>;

export const EMPTY_SIDES: SideDrafts = { have: EMPTY_SIDE, want: EMPTY_SIDE, sale: EMPTY_SIDE };

export const CURRENCY_RE = /^[A-Za-z]{3}$/;

export function sideProfile(draft: SideDraft, profiles: readonly { address: string }[]) {
  return draft.profileAddress ?? profiles[0]?.address ?? null;
}

export type StartBlock = "needs_profile" | "needs_currency";

export function startBlock(
  role: Slot,
  draft: SideDraft,
  profiles: readonly { address: string }[],
): StartBlock | null {
  if (role === "want") return null;
  if (sideProfile(draft, profiles) === null) return "needs_profile";
  if (role === "sale" && !CURRENCY_RE.test(draft.currency)) return "needs_currency";
  return null;
}

export function startSideInput(
  role: Slot,
  draft: SideDraft,
  profiles: readonly { address: string }[],
  post: { kind: "swap" | "sell" | "buy"; alsoPay: boolean; alsoSwap: boolean },
  name: string,
  withSlug: string | undefined,
) {
  return {
    role,
    name,
    profileAddress: role === "want" ? null : sideProfile(draft, profiles),
    currency: role === "sale" ? draft.currency.toUpperCase() : null,
    hideSerial: role !== "want" && draft.hideSerial,
    removeOnReceive: role === "want" && draft.removeOnReceive,
    openTo:
      post.kind === "buy"
        ? ("buying" as const)
        : post.alsoPay
          ? ("both" as const)
          : ("swaps" as const),
    takesSwaps: role === "sale" && post.alsoSwap,
    with: withSlug,
  };
}

export function withSlugOf(
  choice: { have: string | null; sale: string | null; want: string | null },
  lists: readonly { slug: string; postOnly?: boolean }[],
  replaces: string | null,
): string | undefined {
  const isOwn = (slug: string | null) =>
    slug !== null && lists.some((list) => list.slug === slug && list.postOnly === true);
  const own = [choice.have, choice.sale, choice.want].find(isOwn);
  return own ?? (isOwn(replaces) ? (replaces ?? undefined) : undefined);
}
