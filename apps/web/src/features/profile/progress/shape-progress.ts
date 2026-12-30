import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { copiesIn } from "@/features/objekt/objekt-utils";
import { isMeasuredClass, tradeableFilter } from "@/lib/unobtainables";

import { type CellKey, formatCell } from "./open-view";

type ProgressItem = { objekt: ValidObjekt; owned: boolean; unobtainable: boolean };

type Comparators = {
  compareNewestSeason: (a: string, b: string) => number;
  compareClass: (a: string, b: string) => number;
};

export type ProgressMember = { name: string; color: string };

const formerMembers = new Set(["MinGyeol"]);

export function listedMembers(members: readonly ProgressMember[], picked: readonly string[] = []) {
  const names = new Set(picked.map((name) => name.toLowerCase()));
  return members.filter(({ name }) =>
    names.size > 0 ? names.has(name.toLowerCase()) : !formerMembers.has(name),
  );
}

export function catalogueTotals(
  catalogue: readonly ValidObjekt[],
  ownedSlugs: ReadonlySet<string>,
): Count {
  let collected = 0;
  let total = 0;

  for (const objekt of catalogue) {
    if (!tradeableFilter(objekt)) continue;
    total += 1;
    if (ownedSlugs.has(objekt.slug)) collected += 1;
  }

  return { collected, total };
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

type SeasonCount = Count & { season: string };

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

function countIn(counts: Map<string, Count>, key: string): Count {
  let count = counts.get(key);
  if (!count) {
    count = { collected: 0, total: 0 };
    counts.set(key, count);
  }
  return count;
}

function toItem(objekt: ValidObjekt, ownedSlugs: ReadonlySet<string>): ProgressItem {
  return { objekt, owned: ownedSlugs.has(objekt.slug), unobtainable: !tradeableFilter(objekt) };
}

export function memberRows(
  catalogue: readonly ValidObjekt[],
  owned: readonly GridObjekt[],
  members: readonly ProgressMember[],
): MemberRow[] {
  const ownedSlugs = new Set(owned.map((objekt) => objekt.slug));
  const counts = new Map<string, Count>();
  const held = new Map<string, number>();

  for (const objekt of catalogue) {
    if (!isMeasuredClass(objekt)) continue;
    const item = toItem(objekt, ownedSlugs);
    for (const name of membersOf(objekt)) addTo(countIn(counts, name), item);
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

export function memberTable(
  catalogue: readonly ValidObjekt[],
  owned: readonly GridObjekt[],
  member: string,
  comparators: Comparators,
) {
  return seasonClassTable(
    catalogue.filter((objekt) => membersOf(objekt).includes(member)),
    owned,
    comparators,
  );
}

export function seasonClassTable(
  catalogue: readonly ValidObjekt[],
  owned: readonly GridObjekt[],
  { compareNewestSeason, compareClass }: Comparators,
) {
  const ownedSlugs = new Set(owned.map((objekt) => objekt.slug));
  const cells = new Map<string, TableCell>();
  const seasons = new Map<string, Count>();
  const classes = new Map<string, Count>();
  const total: Count = { collected: 0, total: 0 };

  for (const objekt of catalogue) {
    if (!isMeasuredClass(objekt)) continue;
    const item = toItem(objekt, ownedSlugs);
    const key = formatCell(objekt);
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
      .sort((a, b) => compareNewestSeason(a.season, b.season)),
    classes: [...classes]
      .map(([name, count]) => Object.assign({ class: name }, count))
      .sort((a, b) => compareClass(a.class, b.class)),
    cell: (key: CellKey) => cells.get(formatCell(key)),
    total,
  };
}

/** Adds a season where only Welcome or Zero is held, so the held counts add up to every copy. */
export function withHeld(
  seasons: readonly SeasonCount[],
  owned: readonly GridObjekt[],
  compareNewestSeason: Comparators["compareNewestSeason"],
) {
  const held = new Map(
    [...Map.groupBy(owned, (objekt) => objekt.season)].map(([season, objekts]) => [
      season,
      copiesIn(objekts),
    ]),
  );
  const listed = new Set(seasons.map(({ season }) => season));
  const uncounted = [...held.keys()]
    .filter((season) => !listed.has(season))
    .map((season) => ({ season, collected: 0, total: 0 }));

  return [...seasons, ...uncounted]
    .sort((a, b) => compareNewestSeason(a.season, b.season))
    .map((count) => Object.assign({ held: held.get(count.season) ?? 0 }, count));
}

export function percentLabel(collected: number, total: number, decimals: 0 | 1): string {
  const percent = floorPercent(collected, total, decimals);
  return percent === undefined ? "—" : `${percent.toFixed(decimals)}%`;
}
