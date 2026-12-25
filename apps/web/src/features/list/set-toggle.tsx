import { CheckIcon } from "@phosphor-icons/react";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useId } from "react";

import { cn } from "@/lib/utils";

import { SetFace } from "./set-face";

export const SET_TOGGLES = "grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-1";

/** A list item with one set. The padding keeps a ring inside: content-visibility clips what it draws. */
export const SET_ITEM =
  "min-w-0 p-0.5 [contain-intrinsic-size:auto_5.5rem] [content-visibility:auto]";

/** A set's tile while objekts are being picked: it takes the whole set, or takes it out. */
export function SetToggle({
  name,
  label,
  objekts,
  names,
  pressed,
  reason = null,
  onToggle,
}: {
  name: string;
  label: string;
  objekts: readonly ValidObjekt[];
  names?: string[];
  pressed: boolean;
  /** why it can't be taken */
  reason?: string | null;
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
