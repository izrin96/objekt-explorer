import { useSettings } from "@/stores/settings";

import type { PickerView } from "./picker-view";

export function usePickerView(onlyExtras = false): PickerView {
  const sort = useSettings((s) => s.offerPickerSort);
  const hideUntransferable = useSettings((s) => s.offerPickerHideUntransferable);
  return { sort, hideUntransferable, onlyExtras };
}

export const turnOffHide = () =>
  useSettings.getState().set({ offerPickerHideUntransferable: false });
