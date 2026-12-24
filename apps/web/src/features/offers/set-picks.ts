import { type CandidateItem, listedAsAny, type PartnerSet } from "@repo/api/schemas/offer";

import { blockedReason, type OfferPick, toPick } from "./pick";
import { countOf, mergeCounts, totalOf } from "./quantity";

/** Where serials are hidden a member has no token, and `any:{slug}` may be a loose pick beside it. */
const memberKey = (set: PartnerSet, item: CandidateItem) =>
  item.objektId ?? `set:${set.id}:${item.collectionSlug}`;

export function picksOfSet(set: PartnerSet): OfferPick[] {
  return mergeCounts(
    set.items.map((item) => ({
      ...toPick(item),
      key: memberKey(set, item),
      listSlug: set.listSlug,
      setId: set.id,
    })),
  );
}

export const holdsSet = (picks: readonly OfferPick[], id: number) =>
  picks.some((pick) => pick.setId === id);

/** The picks with the whole set added, or `picks` itself when it is there or has no room. */
export function addSet(
  picks: readonly OfferPick[],
  set: PartnerSet,
  limit: number,
): readonly OfferPick[] {
  if (holdsSet(picks, set.id)) return picks;
  const own = picksOfSet(set);
  const keys = new Set(own.map((pick) => pick.key));
  const byName = new Set(own.flatMap((pick) => (pick.objektId ? [] : [pick.collectionSlug])));
  const left = picks.filter(
    (pick) => !keys.has(pick.key) && !(pick.kept && byName.has(pick.collectionSlug)),
  );
  return totalOf(left) + totalOf(own) > limit ? picks : [...left, ...own];
}

export const takeOutSet = (picks: readonly OfferPick[], id: number) =>
  picks.filter((pick) => pick.setId !== id);

/** `keys`, with every pick of a set that holds one of them: a set never leaves in part. */
export function withWholeSets(
  picks: readonly OfferPick[],
  keys: ReadonlySet<string>,
): ReadonlySet<string> {
  const sets = new Set(picks.flatMap((pick) => (keys.has(pick.key) ? (pick.setId ?? []) : [])));
  if (sets.size === 0) return keys;
  return new Set([
    ...keys,
    ...picks.flatMap((pick) =>
      pick.setId !== undefined && sets.has(pick.setId) ? [pick.key] : [],
    ),
  ]);
}

/** The picks that can be sent. A set with one that can't is left out whole. */
export function sendablePicks(
  picks: readonly OfferPick[],
  sendable: (pick: OfferPick) => boolean,
): OfferPick[] {
  const held = new Set<number>();
  const able = picks.filter((pick) => {
    const ok = sendable(pick);
    if (!ok && pick.setId !== undefined) held.add(pick.setId);
    return ok;
  });
  return held.size === 0
    ? able
    : able.filter((pick) => pick.setId === undefined || !held.has(pick.setId));
}

/** Objekts as the status lines count them: every copy a set asks for, and one for any other pick. */
export const objektsIn = (picks: readonly OfferPick[]) =>
  picks.reduce((sum, pick) => sum + (pick.setId === undefined ? 1 : countOf(pick)), 0);

/**
 * The set an ask the offer was started with goes through: the one it names, else, with no loose
 * copy to ask for on its list, one there that holds the objekt. Null leaves the ask a loose one.
 */
export function askedThroughSets(
  ask: OfferPick,
  onList: readonly CandidateItem[],
  sets: readonly PartnerSet[],
): PartnerSet | null {
  const here = sets.filter((set) => set.listSlug === ask.listSlug);
  const named = here.find((set) => set.id === ask.setId);
  if (named) return named;
  const isAsked = (item: CandidateItem) =>
    ask.objektId === null
      ? item.collectionSlug === ask.collectionSlug
      : item.objektId === ask.objektId;
  const loose = onList.some(
    (item) =>
      isAsked(item) &&
      (ask.objektId !== null ||
        listedAsAny(item) ||
        (item.objektId !== null && !blockedReason(item))),
  );
  if (loose) return null;
  const holding = here.filter((set) => set.items.some(isAsked));
  return holding.find((set) => set.open) ?? holding[0] ?? null;
}
