import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { copiesIn } from "@/features/objekt/objekt-utils";
import { isMeasuredClass, tradeableFilter } from "@/lib/unobtainables";

export type Tally = { owned: number; total: number; pct: number };

export type MemberProgress = Tally & { member: string; color: string };

type ProgressItem = { objekt: ValidObjekt; owned: boolean; unobtainable: boolean };

export type ClassGroup = Tally & { class: string; items: ProgressItem[] };

export type MemberSeason = {
  key: string;
  member: string;
  season: string;
  color: string;
  classes: ClassGroup[];
};

function pct(owned: number, total: number): number {
  return total > 0 ? (owned / total) * 100 : 0;
}

type Comparators = {
  compareMember: (a: string, b: string) => number;
  compareSeason: (a: string, b: string) => number;
  compareClass: (a: string, b: string) => number;
  memberColor: (name: string) => string;
};

export type ChartMember = { name: string; color: string };

const formerMembers = new Set(["MinGyeol"]);

export function rankableMembers(members: readonly ChartMember[], picked: readonly string[] = []) {
  const names = new Set(picked.map((name) => name.toLowerCase()));
  return members.filter(
    (member) => !formerMembers.has(member.name) || names.has(member.name.toLowerCase()),
  );
}

export function memberProgress(
  catalogue: readonly ValidObjekt[],
  ownedSlugs: ReadonlySet<string>,
  members: readonly ChartMember[],
): MemberProgress[] {
  const tallies = new Map<string, { owned: number; total: number }>();

  for (const objekt of catalogue) {
    if (!tradeableFilter(objekt)) continue;
    const owned = ownedSlugs.has(objekt.slug);

    for (const name of objekt.members) {
      let tally = tallies.get(name);
      if (!tally) {
        tally = { owned: 0, total: 0 };
        tallies.set(name, tally);
      }
      tally.total += 1;
      if (owned) tally.owned += 1;
    }
  }

  return members.map(({ name, color }) => {
    const tally = tallies.get(name);
    const owned = tally?.owned ?? 0;
    const total = tally?.total ?? 0;

    return { member: name, color, owned, total, pct: pct(owned, total) };
  });
}

export function catalogueTotals(
  catalogue: readonly ValidObjekt[],
  ownedSlugs: ReadonlySet<string>,
): Tally {
  let owned = 0;
  let total = 0;

  for (const objekt of catalogue) {
    if (!tradeableFilter(objekt)) continue;
    total += 1;
    if (ownedSlugs.has(objekt.slug)) owned += 1;
  }

  return { owned, total, pct: pct(owned, total) };
}

export function shapeProgress(
  catalogue: readonly ValidObjekt[],
  ownedSlugs: ReadonlySet<string>,
  selectedMembers: readonly string[] | undefined,
  { compareMember, compareSeason, compareClass, memberColor }: Comparators,
): MemberSeason[] {
  const sections = new Map<string, Map<string, ValidObjekt[]>>();
  const selected = new Set(selectedMembers);

  for (const objekt of catalogue) {
    if (!isMeasuredClass(objekt)) continue;

    const matched =
      selected.size > 0 ? objekt.members.filter((member) => selected.has(member)) : [];
    const members = matched.length > 0 ? matched : [objekt.member];

    for (const member of members) {
      const key = `${member} ${objekt.season}`;
      let classes = sections.get(key);
      if (!classes) {
        classes = new Map();
        sections.set(key, classes);
      }
      const items = classes.get(objekt.class);
      if (items) items.push(objekt);
      else classes.set(objekt.class, [objekt]);
    }
  }

  const rows = [...sections.entries()].map(([key, classMap]): MemberSeason => {
    const first = [...classMap.values()][0]?.[0];
    const classes = [...classMap.entries()]
      .map(([name, objekts]): ClassGroup => {
        const byCollection = new Map<string, ValidObjekt>();
        for (const objekt of objekts) {
          if (!byCollection.has(objekt.collectionId)) byCollection.set(objekt.collectionId, objekt);
        }
        const items = [...byCollection.values()]
          .toSorted((a, b) => a.collectionNo.localeCompare(b.collectionNo))
          .map((objekt) => ({
            objekt,
            owned: ownedSlugs.has(objekt.slug),
            unobtainable: !tradeableFilter(objekt),
          }));
        const counted = items.filter((item) => !item.unobtainable);
        const owned = counted.filter((item) => item.owned).length;

        return {
          class: name,
          items,
          owned,
          total: counted.length,
          pct: pct(owned, counted.length),
        };
      })
      .sort((a, b) => compareClass(a.class, b.class));

    const member = key.slice(0, key.length - (first?.season.length ?? 0) - 1);

    return {
      key,
      member,
      season: first?.season ?? "",
      color: memberColor(member),
      classes,
    };
  });

  return rows.sort(
    (a, b) => compareMember(a.member, b.member) || compareSeason(b.season, a.season),
  );
}

/** Counted from the two numbers: a percent divided first can round 57.5 down to 57.4. */
export function floorPercent(
  collected: number,
  total: number,
  decimals: 0 | 1,
): number | undefined {
  if (total === 0) return undefined;
  const scale = 10 ** decimals;
  return Math.floor((collected * 100 * scale) / total) / scale;
}

export type Count = { collected: number; total: number };

export type MemberRow = Count & {
  member: string;
  color: string;
  percent: number | undefined;
  held: number;
};

export type TableCell = Count & { items: ProgressItem[] };

function membersOf(objekt: ValidObjekt): readonly string[] {
  return objekt.members.length > 0 ? objekt.members : [objekt.member];
}

function addTo(count: Count, item: ProgressItem) {
  if (item.unobtainable) return;
  count.total += 1;
  if (item.owned) count.collected += 1;
}

function toItem(objekt: ValidObjekt, ownedSlugs: ReadonlySet<string>): ProgressItem {
  return { objekt, owned: ownedSlugs.has(objekt.slug), unobtainable: !tradeableFilter(objekt) };
}

/** A row per member that has a collection to list, best percent first. */
export function memberRows(
  catalogue: readonly ValidObjekt[],
  owned: readonly GridObjekt[],
  members: readonly ChartMember[],
): MemberRow[] {
  const ownedSlugs = new Set(owned.map((objekt) => objekt.slug));
  const counts = new Map<string, Count>();
  const held = new Map<string, number>();

  for (const objekt of catalogue) {
    if (!isMeasuredClass(objekt)) continue;
    const item = toItem(objekt, ownedSlugs);
    for (const name of membersOf(objekt)) {
      let count = counts.get(name);
      if (!count) {
        count = { collected: 0, total: 0 };
        counts.set(name, count);
      }
      addTo(count, item);
    }
  }
  for (const objekt of owned) {
    const copies = copiesIn([objekt]);
    for (const name of membersOf(objekt)) held.set(name, (held.get(name) ?? 0) + copies);
  }

  return members
    .flatMap(({ name, color }): MemberRow[] => {
      const count = counts.get(name);
      if (!count) return [];
      const percent = floorPercent(count.collected, count.total, 1);
      return [{ member: name, color, ...count, percent, held: held.get(name) ?? 0 }];
    })
    .sort((a, b) => (b.percent ?? -1) - (a.percent ?? -1) || b.total - a.total);
}

/** One member's collections by season and class, with the totals of each. */
export function memberTable(
  catalogue: readonly ValidObjekt[],
  owned: readonly GridObjekt[],
  member: string,
  { compareSeason, compareClass }: Pick<Comparators, "compareSeason" | "compareClass">,
) {
  const ownedSlugs = new Set(owned.map((objekt) => objekt.slug));
  const cells = new Map<string, TableCell>();
  const seasons = new Map<string, Count>();
  const classes = new Map<string, Count>();
  const total: Count = { collected: 0, total: 0 };

  const countIn = (counts: Map<string, Count>, key: string) => {
    let count = counts.get(key);
    if (!count) {
      count = { collected: 0, total: 0 };
      counts.set(key, count);
    }
    return count;
  };

  for (const objekt of catalogue) {
    if (!isMeasuredClass(objekt) || !membersOf(objekt).includes(member)) continue;
    const item = toItem(objekt, ownedSlugs);
    const key = `${objekt.season}-${objekt.class}`;
    let cell = cells.get(key);
    if (!cell) {
      cell = { collected: 0, total: 0, items: [] };
      cells.set(key, cell);
    }
    cell.items.push(item);
    for (const count of [
      cell,
      countIn(seasons, objekt.season),
      countIn(classes, objekt.class),
      total,
    ]) {
      addTo(count, item);
    }
  }

  for (const cell of cells.values()) {
    cell.items.sort((a, b) => a.objekt.collectionNo.localeCompare(b.objekt.collectionNo));
  }

  return {
    seasons: [...seasons]
      .map(([season, count]) => Object.assign({ season }, count))
      .sort((a, b) => compareSeason(b.season, a.season)),
    classes: [...classes]
      .map(([name, count]) => Object.assign({ class: name }, count))
      .sort((a, b) => compareClass(a.class, b.class)),
    cell: (season: string, className: string) => cells.get(`${season}-${className}`),
    total,
  };
}

/** Copies held in each season, most first, ties newest first. */
export function heldBySeason(
  owned: readonly GridObjekt[],
  compareSeason: (a: string, b: string) => number,
) {
  return [...Map.groupBy(owned, (objekt) => objekt.season)]
    .map(([season, objekts]) => ({ season, held: copiesIn(objekts) }))
    .sort((a, b) => b.held - a.held || compareSeason(b.season, a.season));
}

/** A dash where nothing counts. */
export function percentLabel(collected: number, total: number, decimals: 0 | 1): string {
  const percent = floorPercent(collected, total, decimals);
  return percent === undefined ? "—" : `${percent.toFixed(decimals)}%`;
}
