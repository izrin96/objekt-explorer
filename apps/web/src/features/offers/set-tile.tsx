import { CheckIcon } from "@phosphor-icons/react";
import type { ListPrices } from "@repo/api/schemas/asking-total";
import { OFFER_SIDE_LIMIT, type PartnerSet } from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { use, useId } from "react";

import { SetFace } from "@/features/list/set-face";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { itemLabel } from "./format";
import type { Collections } from "./pick";
import { PickerSelectionContext } from "./picker-selection";
import { addSet, holdsSet } from "./set-picks";
import { partnerSetLabel, partnerSetName, setObjekts, tileItems } from "./set-view";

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
    <ul
      role="presentation"
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-1 pb-3"
    >
      {sets.map((set) => {
        const items = tileItems(set.items, wantedFirst);
        const pressed = holdsSet(picks, set.id);
        const reason = !set.open
          ? m.offer_flag_reserved()
          : !pressed && addSet(picks, set, OFFER_SIDE_LIMIT) === null
            ? m.offer_set_no_room({ count: formatCount(set.size) })
            : null;
        return (
          // The padding keeps the ring inside: content-visibility clips what it draws.
          <li
            key={set.id}
            role="presentation"
            className="min-w-0 p-0.5 [contain-intrinsic-size:auto_5.5rem] [content-visibility:auto]"
          >
            <SetTile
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

function SetTile({
  name,
  label,
  objekts,
  names,
  pressed,
  reason,
  onToggle,
}: {
  name: string;
  label: string;
  objekts: readonly ValidObjekt[];
  names: string[];
  pressed: boolean;
  reason: string | null;
  onToggle: () => void;
}) {
  const reasonId = useId();
  const disabled = reason !== null && !pressed;
  return (
    <div className="flex h-full flex-col gap-1">
      <button
        type="button"
        aria-pressed={pressed}
        aria-disabled={disabled || undefined}
        aria-describedby={reason ? reasonId : undefined}
        onClick={() => {
          if (!disabled) onToggle();
        }}
        className={cn(
          "hover:bg-accent/60 focus-visible:ring-ring flex w-full min-w-0 flex-1 items-center gap-2 rounded-lg border p-2 outline-none focus-visible:ring-2 aria-disabled:cursor-not-allowed aria-disabled:hover:bg-transparent",
          pressed && "bg-accent border-foreground",
        )}
      >
        <SetFace
          name={name}
          label={label}
          objekts={objekts}
          names={names}
          className={cn("flex-1", disabled && "opacity-64")}
        />
        {pressed ? (
          <span
            aria-hidden
            className="bg-foreground text-background grid size-5 shrink-0 place-items-center rounded-full"
          >
            <CheckIcon weight="bold" className="size-3" />
          </span>
        ) : null}
      </button>
      {reason ? (
        <p id={reasonId} className="text-destructive-foreground px-2 text-xs text-pretty">
          {reason}
        </p>
      ) : null}
    </div>
  );
}
