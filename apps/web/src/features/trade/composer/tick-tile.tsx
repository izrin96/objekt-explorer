import type { ObjektVersion } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import type { ReactNode } from "react";

import { copyName } from "@/features/objekt/collection-name";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { SelectedMark } from "@/features/objekt/selected-mark";
import { activateOnKey } from "@/lib/a11y";
import { cn } from "@/lib/utils";

const noop = () => {};

export function TickTile({
  objekt,
  ticked,
  onToggle,
  overlay,
  caption,
  showLabel,
  title,
  label,
  mark,
  qty,
  version,
  dialog = false,
  disabled = false,
}: {
  objekt: ValidObjekt;
  ticked: boolean;
  onToggle: (tile: HTMLElement) => void;
  overlay?: ReactNode;
  caption?: ReactNode;
  showLabel?: boolean;
  title?: string;
  label?: string;
  mark?: number;
  qty?: number;
  version?: ObjektVersion;
  dialog?: boolean;
  disabled?: boolean;
}) {
  // not a `<button>`: WebKit collapses the card's `aspect-ratio` box inside one
  const tile = (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={dialog ? undefined : ticked}
      aria-haspopup={dialog ? "dialog" : undefined}
      aria-disabled={disabled || undefined}
      aria-label={label ?? copyName(objekt)}
      title={title}
      onClick={disabled ? undefined : (event) => onToggle(event.currentTarget)}
      onKeyDown={(event) =>
        activateOnKey(event, disabled ? noop : () => onToggle(event.currentTarget))
      }
      className={cn(
        "focus-visible:ring-ring @container relative rounded-md outline-none focus-visible:ring-2",
        disabled ? "cursor-not-allowed" : "cursor-pointer",
      )}
    >
      <ObjektCard
        objekt={objekt}
        image="thumbnail"
        qty={qty}
        version={version}
        cornerBadge={overlay}
        hideLabel={showLabel ? false : undefined}
      />
      {ticked ? <SelectedMark count={mark} /> : null}
    </div>
  );
  if (caption == null) return tile;
  return (
    <div className="@container flex min-w-0 flex-col gap-1">
      {tile}
      {caption}
    </div>
  );
}
