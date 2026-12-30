import { type FollowedRatio, ownRatioOf, type PostRatio } from "@repo/api/schemas/trade-ratio";

import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

import { wantCellKey } from "./want-tiles";

export type RatioSide = "have" | "want";

export function ratioSideOf(role: string): RatioSide | null {
  return role === "have" || role === "want" ? role : null;
}

type Rated = { ratio?: number | null };

/** The ratio an entry's chip shows: its own, else its list's. One that follows its post shows none. */
export function appliedRatio(own: number | null | undefined, follows: FollowedRatio) {
  const ratio = ownRatioOf(own ?? null, follows);
  if (ratio !== null) return { ratio, inherited: false };
  return typeof follows === "number" ? { ratio: follows, inherited: true } : null;
}

export function groupRatio(copies: readonly Rated[], follows: FollowedRatio) {
  let found: ReturnType<typeof appliedRatio> = null;
  for (const copy of copies) {
    const applied = appliedRatio(copy.ratio, follows);
    if (
      applied &&
      (!found ||
        applied.ratio > found.ratio ||
        (applied.ratio === found.ratio && found.inherited && !applied.inherited))
    ) {
      found = applied;
    }
  }
  return found;
}

export function highestOwn(copies: readonly Rated[], follows: FollowedRatio) {
  const own = copies.flatMap(({ ratio }) => ownRatioOf(ratio ?? null, follows) ?? []);
  return own.length > 0 ? Math.max(...own) : null;
}

export function ratioTargets<T extends Parameters<typeof wantCellKey>[0]>(
  selected: T[],
  shown: readonly T[],
  wholeTiles: boolean,
): T[] {
  if (!wholeTiles) return selected;
  const picked = new Set(selected.map(wantCellKey));
  return shown.filter((copy) => picked.has(wantCellKey(copy)));
}

/** A list's or an objekt's one number as the pair it stands for. */
export const ratioPair = <N extends number | string>(ratio: N, side: RatioSide) =>
  side === "have" ? { give: 1, get: ratio } : { give: ratio, get: 1 };

export function ratioText(ratio: number, side: RatioSide) {
  const { give, get } = ratioPair(ratio, side);
  return `${give}:${get}`;
}

/** A post's ratio as its badge reads: what the owner gives first, as on the chips. */
export const postRatioText = ({ give, get }: PostRatio) => `${give}:${get}`;

type Numbers = Record<keyof PostRatio, number | string>;

type Sentence = {
  (numbers: Numbers): string;
  parts: (numbers: Numbers) => ReturnType<typeof m.ratio_post_own.parts>;
};

export type RatioSubject = "all" | "one" | "each" | "rule";

/** The owner's sentence about one number, which `ratio-field.tsx` puts a field in. */
export function ratioSentence(side: RatioSide, subject: RatioSubject): Sentence {
  if (subject === "all") return m.ratio_post_own;
  if (side === "have") return subject === "one" ? m.ratio_one_have : m.ratio_each_have;
  if (subject === "rule") return m.ratio_rule_own;
  return subject === "one" ? m.ratio_one_want : m.ratio_each_want;
}

/** A post's ratio in its owner's words, as the composer and their list's forms say it. */
export const ownRatioWords = (ratio: PostRatio) => m.ratio_post_own(ratio);

/** What an entry with no ratio of its own goes by, in its owner's words. */
export function followedWords(follows: NonNullable<FollowedRatio>, side: RatioSide) {
  return ownRatioWords(typeof follows === "number" ? ratioPair(follows, side) : follows);
}

export type RatioReader = {
  owner: boolean;
  inherited?: boolean;
  /** the objekt's name, in a reader's words; a rule's tile says "one of these" instead */
  name?: string;
  rule?: boolean;
  /** in an offer the post's owner is the other person: "3 of theirs", not "3 of mine" */
  offer?: boolean;
};

export function ratioName(
  ratio: number,
  side: RatioSide,
  { owner, inherited = false, name, rule = false, offer = false }: RatioReader,
) {
  const pair = ratioPair(ratio, side);
  if (owner) {
    const words = ratioSentence(side, rule ? "rule" : "one")(pair);
    return inherited ? m.ratio_from_list({ name: words }) : words;
  }
  if (rule) return m.ratio_rule(pair);
  if (name === undefined) return m.ratio_offer_have({ get: ratio });
  if (offer) return m.ratio_offer_want({ name, give: ratio });
  return side === "have"
    ? m.ratio_named_have({ name, get: ratio })
    : m.ratio_named_want({ name, give: ratio });
}

/**
 * The chip's text, then its words: the accessible name of the chip, and of a control that holds
 * one, so a voice command naming the visible `1:2` still finds it.
 */
export function ratioLabel(ratio: number, side: RatioSide, reader: RatioReader) {
  const words = ratioName(ratio, side, reader);
  const rest =
    !reader.owner && reader.name !== undefined
      ? words
      : words.charAt(0).toLocaleLowerCase(getLocale()) + words.slice(1);
  return m.ratio_option_name({ ratio: ratioText(ratio, side), name: rest });
}
