import { SetTile, type SetTileProps } from "@/features/list/set-tile";
import type { SetTileView } from "@/features/list/set-tile-view";
import { cn } from "@/lib/utils";

import { moreSetsText } from "./set-tiles";

export function SetTiles({
  sets,
  more = 0,
  onMore,
  ...tile
}: SetTileProps & {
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
