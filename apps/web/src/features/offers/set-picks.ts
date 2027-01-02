import { type CandidateItem, listedAsAny, type PartnerSet } from "@repo/api/schemas/offer";

import { blockedReason, type OfferPick, toPick } from "./pick";
import { countOf, mergeCounts, totalOf } from "./quantity";

type Named = { objektId: string | null };

export const serialHidden = (a: Named, b: Named) => a.objektId === null || b.objektId === null;

const memberKey = (set: PartnerSet, item: CandidateItem) =>
  item.objektId ?? `set:${set.id}:${item.collectionSlug}`;

export function picksOfSet(set: PartnerSet): OfferPick[] {
  const members = set.items.map((item) => ({ item, key: memberKey(set, item) }));
  const originals = new Set(members.flatMap(({ item, key }) => (item.reprint ? [] : [key])));
  return mergeCounts(
    members.map(({ item, key }) => ({
      ...toPick(item),
      key,
      reprint: originals.has(key) ? undefined : item.reprint,
      listSlug: set.listSlug,
      setId: set.id,
    })),
  );
}

export const holdsSet = (picks: readonly OfferPick[], id: number) =>
  picks.some((pick) => pick.setId === id);

export function setBroken(picks: readonly OfferPick[], id: number, set: PartnerSet | undefined) {
  if (!set) return true;
  const members = new Map(picksOfSet(set).map((pick) => [pick.key, countOf(pick)]));
  return picks.some((pick) => pick.setId === id && (members.get(pick.key) ?? 0) < countOf(pick));
}

export const setPicked = (picks: readonly OfferPick[], set: PartnerSet) =>
  holdsSet(picks, set.id) && !setBroken(picks, set.id, set);

export function picksBeside(
  picks: readonly OfferPick[],
  more: readonly OfferPick[],
  live?: ReadonlyMap<number, PartnerSet>,
): readonly OfferPick[] {
  const taken = new Set<number>();
  for (const pick of picks) {
    const { setId } = pick;
    if (setId === undefined || taken.has(setId)) continue;
    const sameCopy = more.some((other) => other.key === pick.key);
    const sameName = more.some(
      (other) =>
        serialHidden(other, pick) &&
        other.collectionSlug === pick.collectionSlug &&
        other.listSlug === pick.listSlug,
    );
    if (sameCopy || (sameName && live && setBroken(picks, setId, live.get(setId)))) {
      taken.add(setId);
    }
  }
  return taken.size === 0
    ? picks
    : picks.filter((pick) => pick.setId === undefined || !taken.has(pick.setId));
}

export function addSet(
  picks: readonly OfferPick[],
  set: PartnerSet,
  limit: number,
  live?: ReadonlyMap<number, PartnerSet>,
): readonly OfferPick[] | null {
  if (setPicked(picks, set)) return null;
  const own = picksOfSet(set);
  const keys = new Set(own.map((pick) => pick.key));
  const byName = new Set(own.flatMap((pick) => (pick.objektId ? [] : [pick.collectionSlug])));
  const names = new Set(own.map((pick) => pick.collectionSlug));
  const left = picksBeside(takeOutSet(picks, set.id), own, live).filter(
    (pick) =>
      !keys.has(pick.key) &&
      !(pick.kept && byName.has(pick.collectionSlug)) &&
      !(pick.setGone && pick.listSlug === set.listSlug && names.has(pick.collectionSlug)),
  );
  return totalOf(left) + totalOf(own) > limit ? null : [...left, ...own];
}

export const takeOutSet = (picks: readonly OfferPick[], id: number) =>
  picks.filter((pick) => pick.setId !== id);

export function withoutLooseInAddedSets(
  picks: readonly OfferPick[],
  before: readonly OfferPick[],
  sets: Iterable<PartnerSet>,
  listsLoose: (pick: OfferPick) => boolean,
): OfferPick[] {
  const added = [...sets].filter((set) => setPicked(picks, set) && !setPicked(before, set));
  return picks.filter(
    (pick) =>
      pick.setId !== undefined ||
      pick.objektId !== null ||
      listsLoose(pick) ||
      !added.some(
        (set) =>
          set.listSlug === pick.listSlug &&
          set.items.some((item) => item.collectionSlug === pick.collectionSlug),
      ),
  );
}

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

export const fitsReprintAsk = (item: CandidateItem, ask: OfferPick) =>
  !ask.askedReprint || item.objektId === null || item.reprint === true;

export function askedThroughSets(
  ask: OfferPick,
  onList: readonly CandidateItem[],
  sets: readonly PartnerSet[],
): PartnerSet | null {
  const here = sets.filter((set) => set.listSlug === ask.listSlug);
  if (ask.setId !== undefined) return here.find((set) => set.id === ask.setId) ?? null;
  const isAsked = (item: CandidateItem) =>
    ask.objektId === null
      ? item.collectionSlug === ask.collectionSlug && fitsReprintAsk(item, ask)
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
