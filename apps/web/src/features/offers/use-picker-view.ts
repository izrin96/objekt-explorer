import { useSettings } from "@/stores/settings";

import type { PickerView } from "./picker-view";

export function usePickerView(): PickerView {
  const sort = useSettings((s) => s.offerPickerSort);
  const hideUntransferable = useSettings((s) => s.offerPickerHideUntransferable);
  return { sort, hideUntransferable };
}

export const turnOffHide = () =>
  useSettings.getState().set({ offerPickerHideUntransferable: false });
