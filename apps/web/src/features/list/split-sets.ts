import { SET_SIZE_MAX, SET_SIZE_MIN } from "@repo/api/schemas/list";

export type SplitObjekt = {
  entryId: number;
  artist: string;
  member: string;
  season: string;
  collectionNo: string;
  serial?: number;
  set?: unknown;
};

export type Split<T extends SplitObjekt = SplitObjekt> = {
  sets: { entryIds: number[] }[];
  loose: T[];
  /** `artist` only when two ticked artists share the number */
  drop: { number: string; artist?: string; members: number; sets: number } | null;
};

const fitsSet = (size: number) => size >= SET_SIZE_MIN && size <= SET_SIZE_MAX;

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** The sets of one artist's season, and the numbers whose removal would make more of them. */
function splitPart(part: readonly SplitObjekt[]) {
  const { artist, season } = part[0]!;
  const numbers = [...new Set(part.map((objekt) => objekt.collectionNo))].toSorted((a, b) =>
    a.localeCompare(b),
  );
  const members = [...Map.groupBy(part, (objekt) => objekt.member).values()].map((own) => {
    const copies = Map.groupBy(
      own.toSorted((a, b) => (a.serial ?? 0) - (b.serial ?? 0) || a.entryId - b.entryId),
      (objekt) => objekt.collectionNo,
    );
    const held = numbers.map((number) => copies.get(number)?.length ?? 0);
    return { copies, held };
  });

  const sets = members.flatMap(({ copies, held }) =>
    Array.from({ length: fitsSet(numbers.length) ? Math.min(...held) : 0 }, (_, i) => ({
      entryIds: numbers.map((number) => copies.get(number)![i]!.entryId),
    })),
  );

  const having = numbers.map((_, k) => members.filter(({ held }) => held[k]! > 0).length);
  const least = Math.min(...having);
  const drops = numbers.flatMap((collectionNo, k) => {
    if (having[k] !== least || !fitsSet(numbers.length - 1)) return [];
    const without = sum(
      members.map(({ held }) => Math.min(...held.filter((_, other) => other !== k))),
    );
    const gain = without - sets.length;
    return gain > 0 ? [{ artist, season, collectionNo, members: least, gain }] : [];
  });

  return { sets, drops };
}

export function splitByMember<T extends SplitObjekt>(objekts: readonly T[]): Split<T> {
  const ticked = objekts.filter((objekt) => !objekt.set);
  const parts = [
    ...Map.groupBy(ticked, (objekt) => `${objekt.artist}|${objekt.season}`).values(),
  ].map(splitPart);
  const sets = parts.flatMap((part) => part.sets);
  const used = new Set(sets.flatMap((set) => set.entryIds));

  const [best] = parts
    .flatMap((part) => part.drops)
    .toSorted(
      (a, b) =>
        b.gain - a.gain ||
        a.collectionNo.localeCompare(b.collectionNo) ||
        a.season.localeCompare(b.season) ||
        a.artist.localeCompare(b.artist),
    );
  const alike = ticked.filter((objekt) => objekt.collectionNo === best?.collectionNo);
  const seasons = new Set(alike.map((objekt) => objekt.season));
  const artists = new Set(alike.map((objekt) => objekt.artist));

  return {
    sets,
    loose: ticked.filter((objekt) => !used.has(objekt.entryId)),
    drop: best
      ? {
          number: seasons.size > 1 ? `${best.season} ${best.collectionNo}` : best.collectionNo,
          artist: artists.size > 1 ? best.artist : undefined,
          members: best.members,
          sets: sets.length + best.gain,
        }
      : null,
  };
}

export type SplitWay = "one" | "member";

/** The way picked at first: none when neither can make a set. */
export const startWay = (ticked: number, { sets }: Pick<Split, "sets">): SplitWay | null =>
  ticked <= SET_SIZE_MAX ? "one" : sets.length > 0 ? "member" : null;

/** Whether One set per member makes any set other than one of all the ticks, or would with a number fewer. */
export const hasSplitChoice = ({ sets, loose, drop }: Split): boolean =>
  drop !== null || sets.length > 1 || (sets.length === 1 && loose.length > 0);
