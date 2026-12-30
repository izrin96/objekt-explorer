import { givenVersion, giveRatios, type WantRatios } from "@repo/api/schemas/offer-ask";

import type { OfferPick } from "@/features/offers/pick";
import { countOf } from "@/features/offers/quantity";

type Give = Pick<OfferPick, "key" | "collectionSlug" | "count" | "reprint" | "undecided">;

/** By pick key: the ratio the post's Want has a give at, on the copies its want count covers. */
export function giveChips(
  picks: readonly Give[],
  wants: WantRatios | null,
  asked: ReadonlySet<string>,
): Map<string, number> {
  const gives = picks.map((pick) => ({
    key: pick.key,
    collectionSlug: pick.collectionSlug,
    version: givenVersion(pick),
    count: countOf(pick),
    asked: asked.has(pick.key),
  }));
  return new Map(
    [...giveRatios(gives, wants)].flatMap(([{ key }, { ratio }]) =>
      ratio === "mixed" ? [] : [[key, ratio] as const],
    ),
  );
}

/** The one give the line names: with two or more, the chips tell them apart. */
export function namedGive<P extends Give>(
  sendable: readonly P[],
  chips: ReadonlyMap<string, number>,
): { pick: P; ratio: number } | null {
  const [only, ...others] = sendable.flatMap((pick) => {
    const ratio = chips.get(pick.key);
    return ratio === undefined ? [] : [{ pick, ratio }];
  });
  return only && others.length === 0 ? only : null;
}
