import { SET_SIZE_MIN } from "@repo/api/schemas/list";
import type { ListObjekt } from "@repo/lib/types/objekt";

type Entry = Pick<ListObjekt, "set">;

export function looseOf<T extends Entry>(objekts: readonly T[]): T[] {
  return objekts.filter((objekt) => !objekt.set);
}

export function setIdsOf(objekts: readonly Entry[]): number[] {
  return [...new Set(objekts.flatMap((objekt) => objekt.set?.id ?? []))];
}

/** Every entry of the sets that any of these objekts is in. */
export function setMembersOf<T extends Entry>(entries: readonly T[], objekts: readonly Entry[]) {
  const ids = new Set(setIdsOf(objekts));
  return entries.filter((entry) => entry.set && ids.has(entry.set.id));
}

/** Whether the list still has this set; an unread list is taken to have it. */
export function hasSet(entries: readonly Entry[] | undefined, id: number): boolean {
  return entries === undefined || entries.some(({ set }) => set?.id === id);
}

export function canGroup(objekts: readonly Entry[]): boolean {
  return objekts.length >= SET_SIZE_MIN && looseOf(objekts).length === objekts.length;
}

export type SetGroup<T extends Entry> = { id: number; members: T[] };

/**
 * The sets with an entry that passes, whole and the newest made first, and the loose entries that
 * pass.
 */
export function splitSets<T extends Entry>(
  entries: readonly T[],
  passes: (entry: T) => boolean,
): { sets: SetGroup<T>[]; loose: T[] } {
  const passing = entries.filter(passes);
  const ids = new Set(setIdsOf(passing));
  const members = entries.filter((entry) => entry.set && ids.has(entry.set.id));
  return {
    sets: [...Map.groupBy(members, (entry) => entry.set!.id)]
      .map(([id, group]) => ({ id, members: group }))
      .toSorted((a, b) => b.id - a.id),
    loose: looseOf(passing),
  };
}

/** The ticked entries of each set that is ticked in part, as when another tab grouped them since. */
export function partlyTicked<T extends Entry>(
  entries: readonly T[],
  isTicked: (entry: T) => boolean,
): T[] {
  return splitSets(entries, isTicked).sets.flatMap(({ members }) => {
    const ticked = members.filter(isTicked);
    return ticked.length < members.length ? ticked : [];
  });
}

/** Whether these entries, read for some artists only, hold a part of a set. */
export function hasCutSet(entries: readonly Entry[]): boolean {
  const tradeable = entries.flatMap(({ set }) => (set && !set.gone ? [set] : []));
  return [...Map.groupBy(tradeable, (set) => set.id).values()].some(
    (sets) => sets.length < sets[0]!.size - sets[0]!.missing,
  );
}

export function wholeSetsOnly<T extends Entry>(objekts: readonly T[]): T[] {
  return objekts.filter((objekt) => !objekt.set || objekt.set.missing === 0);
}

export function setsToFix<T extends Entry>(entries: readonly T[]) {
  return [...Map.groupBy(entries, (entry) => entry.set?.id).values()]
    .flatMap((objekts) => {
      const set = objekts[0]?.set;
      if (!set) return [];
      const left = set.size - set.missing;
      return set.missing > 0 && left > 0 ? [{ set, left, objekts }] : [];
    })
    .toSorted((a, b) => a.set.id - b.set.id);
}

export function setsBroken(
  removed: readonly { entryId: number }[],
  entries: readonly (Entry & { entryId: number })[],
): number {
  const gone = new Set(removed.map((entry) => entry.entryId));
  return [...Map.groupBy(entries, (entry) => entry.set?.id)].filter(
    ([setId, members]) =>
      setId !== undefined &&
      members.some((member) => gone.has(member.entryId)) &&
      members.some((member) => !gone.has(member.entryId)),
  ).length;
}
