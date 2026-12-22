import { type ListType, WANT_COUNT_MAX } from "../schemas/list";
import type { CopyMode } from "../schemas/list-copy";
import type { ListRuleDef } from "../schemas/list-rule";
import { keepTransferable } from "./list-transferable";

export type CopySourceEntry = {
  collectionSlug: string | null;
  objektId: string | null;
  price: number | null;
  isQyop: boolean;
  note: string | null;
  ratio: number | null;
};

export type CopyRow = {
  collectionSlug: string;
  objektId: string | null;
  price: number | null;
  isQyop: boolean;
  note: string | null;
  ratio: number | null;
};

export type OwnedCopy = { id: string; serial: number };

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

export function buildCopyRows(
  mode: CopyMode,
  entries: CopySourceEntry[],
  owned: ReadonlySet<string> | ReadonlyMap<string, OwnedCopy[]>,
  carryPrices: boolean,
  carryRatios = false,
  targetType?: ListType,
): { rows: CopyRow[]; carried: number; leftOut: number } {
  const rows: CopyRow[] = [];
  let leftOut = 0;
  const ratioOf = (entry: CopySourceEntry) => (carryRatios ? entry.ratio : null);
  const priced = (entry: CopySourceEntry) => ({
    ...(carryPrices
      ? { price: entry.price, isQyop: entry.isQyop, note: entry.note }
      : { price: null, isQyop: false, note: null }),
    ratio: ratioOf(entry),
  });

  if (mode === "rows") {
    const max = targetType === "want" ? WANT_COUNT_MAX : Infinity;
    const counts = new Map<string, number>();
    for (const entry of entries) {
      const { collectionSlug } = entry;
      const count = counts.get(collectionSlug ?? "") ?? 0;
      if (collectionSlug === null || count >= max) {
        leftOut++;
        continue;
      }
      counts.set(collectionSlug, count + 1);
      rows.push({ collectionSlug, objektId: null, ...priced(entry) });
    }
    return { rows, carried: rows.length, leftOut };
  }

  if (mode === "tokens") {
    const held = owned as ReadonlySet<string>;
    const seen = new Set<string>();
    for (const entry of entries) {
      const { collectionSlug, objektId } = entry;
      if (collectionSlug === null || objektId === null || !held.has(objektId)) leftOut++;
      else if (!seen.has(objektId)) {
        seen.add(objektId);
        rows.push({ collectionSlug, objektId, ...priced(entry) });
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
  const seen = new Set<string>();
  let carried = 0;
  for (const { collectionSlug } of entries) {
    if (collectionSlug === null) {
      leftOut++;
      continue;
    }
    if (seen.has(collectionSlug)) continue;
    seen.add(collectionSlug);
    if (!held) {
      rows.push({
        collectionSlug,
        objektId: null,
        price: null,
        isQyop: false,
        note: null,
        ratio: highest.get(collectionSlug) ?? null,
      });
      carried++;
      continue;
    }
    const copies = held.get(collectionSlug);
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
        note: null,
        ratio: highest.get(collectionSlug) ?? null,
      });
    }
    carried++;
  }
  return { rows, carried, leftOut };
}

export function withoutHeld(
  rows: CopyRow[],
  held: { collectionSlug: string | null; objektId: string | null }[],
): { rows: CopyRow[]; skipped: number } {
  const objekts = new Set(held.flatMap((entry) => entry.objektId ?? []));
  const collections = new Set(
    held.flatMap((entry) => (entry.objektId === null ? (entry.collectionSlug ?? []) : [])),
  );
  const kept = rows.filter((row) =>
    row.objektId === null ? !collections.has(row.collectionSlug) : !objekts.has(row.objektId),
  );
  return { rows: kept, skipped: rows.length - kept.length };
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
