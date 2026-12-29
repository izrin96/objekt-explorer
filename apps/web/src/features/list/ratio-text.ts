import { m } from "@/paraglide/messages";
import { getLocale } from "@/paraglide/runtime";

import { wantCellKey } from "./want-tiles";

export type RatioSide = "have" | "want";

export function ratioSideOf(role: string): RatioSide | null {
  return role === "have" || role === "want" ? role : null;
}

export function appliedRatio(own: number | null | undefined, list: number | null | undefined) {
  if (own != null) return { ratio: own, inherited: false };
  if (list != null) return { ratio: list, inherited: true };
  return null;
}

export function groupRatio(
  copies: readonly { ratio?: number | null }[],
  list: number | null | undefined,
) {
  let found: ReturnType<typeof appliedRatio> = null;
  for (const copy of copies) {
    const applied = appliedRatio(copy.ratio, list);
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

export function highestOwn(copies: readonly { ratio?: number | null }[]) {
  let highest: number | null = null;
  for (const { ratio } of copies) {
    if (ratio != null && (highest === null || ratio > highest)) highest = ratio;
  }
  return highest;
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

export function ratioText(ratio: number, side: RatioSide) {
  return side === "have" ? `1:${ratio}` : `${ratio}:1`;
}

export function ratioName(
  ratio: number,
  side: RatioSide,
  { owner, inherited = false }: { owner: boolean; inherited?: boolean },
) {
  const count = ratio;
  const name =
    side === "have"
      ? owner
        ? m.ratio_you_ask({ count })
        : m.ratio_they_ask({ count })
      : owner
        ? m.ratio_you_give({ count })
        : m.ratio_they_give({ count });
  return owner && inherited ? m.ratio_from_list({ name }) : name;
}

/**
 * The chip's text, then its words: the accessible name of the chip, and of a control that holds
 * one, so a voice command naming the visible `1:2` still finds it.
 */
export function ratioLabel(
  ratio: number,
  side: RatioSide,
  options: { owner: boolean; inherited?: boolean },
) {
  const name = ratioName(ratio, side, options);
  const rest = name.charAt(0).toLocaleLowerCase(getLocale()) + name.slice(1);
  return m.ratio_option_name({ ratio: ratioText(ratio, side), name: rest });
}
