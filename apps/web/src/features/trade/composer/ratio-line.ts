import type { FollowedRatio, PostRatio, PostSays } from "@repo/api/schemas/trade-ratio";

import { ratioPair, type RatioSide } from "@/features/list/ratio-text";

export type RatioNumbers = { give: number | null; get: number | null };

/** "none" when the owner removed the line on this page, null while they left it alone. */
export type TypedRatio = RatioNumbers | "none" | null;

export type RatioLineState =
  | { kind: "off" }
  | { kind: "both"; have: number; want: number }
  | { kind: "none" }
  | { kind: "line"; ratio: RatioNumbers };

type Facts = {
  swap: boolean;
  says: PostSays;
  have: number | null;
  want: number | null;
  keepsLists: boolean;
};

const saidLine = (says: Exclude<PostSays, null>): RatioLineState =>
  says === "none" ? { kind: "none" } : { kind: "line", ratio: says };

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

/** `typed` tells 1 for 1 from no ratio. */
export function ratioToSend(line: RatioLineState): (PostRatio & { typed?: true }) | undefined {
  if (line.kind === "line") return { ...wholeRatio(line.ratio), typed: true };
  return line.kind === "none" ? { give: 1, get: 1 } : undefined;
}

export function ratioChanged(facts: Facts, typed: TypedRatio): boolean {
  if (typed === null) return false;
  const now = ratioToSend(ratioLineOf(facts, typed));
  const before = ratioToSend(ratioLineOf(facts, null));
  return now?.give !== before?.give || now?.get !== before?.get || now?.typed !== before?.typed;
}

/** The ratio new offers must meet; a post with only Wants has no list they ask from, so none. */
export function offersMeet(
  line: RatioLineState,
  sides: { have: boolean; want: boolean },
): PostRatio | null {
  if (line.kind !== "line" || (sides.want && !sides.have)) return null;
  return wholeRatio(line.ratio);
}

export function sideFollows(line: RatioLineState, side: RatioSide): FollowedRatio {
  if (line.kind === "both") return line[side];
  return line.kind === "line" ? wholeRatio(line.ratio) : null;
}

/**
 * A copy that `replaces` a followed list takes its place, so the line that list had filled is kept
 * here as typed.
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
