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
import { SetFace, SetName } from "@/features/list/set-face";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { nearRingText } from "@/lib/near-text";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { moreSetsText, type SetTileView } from "./set-tiles";
import { NEAR_RING, RING, SlugTile, TILE } from "./thumb-grid";

export type SetActions = (
  setId: number,
  from: { close: () => void; tile: HTMLElement | null },
) => ReactNode;

type TileProps = {
  onOpen?: (objekt: ValidObjekt, set: SetTileView) => void;
  onRest?: (from: HTMLElement | null) => void;
  actions?: SetActions;
};

export function SetTiles({
  sets,
  more = 0,
  onMore,
  ...tile
}: TileProps & {
  sets: readonly SetTileView[];
  more?: number;
  onMore?: (from: HTMLElement) => void;
}) {
  return (
    <ul
      className={cn(
        "-mx-1 -mt-1 grid gap-x-4 gap-y-2 p-1",
        sets.length > 1 && "grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))]",
      )}
    >
      {sets.map((set) => (
        <li key={set.id} className="flex min-w-0">
          <SetTile set={set} {...tile} />
        </li>
      ))}
      {more > 0 ? (
        <li className="flex min-w-0 items-center">
          <button
            type="button"
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring cursor-pointer rounded-sm px-1 text-xs underline-offset-2 outline-none hover:underline focus-visible:ring-2"
            onClick={(event) => onMore?.(event.currentTarget)}
          >
            {moreSetsText(more)}
          </button>
        </li>
      ) : null}
    </ul>
  );
}

function SetTile({ set, onOpen, onRest, actions }: TileProps & { set: SetTileView }) {
  const [open, setOpen] = useState(false);
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const description = set.ringed
    ? m.trade_match_ring()
    : set.near
      ? nearRingText(set.near, 1)
      : undefined;
  const ring = set.ringed ? RING : set.near ? NEAR_RING : undefined;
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
        <ul className="mt-2 grid grid-cols-6 gap-1.5">
          {set.objekts.map(({ slug, objekt }, index) => {
            const marked = index < set.matched;
            return (
              <li key={`${slug}-${index}`} className="@container">
                {objekt ? (
                  <ObjektCard
                    objekt={objekt}
                    image="thumbnail"
                    hideLabel
                    onOpen={onOpen && ((opened) => onOpen(opened, set))}
                    imageClassName={marked ? ring : undefined}
                    description={marked ? description : undefined}
                  />
                ) : (
                  <SlugTile className={cn("text-xxs p-0.5", marked && ring)}>
                    {slug}
                    {marked && description ? <span className="sr-only">{description}</span> : null}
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
