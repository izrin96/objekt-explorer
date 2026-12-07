import {
  type PlanList,
  type PostChoice,
  type PostKind,
  type PostPlan,
} from "@repo/api/schemas/trade-post";

import type { Slot } from "./post-kind-text";

export type Choice = {
  kind: PostKind | null;
  have: string | null;
  want: string | null;
  sale: string | null;
  alsoPay: boolean;
  alsoSwap: boolean;
  unpair: boolean;
};

const SLOTS_OF: Record<PostKind, Slot[]> = {
  swap: ["have", "want"],
  // the want list only once the sale list takes swaps: it is what the seller would swap for
  sell: ["sale", "want"],
  buy: ["want"],
};

/**
 * Choosing a kind keeps the sides it takes and drops the rest. A Sell post's want side goes unless
 * it takes swaps, since a side the post sends no list for would stay behind as a draft.
 */
export function choiceForKind(prev: Choice, kind: PostKind): Choice {
  const keeps = SLOTS_OF[kind];
  const want = keeps.includes("want") && (kind !== "sell" || prev.alsoSwap) ? prev.want : null;
  return {
    ...prev,
    kind,
    have: keeps.includes("have") ? prev.have : null,
    want,
    sale: keeps.includes("sale") ? prev.sale : null,
    alsoPay: want !== null && prev.alsoPay,
    unpair: false,
  };
}

/**
 * The roles whose list `next` drops from `prev`: the sides a change throws away, emptied or
 * replaced by another list (Follow a list… over a side).
 */
export function startedDrops(prev: Choice, next: Choice): Slot[] {
  return (["have", "want", "sale"] as const).filter(
    (slot) => prev[slot] !== null && next[slot] !== prev[slot],
  );
}

/**
 * The picks less any list the viewer no longer has (deleted in another tab), with the slots that
 * lost one. A dropped want list takes its pay option with it.
 */
export function withoutGone(choice: Choice, lists: readonly PlanList[]) {
  const has = (slug: string | null) => slug === null || lists.some((list) => list.slug === slug);
  const gone = (["have", "want", "sale"] as const).filter((slot) => !has(choice[slot]));
  if (gone.length === 0) return { choice, gone };
  const next = { ...choice, unpair: false };
  for (const slot of gone) next[slot] = null;
  if (next.want === null) next.alsoPay = false;
  return { choice: next, gone };
}

/** Sell's "also open to swaps": off drops the want list and its pay option. */
export function withAlsoSwap(prev: Choice, on: boolean): Choice {
  return {
    ...prev,
    alsoSwap: on,
    want: on ? prev.want : null,
    alsoPay: on && prev.alsoPay,
    unpair: false,
  };
}

/** What the composer sends and plans: a Sell post without swaps has no want list, and only a post
 * with a want list that swaps can also pay. */
export type PostInput = PostChoice & {
  have: string | null;
  want: string | null;
  sale: string | null;
  alsoPay: boolean;
  unpair: boolean;
  replaces: string | null;
};

export function postInput(
  choice: Omit<Choice, "kind" | "unpair"> & { kind: PostKind; unpair?: boolean },
  replaces: string | null,
): PostInput {
  const { kind } = choice;
  const sellSwaps = kind === "sell" && choice.alsoSwap;
  return {
    kind,
    have: choice.have,
    want: kind === "sell" && !choice.alsoSwap ? null : choice.want,
    sale: choice.sale,
    alsoPay: (kind === "swap" || sellSwaps) && choice.want !== null && choice.alsoPay,
    alsoSwap: kind === "sell" ? choice.alsoSwap : undefined,
    unpair: choice.unpair ?? false,
    replaces,
  };
}

/** The name of the partner the plan refused `slug` over, for the unpair prompt. */
export function pairedPartner(plan: PostPlan, slug: string | null, lists: PlanList[]) {
  if (plan.ok || plan.reason !== "trade_post_list_paired" || plan.slug !== slug || !plan.partner) {
    return null;
  }
  return lists.find((list) => list.slug === plan.partner)?.name ?? "";
}

/** Names the lists posting will unpair, leaving out the ones picked. */
export function unpairedNames(
  lists: PlanList[],
  plan: Extract<PostPlan, { ok: true }>,
  picked: { have: string | null; want: string | null; sale: string | null },
) {
  const pickedSlugs = [picked.have, picked.want, picked.sale];
  return plan.unlink
    .map((id) => lists.find((list) => list.id === id))
    .filter((list): list is PlanList => list !== undefined && !pickedSlugs.includes(list.slug))
    .map((list) => list.name);
}
