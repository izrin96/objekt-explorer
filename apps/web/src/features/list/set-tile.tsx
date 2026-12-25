import { ProhibitIcon } from "@phosphor-icons/react";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useState } from "react";

import { MoreCount } from "@/components/shared/more-count";
import {
  Popover,
  PopoverDescription,
  PopoverPopup,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { NEAR_RING, RING, SlugTile, TILE } from "@/features/objekt/thumb-grid";
import { nearRingText } from "@/lib/near-text";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { SetFace, SetName } from "./set-face";
import type { SetTileView } from "./set-tile-view";

export type SetActions = (
  setId: number,
  from: { close: () => void; tile: HTMLElement | null },
) => ReactNode;

export type SetTileProps = {
  onOpen?: (objekt: ValidObjekt, set: SetTileView) => void;
  onRest?: (from: HTMLElement | null) => void;
  actions?: SetActions;
};

/** A set as one tile, which opens to its objekts. */
export function SetTile({ set, onOpen, onRest, actions }: SetTileProps & { set: SetTileView }) {
  const [open, setOpen] = useState(false);
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const description = set.ringed
    ? m.trade_match_ring()
    : set.near
      ? nearRingText(set.near, 1)
      : undefined;
  const markText = description ?? m.trade_match_ring();
  const markRing = !set.ringed && set.near ? NEAR_RING : RING;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        ref={setTrigger}
        data-entry-thumb={`set-${set.id}`}
        className={cn(
          "hover:bg-accent/50 focus-visible:ring-ring flex w-full min-w-0 cursor-pointer items-center gap-2 rounded-lg p-1 outline-none focus-visible:ring-2",
          set.ringed && "outline-foreground outline-2 outline-offset-1 outline-solid",
          !set.ringed &&
            set.near &&
            "outline-muted-foreground outline-2 outline-offset-1 outline-dashed",
        )}
      >
        <SetFace
          name={set.name}
          label={set.label}
          objekts={set.objekts.flatMap((entry) => entry.objekt ?? [])}
        />
        {description ? <span className="sr-only">{description}</span> : null}
      </PopoverTrigger>
      <PopoverPopup className="w-72">
        <PopoverTitle className="flex flex-col gap-1 text-sm">
          <span className="leading-snug text-pretty wrap-anywhere">
            <SetName>{set.name}</SetName>
          </span>
          <span className="text-muted-foreground text-xs font-normal">{set.label}</span>
        </PopoverTitle>
        <PopoverDescription className="mt-1 text-xs text-pretty">
          {m.list_set_desc()}
        </PopoverDescription>
        {set.notes && set.notes.length > 0 ? (
          <ul className="mt-2 flex flex-col gap-1 text-xs">
            {set.notes.map((note) => (
              <li key={note} className="wrap-anywhere whitespace-pre-line">
                <span className="text-muted-foreground">{m.objekt_note()}: </span>
                {note}
              </li>
            ))}
          </ul>
        ) : null}
        <ul className="mt-2 grid grid-cols-6 gap-1.5">
          {set.objekts.map(({ slug, objekt, gone }, index) => {
            const marked = index < set.matched;
            return (
              <li
                key={`${slug}-${index}`}
                className="@container"
                title={gone ? m.list_set_gone_mark() : undefined}
              >
                {objekt ? (
                  <ObjektCard
                    objekt={objekt}
                    image="thumbnail"
                    hideLabel
                    onOpen={onOpen && ((opened) => onOpen(opened, set))}
                    imageClassName={marked ? markRing : undefined}
                    description={gone ? m.list_set_gone_mark() : marked ? markText : undefined}
                    faded={gone}
                    cornerBadge={
                      gone ? (
                        <ProhibitIcon
                          aria-hidden
                          weight="bold"
                          className="text-destructive-foreground pointer-events-none absolute inset-0 m-auto size-5"
                        />
                      ) : undefined
                    }
                  />
                ) : (
                  <SlugTile className={cn("text-xxs p-0.5", marked && markRing)}>
                    {slug}
                    {marked ? <span className="sr-only">{markText}</span> : null}
                  </SlugTile>
                )}
              </li>
            );
          })}
          {set.rest > 0 ? (
            <li className="@container">
              <button
                type="button"
                className={cn(
                  TILE,
                  "hover:text-foreground focus-visible:ring-ring w-full cursor-pointer text-xs outline-none focus-visible:ring-2",
                )}
                onClick={() => {
                  setOpen(false);
                  onRest?.(trigger);
                }}
              >
                <MoreCount count={set.rest} />
              </button>
            </li>
          ) : null}
        </ul>
        {actions ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {actions(set.id, { close: () => setOpen(false), tile: trigger })}
          </div>
        ) : null}
      </PopoverPopup>
    </Popover>
  );
}
