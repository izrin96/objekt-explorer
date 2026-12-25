import type { ListPrices } from "@repo/api/schemas/asking-total";
import { OFFER_SIDE_LIMIT, type PartnerSet } from "@repo/api/schemas/offer";
import { use } from "react";

import { SET_ITEM, SET_TOGGLES, SetToggle } from "@/features/list/set-toggle";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { itemLabel } from "./format";
import type { Collections } from "./pick";
import { PickerSelectionContext } from "./picker-selection";
import { addSet, setPicked } from "./set-picks";
import { partnerSetLabel, partnerSetName, setObjekts, itemsInNameOrder } from "./set-view";

export function PickerSetTiles({
  sets,
  collections,
  prices,
  wantedFirst,
}: {
  sets: readonly PartnerSet[];
  collections: Collections;
  prices: ListPrices | undefined;
  wantedFirst?: ReadonlySet<string>;
}) {
  const selection = use(PickerSelectionContext);
  if (!selection) throw new Error("PickerSetTiles must be used within PickerSelectionContext");
  const picks = [...selection.selection.values()];
  return (
    <ul role="presentation" className={cn(SET_TOGGLES, "pb-3")}>
      {sets.map((set) => {
        const items = itemsInNameOrder(set.items, wantedFirst);
        const pressed = setPicked(picks, set);
        const reason = !set.open
          ? m.offer_flag_reserved()
          : !pressed && addSet(picks, set, OFFER_SIDE_LIMIT, selection.live) === null
            ? m.offer_set_no_room({ count: formatCount(set.size) })
            : null;
        return (
          <li key={set.id} role="presentation" className={SET_ITEM}>
            <SetToggle
              name={partnerSetName(set, collections)}
              label={partnerSetLabel(set, prices)}
              objekts={setObjekts(items, collections)}
              names={items.map((item) => itemLabel(item, collections))}
              pressed={pressed}
              reason={reason}
              onToggle={() => selection.onToggleSet(set, collections)}
            />
          </li>
        );
      })}
    </ul>
  );
}
