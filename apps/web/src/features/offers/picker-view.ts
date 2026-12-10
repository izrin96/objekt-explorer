import type { PickerNarrowing, PickerSort } from "@repo/api/schemas/offer";

import { type PickerFacetFilters, pickerFiltered } from "@/features/filters/picker-filters";

export type PickerView = { sort: PickerSort; hideUntransferable: boolean };

export const viewInput = (
  view: PickerView,
): Pick<PickerNarrowing, "sort" | "transferableOnly"> => ({
  ...(view.sort !== "default" && { sort: view.sort }),
  ...(view.hideUntransferable && { transferableOnly: true }),
});

export const viewActiveCount = (view: PickerView) => (view.hideUntransferable ? 1 : 0);

export type EmptyReason = "filtered" | "match" | "hide" | "plain";

export function emptyReason(
  filters: PickerFacetFilters & { matchOnly: boolean },
  view: PickerView,
  matchLocked: boolean,
): { reason: EmptyReason; turnOff: boolean } {
  const hide = view.hideUntransferable;
  if (pickerFiltered(filters)) return { reason: "filtered", turnOff: false };
  if (filters.matchOnly && !hide) return { reason: "match", turnOff: !matchLocked };
  if (hide && !filters.matchOnly) return { reason: "hide", turnOff: true };
  if (hide) return { reason: "filtered", turnOff: false };
  return { reason: "plain", turnOff: false };
}
