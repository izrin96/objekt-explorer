import type { ValidObjekt } from "@repo/lib/types/objekt";
import type { ReactNode } from "react";

import { ObjektCard } from "@/features/objekt/objekt-card";
import { SelectedMark } from "@/features/objekt/selected-mark";
import { activateOnKey } from "@/lib/a11y";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { tickedName } from "./ticked-name";

const noop = () => {};

export function TickTile({
  objekt,
  ticked,
  onToggle,
  overlay,
  caption,
  showLabel,
  title,
  untransferable = false,
}: {
  objekt: ValidObjekt;
  ticked: boolean;
  onToggle: () => void;
  overlay?: ReactNode;
  caption?: ReactNode;
  showLabel?: boolean;
  title?: string;
  untransferable?: boolean;
}) {
  // not a `<button>`: WebKit collapses the card's `aspect-ratio` box inside one
  const tile = (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={ticked}
      aria-disabled={untransferable || undefined}
      aria-label={
        untransferable
          ? `${tickedName(objekt)}, ${m.offer_flag_not_transferable()}`
          : tickedName(objekt)
      }
      title={title}
      onClick={untransferable ? undefined : onToggle}
      onKeyDown={(event) => activateOnKey(event, untransferable ? noop : onToggle)}
      className={cn(
        "focus-visible:ring-ring @container relative rounded-md outline-none focus-visible:ring-2",
        untransferable ? "cursor-not-allowed" : "cursor-pointer",
      )}
    >
      <ObjektCard
        objekt={objekt}
        image="thumbnail"
        cornerBadge={overlay}
        untransferable={untransferable}
        hideLabel={showLabel ? false : undefined}
      />
      {ticked ? <SelectedMark /> : null}
    </div>
  );
  if (caption == null) return tile;
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      {tile}
      {caption}
    </div>
  );
}
