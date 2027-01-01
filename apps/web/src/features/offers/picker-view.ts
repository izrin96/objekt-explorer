import type { PickerNarrowing, PickerSort } from "@repo/api/schemas/offer";

import { type PickerFacetFilters, pickerFiltered } from "@/features/filters/picker-filters";

export type PickerView = { sort: PickerSort; hideUntransferable: boolean; onlyExtras: boolean };

export const viewInput = (
  view: PickerView,
): Pick<PickerNarrowing, "sort" | "transferableOnly" | "extrasOnly"> => ({
  ...(view.sort !== "default" && { sort: view.sort }),
  ...(view.hideUntransferable && { transferableOnly: true }),
  ...(view.onlyExtras && { extrasOnly: true }),
});

export const viewActiveCount = (view: PickerView) =>
  Number(view.hideUntransferable) + Number(view.onlyExtras);

export type EmptyReason = "extras" | "filtered" | "match" | "hide" | "plain";

export function emptyReason(
  filters: PickerFacetFilters & { matchOnly: boolean },
  view: PickerView,
  matchLocked: boolean,
): { reason: EmptyReason; turnOff: boolean } {
  if (view.onlyExtras) return { reason: "extras", turnOff: true };
  const hide = view.hideUntransferable;
  if (pickerFiltered(filters)) return { reason: "filtered", turnOff: false };
  if (filters.matchOnly && !hide) return { reason: "match", turnOff: !matchLocked };
  if (hide && !filters.matchOnly) return { reason: "hide", turnOff: true };
  if (hide) return { reason: "filtered", turnOff: false };
  return { reason: "plain", turnOff: false };
}

/**
 * "By name" keeps its title with nothing above it or below it yet, so no heading appears late and
 * moves the tiles.
 */
export function pickerSections<T extends { collectionSlug: string }>({
  items,
  suggested,
  byRule,
  titles,
  match,
}: {
  items: T[];
  suggested: T[];
  byRule: ReadonlySet<string> | undefined;
  titles: { suggested?: string; all?: string; byName: string; byRule: string };
  match: ((item: T) => boolean) | null;
}): { title: string | null; items: T[] }[] {
  const found = (list: T[]) => (match ? list.filter(match) : list);
  const top = { title: titles.suggested ?? null, items: found(suggested) };
  const rest = found(items);
  if (!byRule) {
    return [top, { title: top.items.length > 0 ? (titles.all ?? null) : null, items: rest }];
  }
  return [
    top,
    { title: titles.byName, items: rest.filter((item) => !byRule.has(item.collectionSlug)) },
    { title: titles.byRule, items: rest.filter((item) => byRule.has(item.collectionSlug)) },
  ];
}
