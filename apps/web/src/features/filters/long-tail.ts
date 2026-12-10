import type { FilterSearch } from "./search-schema";

export type LongTailField = "hidePin" | "locked" | "missing" | "priced" | "edition" | "color";

export const LONG_TAIL = {
  home: ["edition", "color"],
  market: ["priced", "edition", "color"],
  list: ["edition", "color"],
  collection: ["hidePin", "locked", "missing", "edition", "color"],
  trades: [],
  progress: ["edition"],
  stats: ["edition"],
} as const satisfies Record<string, readonly LongTailField[]>;

export function longTailCount(filters: FilterSearch, fields: readonly LongTailField[]): number {
  const set = (field: LongTailField, on: boolean) => Number(fields.includes(field) && on);
  return (
    set("hidePin", filters.hidePin === true) +
    set("locked", filters.locked !== undefined) +
    set("missing", filters.missing === true || filters.unowned === true) +
    set("priced", filters.priced === true) +
    set("edition", (filters.edition?.length ?? 0) > 0) +
    set("color", filters.color !== undefined)
  );
}
