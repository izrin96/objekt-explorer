import { type Icon, WarningIcon } from "@phosphor-icons/react";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import type { MouseEvent, ReactNode } from "react";

import { getCollectionShortNo } from "@/features/objekt/objekt-utils";
import { TONE_INK, type Tone } from "@/lib/tone";
import { cn } from "@/lib/utils";

import { OfferThumb } from "./offer-item";

export type TileMark = { tone: Tone; icon: Icon; label: string };

export type TileNote = {
  text: string;
  warning?: boolean;
  price?: boolean;
};

const NO_NOTES: TileNote[] = [];

type Props = {
  slug: string;
  collection: ValidObjekt | undefined;
  serial: ReactNode;
  label: string;
  mark?: TileMark;
  warning?: boolean;
  times?: number;
  dim?: boolean;
  problem?: string | null;
  notes?: TileNote[];
  badge?: ReactNode;
  slot?: ReactNode;
  compact?: boolean;
  onOpen?: (objekt: ValidObjekt) => void;
  onPress?: (event: MouseEvent<HTMLButtonElement>) => void;
  pressed?: boolean;
  className?: string;
};

export function ObjektTile({
  slug,
  collection,
  serial,
  label,
  mark,
  warning = false,
  times,
  dim = false,
  problem,
  notes = NO_NOTES,
  badge,
  slot,
  compact = false,
  onOpen,
  onPress,
  pressed,
  className,
}: Props) {
  const body = (
    <>
      <span className="relative block">
        <OfferThumb
          slug={slug}
          collection={collection}
          onOpen={onPress ? undefined : onOpen}
          description={onPress ? undefined : label}
          className={cn("w-full", dim && "opacity-55", mark && "[--reprint-top:--spacing(6.5)]")}
        />
        {mark ? (
          <span
            aria-hidden
            className={cn(
              "bg-background absolute start-1 top-1 grid size-5 place-items-center rounded-full shadow-xs",
              TONE_INK[mark.tone],
            )}
          >
            <mark.icon weight="bold" className="size-3" />
          </span>
        ) : null}
        {warning ? (
          <span
            aria-hidden
            className="bg-background text-warning-foreground absolute end-1 top-1 grid size-5 place-items-center rounded-full shadow-xs"
          >
            <WarningIcon weight="fill" className="size-3" />
          </span>
        ) : null}
        {times && times > 1 ? (
          <span
            aria-hidden
            className="bg-foreground text-background absolute start-1 bottom-1 rounded-sm px-1 text-xs leading-4 font-semibold"
          >
            ×{times}
          </span>
        ) : null}
      </span>
      <span className={cn("flex min-w-0 flex-col text-start", compact && "hidden")}>
        <span className="truncate text-xs font-medium">{collection?.member ?? slug}</span>
        <span className="text-muted-foreground flex min-w-0 flex-wrap gap-x-1 font-mono text-xs">
          <span className="max-w-full truncate">
            {collection ? getCollectionShortNo(collection) : null}
          </span>
          <span className="max-w-full truncate">{serial}</span>
        </span>
        {problem ? (
          <span className="text-destructive-foreground text-xs text-pretty">{problem}</span>
        ) : null}
        {notes.map((note) => (
          <span
            key={note.text}
            className={cn(
              "text-xs text-pretty",
              note.warning
                ? "text-warning-foreground"
                : note.price
                  ? "text-foreground"
                  : "text-muted-foreground",
            )}
          >
            {note.text}
          </span>
        ))}
        {badge != null ? <span className="mt-0.5 flex">{badge}</span> : null}
      </span>
    </>
  );

  const frame = cn(
    "relative flex min-w-0 flex-col gap-1.5 rounded-lg",
    !compact && "p-1",
    problem && "ring-destructive/50 ring-2",
    className,
  );

  if (onPress) {
    return (
      <button
        type="button"
        aria-pressed={pressed}
        aria-label={label}
        title={label}
        onClick={onPress}
        className={cn(
          frame,
          "hover:bg-accent/60 focus-visible:ring-ring outline-none focus-visible:ring-2",
          pressed && "bg-accent ring-foreground/30 ring-2",
        )}
      >
        {body}
      </button>
    );
  }

  return (
    <figure title={label} className={cn(frame, "m-0")}>
      {body}
      {slot ? <span className="absolute end-1.5 top-1.5 z-10">{slot}</span> : null}
    </figure>
  );
}
