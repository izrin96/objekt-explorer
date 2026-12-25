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

export function canGroup(objekts: readonly Entry[]): boolean {
  return objekts.length >= SET_SIZE_MIN && looseOf(objekts).length === objekts.length;
}

export function priceTargets<T extends Entry & { collectionId: string }>(
  selected: readonly T[],
  targets: readonly T[],
): T[] {
  return [
    ...new Set(
      selected.flatMap((entry) =>
        entry.set
          ? (targets.find((copy) => !copy.set && copy.collectionId === entry.collectionId) ?? [])
          : entry,
      ),
    ),
  ];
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
