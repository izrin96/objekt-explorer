import { type ObjektVersion, wantKey } from "@repo/lib/reprint";

type Want = { slug: string; version?: ObjektVersion | null };

export type Tile<Entry> = [Entry, ...Entry[]];

/** Entries come oldest first, so a tile's first is its oldest. */
export function wantTiles<Entry extends Want>(entries: readonly Entry[]): Tile<Entry>[] {
  return [
    ...Map.groupBy(entries, (entry) => wantKey(entry.slug, entry.version)).values(),
  ] as Tile<Entry>[];
}

export function entryTiles<Entry extends Want>(
  entries: readonly Entry[],
  isWant: boolean,
): Tile<Entry>[] {
  return isWant ? wantTiles(entries) : entries.map((entry) => [entry]);
}

/**
 * The grid sorts a tile's rows with the page, and a tile led by another row than `wantTiles` picked
 * would be ticked under an id nothing looks up.
 */
export function oldestFirst<Entry extends { entryId: number }>(entries: readonly Entry[]): Entry[] {
  return entries.toSorted((a, b) => a.entryId - b.entryId);
}

/** A want list's card on the grid, where `wantTiles`' key can't go: cards go by collection id. */
export function wantCellKey(entry: {
  collectionId: string;
  version?: ObjektVersion | null;
}): string {
  return wantKey(entry.collectionId, entry.version);
}

export function firstPerSlug<Entry extends { slug: string }>(entries: readonly Entry[]): Entry[] {
  return [...Map.groupBy(entries, (entry) => entry.slug).values()].map((same) => same[0]!);
}

export function countTargets(tiles: readonly Tile<Want>[]) {
  const of = (version: ObjektVersion | null) =>
    tiles.flatMap(([lead]) => ((lead.version ?? null) === version ? [lead.slug] : []));
  return { collectionSlugs: of(null), original: of("original"), reprint: of("reprint") };
}
