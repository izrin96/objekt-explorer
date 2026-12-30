import type { FollowedRatio, PostRatio, PostSays } from "@repo/api/schemas/trade-ratio";

import { ratioPair, type RatioSide } from "@/features/list/ratio-text";

/** The two fields as typed; an emptied one counts as 1. */
export type RatioNumbers = { give: number | null; get: number | null };

/** What the owner did to the line on this page: typed, removed, or nothing. */
export type TypedRatio = RatioNumbers | "none" | null;

export type RatioLineState =
  | { kind: "off" }
  | { kind: "both"; have: number; want: number }
  | { kind: "none" }
  | { kind: "line"; ratio: RatioNumbers };

type Facts = {
  /** a Swap post; a Sell or Buy post has no line */
  swap: boolean;
  /** what the post being edited or posted again says, null for a new post */
  says: PostSays;
  /** each side's list's Ratio for all, null for no list or none */
  have: number | null;
  want: number | null;
  /** the post was there before and still has the lists it had */
  keepsLists: boolean;
};

const saidLine = (says: Exclude<PostSays, null>): RatioLineState =>
  says === "none" ? { kind: "none" } : { kind: "line", ratio: says };

/** The line of a post: typed first, then what the post said, then what its lists fill in. */
export function ratioLineOf(facts: Facts, typed: TypedRatio): RatioLineState {
  const { swap, says, have, want, keepsLists } = facts;
  if (!swap) return { kind: "off" };
  if (typed !== null) return typed === "none" ? { kind: "none" } : { kind: "line", ratio: typed };
  if (says !== null) return saidLine(says);
  if (keepsLists && have !== null && want !== null) return { kind: "both", have, want };
  if (have !== null) return { kind: "line", ratio: ratioPair(have, "have") };
  return want === null ? { kind: "none" } : { kind: "line", ratio: ratioPair(want, "want") };
}

const wholeRatio = ({ give, get }: RatioNumbers): PostRatio => ({ give: give ?? 1, get: get ?? 1 });

/** What a save sends: 1 and 1 for none, and nothing for a post that keeps a ratio on each list. */
export function ratioToSend(line: RatioLineState): PostRatio | undefined {
  if (line.kind === "line") return wholeRatio(line.ratio);
  return line.kind === "none" ? { give: 1, get: 1 } : undefined;
}

export function ratioChanged(facts: Facts, typed: TypedRatio): boolean {
  if (typed === null) return false;
  const now = ratioToSend(ratioLineOf(facts, typed));
  const before = ratioToSend(ratioLineOf(facts, null));
  return now?.give !== before?.give || now?.get !== before?.get;
}

/** What a side's objekts and rules without a ratio of their own go by. */
export function sideFollows(line: RatioLineState, side: RatioSide): FollowedRatio {
  if (line.kind === "both") return line[side];
  if (line.kind !== "line") return null;
  const ratio = wholeRatio(line.ratio);
  return ratio.give === 1 && ratio.get === 1 ? null : ratio;
}

/**
 * The line after `ratio`, a list's Ratio for all, was copied into a side: it fills a line that has
 * nothing, as a followed list's does. `replaces` is a copy that took the place of the followed list
 * itself, so the line that list had filled has to be kept here.
 */
export function typedAfterCopy(
  line: RatioLineState,
  typed: TypedRatio,
  copied: { side: RatioSide; ratio: number | null; replaces?: boolean },
): TypedRatio {
  if (typed !== null || line.kind === "off") return typed;
  if (line.kind === "none") {
    return copied.ratio === null ? null : ratioPair(copied.ratio, copied.side);
  }
  if (!copied.replaces) return null;
  return line.kind === "line" ? line.ratio : ratioPair(line.have, "have");
}
