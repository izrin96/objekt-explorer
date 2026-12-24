import type { ListObjekt } from "@repo/lib/types/objekt";

type Entry = Pick<ListObjekt, "set">;

/** The ones in no set: all that Set price and Set ratio change. */
export function looseOf<T extends Entry>(objekts: readonly T[]): T[] {
  return objekts.filter((objekt) => !objekt.set);
}

export function setIdsOf(objekts: readonly Entry[]): number[] {
  return [...new Set(objekts.flatMap((objekt) => objekt.set?.id ?? []))];
}

export function canGroup(objekts: readonly Entry[]): boolean {
  return objekts.length >= 2 && looseOf(objekts).length === objekts.length;
}

/**
 * What Set price changes: the loose ones of `selected`, which holds one entry per ticked tile.
 * Where that entry is in a set, the tile's first loose copy in `targets` stands in for it.
 */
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

/** A set's number replaces its members' own ratios; a set without one leaves them. */
export function ratioCopies<T extends Entry>(objekts: readonly T[]): T[] {
  return objekts.filter((objekt) => !objekt.set || objekt.set.asks === null);
}

/** What anyone but the owner sees: nothing of a set that is missing an objekt. */
export function wholeSetsOnly<T extends Entry>(objekts: readonly T[]): T[] {
  return objekts.filter((objekt) => !objekt.set || objekt.set.missing === 0);
}

/** The sets the owner is asked to fix, oldest first: missing an objekt, with something left. */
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

/** How many sets lose some but not all of their objekts on the list when `removed` leaves it. */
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
