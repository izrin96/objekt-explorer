import { SET_SIZE_MAX, SET_SIZE_MIN } from "@repo/api/schemas/list";

export type SplitObjekt = {
  entryId: number;
  artist: string;
  member: string;
  season: string;
  collectionNo: string;
  serial?: number;
  /** an objekt already in a set is neither used nor counted */
  set?: unknown;
};

export type Split = {
  sets: { entryIds: number[] }[];
  /** how many numbers each set holds */
  size: number;
  loose: number;
  numbers: string[];
  /** the number the fewest members have, only where leaving it out makes more sets */
  drop: { number: string; members: number; sets: number } | null;
};

const kindOf = (objekt: SplitObjekt) => `${objekt.artist}|${objekt.season}|${objekt.collectionNo}`;

const fitsSet = (size: number) => size >= SET_SIZE_MIN && size <= SET_SIZE_MAX;

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

function kindsOf(objekts: readonly SplitObjekt[]) {
  const kinds = [...new Map(objekts.map((objekt) => [kindOf(objekt), objekt])).values()].toSorted(
    (a, b) =>
      a.collectionNo.localeCompare(b.collectionNo) ||
      a.season.localeCompare(b.season) ||
      a.artist.localeCompare(b.artist),
  );
  const seasons = Map.groupBy(kinds, (kind) => kind.collectionNo);

  return kinds.map((kind) => ({
    key: kindOf(kind),
    number:
      new Set(seasons.get(kind.collectionNo)?.map((other) => other.season)).size > 1
        ? `${kind.season} ${kind.collectionNo}`
        : kind.collectionNo,
  }));
}

/** Sets of one member's objekts each, one copy of every number ticked. */
export function splitByMember(objekts: readonly SplitObjekt[]): Split {
  const ticked = objekts.filter((objekt) => !objekt.set);
  const kinds = kindsOf(ticked);
  const size = kinds.length;

  const members = [
    ...Map.groupBy(ticked, (objekt) => `${objekt.artist}|${objekt.member}`).values(),
  ].map((own) => {
    const copies = Map.groupBy(
      own.toSorted((a, b) => (a.serial ?? 0) - (b.serial ?? 0) || a.entryId - b.entryId),
      kindOf,
    );
    const held = kinds.map((kind) => copies.get(kind.key)?.length ?? 0);
    const [fewest = 0, second = 0] = held.toSorted((a, b) => a - b);
    return { copies, held, fewest, second };
  });

  const sets = members.flatMap(({ copies, fewest }) =>
    Array.from({ length: fitsSet(size) ? fewest : 0 }, (_, i) => ({
      entryIds: kinds.map((kind) => copies.get(kind.key)![i]!.entryId),
    })),
  );

  const having = kinds.map((_, k) => members.filter(({ held }) => held[k]! > 0).length);
  const least = Math.min(...having);
  let drop: Split["drop"] = null;
  for (const [k, kind] of kinds.entries()) {
    if (having[k] !== least || !fitsSet(size - 1)) continue;
    // without number k a member's fewest is the second fewest where k was the fewest
    const without = sum(
      members.map(({ held, fewest, second }) => (held[k] === fewest ? second : fewest)),
    );
    if (without > (drop?.sets ?? sets.length)) {
      drop = { number: kind.number, members: least, sets: without };
    }
  }

  return {
    sets,
    size,
    loose: ticked.length - sum(sets.map((set) => set.entryIds.length)),
    numbers: kinds.map((kind) => kind.number),
    drop,
  };
}
