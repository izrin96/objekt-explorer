import { type CandidateItem, listedAsAny, type PartnerSet } from "@repo/api/schemas/offer";

import { blockedReason, type OfferPick, toPick } from "./pick";
import { countOf, mergeCounts, totalOf } from "./quantity";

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

export function addSet(
  picks: readonly OfferPick[],
  set: PartnerSet,
  limit: number,
): readonly OfferPick[] | null {
  if (holdsSet(picks, set.id)) return null;
  const own = picksOfSet(set);
  const keys = new Set(own.map((pick) => pick.key));
  const byName = new Set(own.flatMap((pick) => (pick.objektId ? [] : [pick.collectionSlug])));
  const left = picks.filter(
    (pick) => !keys.has(pick.key) && !(pick.kept && byName.has(pick.collectionSlug)),
  );
  return totalOf(left) + totalOf(own) > limit ? null : [...left, ...own];
}

export const takeOutSet = (picks: readonly OfferPick[], id: number) =>
  picks.filter((pick) => pick.setId !== id);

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

export const objektsIn = (picks: readonly OfferPick[]) =>
  picks.reduce((sum, pick) => sum + (pick.setId === undefined ? 1 : countOf(pick)), 0);

export function askedThroughSets(
  ask: OfferPick,
  onList: readonly CandidateItem[],
  sets: readonly PartnerSet[],
): PartnerSet | null {
  const here = sets.filter((set) => set.listSlug === ask.listSlug);
  if (ask.setId !== undefined) return here.find((set) => set.id === ask.setId) ?? null;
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
