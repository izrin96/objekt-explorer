import type { CopyMode } from "../schemas/list-copy";
import type { ListRuleDef } from "../schemas/list-rule";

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

/**
 * Converts a source list's entries (in order) to rows for the target.
 * `owned` is the set of token ids still held in `tokens` mode, and in `expand` mode the copies
 * held per collection slug. `carried` and `leftOut` count copies in `rows` and `tokens` modes
 * and collections in the other two. A mode that folds a collection's entries carries the highest
 * ratio among them, as a Trade tile and a combined card show it.
 */
export function buildCopyRows(
  mode: CopyMode,
  entries: CopySourceEntry[],
  owned: ReadonlySet<string> | ReadonlyMap<string, OwnedCopy[]>,
  carryPrices: boolean,
  carryRatios = false,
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
    for (const entry of entries) {
      if (entry.collectionSlug === null) leftOut++;
      else
        rows.push({
          collectionSlug: entry.collectionSlug,
          objektId: null,
          ...priced(entry),
        });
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

/**
 * Drops the rows a target list already holds: a copy by its `objektId`, a collection row only
 * against a collection entry (a copy of that collection does not hold it).
 */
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

/** Two rules with the same definition match the same collections; ratio is shown, never matched. */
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

/** The source's rules whose definition the target does not hold, each once. */
export function rulesNotHeld<T extends ListRuleDef>(source: T[], held: ListRuleDef[]): T[] {
  const seen = new Set(held.map(ruleDefKey));
  return source.filter((rule) => {
    const key = ruleDefKey(rule);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
