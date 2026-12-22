/** What one tile stands for: a single entry, or on a want list every copy wanted of a collection. */
export type Tile<Entry> = [Entry, ...Entry[]];

/**
 * A want list's entries as its tiles, one a collection. Entries come oldest first, so a tile's
 * first is its oldest.
 */
export function wantTiles<Entry extends { slug: string }>(
  entries: readonly Entry[],
): Tile<Entry>[] {
  return [...Map.groupBy(entries, (entry) => entry.slug).values()] as Tile<Entry>[];
}

/** Any list's entries as tiles: only a want list folds its copies. */
export function entryTiles<Entry extends { slug: string }>(
  entries: readonly Entry[],
  isWant: boolean,
): Tile<Entry>[] {
  return isWant ? wantTiles(entries) : entries.map((entry) => [entry]);
}

/**
 * One tile's entries as `wantTiles` orders them. The grid sorts a tile's rows with the page, and a
 * tile led by another row than `wantTiles` picked would be ticked under an id nothing looks up.
 */
export function oldestFirst<Entry extends { entryId: number }>(entries: readonly Entry[]): Entry[] {
  return entries.toSorted((a, b) => a.entryId - b.entryId);
}
