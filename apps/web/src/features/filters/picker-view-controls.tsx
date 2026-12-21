import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

import { PickerSwitch } from "./picker-switch";
import { SingleSelect } from "./single-select";

export function PickerViewControls({ defaultSortLabel }: { defaultSortLabel: string }) {
  const sort = useSettings((s) => s.offerPickerSort);
  const hideUntransferable = useSettings((s) => s.offerPickerHideUntransferable);
  const set = useSettings((s) => s.set);
  return (
    <>
      <SingleSelect
        label={m.filter_sort_by_label()}
        options={[
          { value: "default", label: defaultSortLabel },
          { value: "collectionNo", label: m.filter_sort_by_collection_no_label() },
        ]}
        value={sort}
        defaultValue="default"
        showValue
        onChange={(offerPickerSort) => set({ offerPickerSort })}
      />
      <PickerSwitch
        checked={hideUntransferable}
        onChange={(offerPickerHideUntransferable) => set({ offerPickerHideUntransferable })}
        label={m.offer_picker_hide_untransferable()}
      />
    </>
  );
}
