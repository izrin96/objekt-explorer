import type { ObjektVersion } from "@repo/lib/reprint";

import { type ListType, WANT_COUNT_MAX } from "../schemas/list";
import type { CopyMode } from "../schemas/list-copy";
import type { ListRuleDef } from "../schemas/list-rule";
import type { SetRow } from "./list-sets";
import { keepTransferable } from "./list-transferable";
import { hasExact, isWanted } from "./want-count";

export type CopySourceEntry = {
  collectionSlug: string | null;
  objektId: string | null;
  price: number | null;
  isQyop: boolean;
  note: string | null;
  ratio: number | null;
  version: ObjektVersion | null;
  sourceSetId: number | null;
};

export type CopyRow = {
  collectionSlug: string;
  objektId: string | null;
  price: number | null;
  isQyop: boolean;
  note: string | null;
  ratio: number | null;
  version?: ObjektVersion;
  sourceSetId?: number | null;
};

export type OwnedCopy = { id: string; serial: number; reprint?: boolean };

/** Given when versions go along; both sets matter only for a bound source. */
export type CopyVersions = {
  reprintTokens: ReadonlySet<string>;
  versioned: ReadonlySet<string>;
};

export function heldTokens(found: readonly { id: string; transferable: boolean }[]): Set<string> {
  return new Set(keepTransferable(found).kept.map((row) => row.id));
}

export function heldCopiesBySlug(
  copies: readonly (OwnedCopy & { slug: string; transferable: boolean })[],
): Map<string, OwnedCopy[]> {
  const bySlug = new Map<string, OwnedCopy[]>();
  for (const copy of keepTransferable(copies).kept) {
    const held = bySlug.get(copy.slug);
    if (held) held.push(copy);
    else bySlug.set(copy.slug, [copy]);
  }
  return bySlug;
}

/** The note entries that become one keep: the one they all have. */
const sharedNote = (entries: readonly { note: string | null }[]) =>
  entries.every((entry) => entry.note === entries[0]!.note) ? (entries[0]?.note ?? null) : null;

const tileOf = (row: CopyRow) => JSON.stringify([row.collectionSlug, row.version]);

/** The rows of one want tile, or of one ask on an unbound sale list, hold one note. */
function withSharedNotes(rows: CopyRow[]) {
  const notes = new Map(
    [...Map.groupBy(rows, tileOf)].map(([tile, same]) => [tile, sharedNote(same)]),
  );
  return rows.map((row) => Object.assign(row, { note: notes.get(tileOf(row))! }));
}

export function buildCopyRows(
  mode: CopyMode,
  entries: CopySourceEntry[],
  owned: ReadonlySet<string> | ReadonlyMap<string, OwnedCopy[]>,
  carryPrices: boolean,
  carryRatios = false,
  targetType?: ListType,
  versions?: CopyVersions,
): { rows: CopyRow[]; carried: number; leftOut: number } {
  const rows: CopyRow[] = [];
  let leftOut = 0;
  const ratioOf = (entry: CopySourceEntry) => (carryRatios ? entry.ratio : null);
  const priced = (entry: CopySourceEntry) => ({
    ...(carryPrices
      ? { price: entry.price, isQyop: entry.isQyop }
      : { price: null, isQyop: false }),
    note: entry.note,
    ratio: ratioOf(entry),
  });

  if (mode === "rows") {
    const max = targetType === "want" ? WANT_COUNT_MAX : Infinity;
    const counts = new Map<string, number>();
    const exact = new Set(
      targetType === "want" && versions
        ? entries.flatMap((entry) => (hasExact([entry]) ? [entry.collectionSlug] : []))
        : [],
    );
    for (const entry of entries) {
      const { collectionSlug } = entry;
      const count = counts.get(collectionSlug ?? "") ?? 0;
      const covered = !entry.version && exact.has(collectionSlug);
      if (collectionSlug === null || covered || count >= max) {
        leftOut++;
        continue;
      }
      counts.set(collectionSlug, count + 1);
      rows.push({
        collectionSlug,
        objektId: null,
        ...priced(entry),
        ...(versions && entry.version && { version: entry.version }),
      });
    }
    // carried prices mean sale to sale, where each entry keeps its own
    const merges = targetType === "want" || (targetType === "sale" && !carryPrices);
    return { rows: merges ? withSharedNotes(rows) : rows, carried: rows.length, leftOut };
  }

  if (mode === "tokens") {
    const held = owned as ReadonlySet<string>;
    const seen = new Set<string>();
    for (const entry of entries) {
      const { collectionSlug, objektId } = entry;
      if (collectionSlug === null || objektId === null || !held.has(objektId)) leftOut++;
      else if (!seen.has(objektId)) {
        seen.add(objektId);
        const { sourceSetId } = entry;
        rows.push({ collectionSlug, objektId, ...priced(entry), sourceSetId });
      }
    }
    return { rows, carried: rows.length, leftOut };
  }

  const held = mode === "expand" ? (owned as ReadonlyMap<string, OwnedCopy[]>) : null;
  const highest = new Map<string, number>();
  if (carryRatios) {
    for (const { collectionSlug, ratio } of entries) {
      if (collectionSlug === null || ratio === null) continue;
      highest.set(collectionSlug, Math.max(ratio, highest.get(collectionSlug) ?? ratio));
    }
  }
  // a bound copy takes only the versions its source names, or all when one entry names none
  const named = new Map<string, Set<ObjektVersion | null>>();
  if (held) {
    for (const { collectionSlug, version } of entries) {
      if (collectionSlug === null) continue;
      named.set(collectionSlug, (named.get(collectionSlug) ?? new Set()).add(version));
    }
  }
  const isReprintRow = ({ collectionSlug, objektId }: CopySourceEntry) =>
    !held &&
    !!versions?.versioned.has(collectionSlug!) &&
    objektId !== null &&
    versions.reprintTokens.has(objektId);
  const keyOf = (entry: CopySourceEntry) =>
    JSON.stringify([entry.collectionSlug, isReprintRow(entry)]);
  const byKey = Map.groupBy(entries, keyOf);
  const bySlug = Map.groupBy(entries, (entry) => entry.collectionSlug);
  /** A copy takes the note of its version's entries, else of those that name none. */
  const noteFor = (slug: string, reprint = false) => {
    const same = bySlug.get(slug)!;
    const own = same.filter((entry) => (entry.version === "reprint") === reprint);
    return sharedNote(own.length > 0 ? own : same.filter((entry) => !entry.version));
  };
  const seen = new Set<string>();
  let carried = 0;
  for (const entry of entries) {
    const { collectionSlug } = entry;
    if (collectionSlug === null) {
      leftOut++;
      continue;
    }
    const reprint = isReprintRow(entry);
    const key = keyOf(entry);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!held) {
      rows.push({
        collectionSlug,
        objektId: null,
        price: null,
        isQyop: false,
        note: sharedNote(byKey.get(key)!),
        ratio: highest.get(collectionSlug) ?? null,
        ...(reprint && { version: "reprint" }),
      });
      if (!seen.has(JSON.stringify([collectionSlug, !reprint]))) carried++;
      continue;
    }
    const wanted = named.get(collectionSlug)!;
    const copies = held
      .get(collectionSlug)
      ?.filter((copy) => wanted.has(null) || wanted.has(copy.reprint ? "reprint" : "original"));
    if (!copies?.length) {
      leftOut++;
      continue;
    }
    for (const copy of copies.toSorted((a, b) => a.serial - b.serial)) {
      rows.push({
        collectionSlug,
        objektId: copy.id,
        price: null,
        isQyop: false,
        note: noteFor(collectionSlug, copy.reprint),
        ratio: highest.get(collectionSlug) ?? null,
      });
    }
    carried++;
  }
  return { rows, carried, leftOut };
}

type HeldEntry = {
  collectionSlug: string | null;
  objektId: string | null;
  version?: ObjektVersion | null;
};

export function withoutHeld(
  rows: CopyRow[],
  held: HeldEntry[],
  targetType?: ListType,
): { rows: CopyRow[]; skipped: number; overLimit?: number } {
  if (targetType === "want") return withoutWanted(rows, held);
  const objekts = new Set(held.flatMap((entry) => entry.objektId ?? []));
  const collections = new Set(
    held.flatMap((entry) => (entry.objektId === null ? (entry.collectionSlug ?? []) : [])),
  );
  const kept = rows.filter((row) =>
    row.objektId === null ? !collections.has(row.collectionSlug) : !objekts.has(row.objektId),
  );
  return { rows: kept, skipped: rows.length - kept.length };
}

function withoutWanted(rows: CopyRow[], held: HeldEntry[]) {
  const bySlug = Map.groupBy(held, (entry) => entry.collectionSlug);
  const counts = new Map<string, number>();
  const kept: CopyRow[] = [];
  let skipped = 0;
  let overLimit = 0;
  for (const row of rows) {
    const there = bySlug.get(row.collectionSlug) ?? [];
    const count = counts.get(row.collectionSlug) ?? there.length;
    if (isWanted(there, row.version ?? null)) skipped++;
    else if (count >= WANT_COUNT_MAX) overLimit++;
    else {
      counts.set(row.collectionSlug, count + 1);
      kept.push(row);
    }
  }
  return { rows: kept, skipped, ...(overLimit > 0 && { overLimit }) };
}

export type SourceSet = Pick<SetRow, "id" | "size" | "price" | "asks">;

export function setsCarried<R extends Pick<CopyRow, "sourceSetId">>(
  rows: readonly R[],
  sets: readonly SourceSet[],
  room: number,
): { groups: { set: SourceSet; rows: R[] }[]; loosened: number } {
  const bySet = new Map<number, R[]>();
  let inSets = 0;
  for (const row of rows) {
    if (row.sourceSetId == null) continue;
    inSets++;
    const group = bySet.get(row.sourceSetId);
    if (group) group.push(row);
    else bySet.set(row.sourceSetId, [row]);
  }
  const groups = sets
    .toSorted((a, b) => a.id - b.id)
    .flatMap((set) => {
      const members = bySet.get(set.id);
      return members?.length === set.size ? [{ set, rows: members }] : [];
    })
    .slice(0, Math.max(room, 0));
  return { groups, loosened: inSets - groups.reduce((sum, group) => sum + group.rows.length, 0) };
}

export function countSets(
  rows: readonly Pick<CopyRow, "sourceSetId">[],
  sets: readonly SourceSet[],
  room: number,
) {
  if (!rows.some((row) => row.sourceSetId != null)) return undefined;
  const { groups, loosened } = setsCarried(rows, sets, room);
  return { sets: groups.length, loosened };
}

export const ruleDefKey = (def: ListRuleDef) =>
  JSON.stringify([
    def.kind,
    def.artist,
    def.season,
    def.collectionNo,
    def.class,
    def.editions,
    def.members,
    def.prio,
    def.skipOwned,
    def.version,
  ]);

export function rulesNotHeld<T extends ListRuleDef>(source: T[], held: ListRuleDef[]): T[] {
  const seen = new Set(held.map(ruleDefKey));
  return source.filter((rule) => {
    const key = ruleDefKey(rule);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
