import type { ValidObjekt } from "@repo/lib/types/objekt";
import type { ReactNode } from "react";

import { ObjektArtwork } from "@/features/objekt/objekt-artwork";
import { VersionChip } from "@/features/objekt/reprint-chip";
import { cn } from "@/lib/utils";

import type { RuleFaceText } from "./rule-face-text";

const BEHIND = ["", "opacity-70", "opacity-45"];

export function RuleFace({
  text,
  samples,
  chip,
  details,
  frontClassName,
}: {
  text: RuleFaceText;
  samples: readonly (ValidObjekt | undefined)[];
  chip?: ReactNode;
  details?: string;
  frontClassName?: string;
}) {
  const cards = samples.length > 0 ? samples : [undefined];
  return (
    <span className="flex min-w-0 items-center gap-2.5 text-start">
      <span aria-hidden className="isolate flex shrink-0">
        {cards.map((objekt, i) => (
          <span
            key={objekt?.slug ?? `empty-${i}`}
            className={cn("@container w-10", i > 0 && "-ms-8")}
            style={{ zIndex: cards.length - i }}
          >
            <span
              className={cn(
                "bg-background ring-background rounded-photocard block ring-[1.5px]",
                i === 0 && frontClassName,
              )}
            >
              <span
                className={cn(
                  "bg-muted aspect-photocard rounded-photocard relative block overflow-hidden",
                  BEHIND[i],
                )}
              >
                {objekt ? <ObjektArtwork objekt={objekt} /> : null}
              </span>
            </span>
          </span>
        ))}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-medium">
          <span className="min-w-0 text-pretty wrap-anywhere">{text.name}</span>
          <VersionChip version={text.version} />
          {chip}
        </span>
        <span className="text-muted-foreground text-xs text-pretty wrap-anywhere">
          {text.about ? `${text.about} · ` : null}
          <span
            className={cn(
              "whitespace-nowrap",
              text.countIsViewers && "text-foreground font-medium",
            )}
          >
            {text.count}
          </span>
          {text.prio ? ` · ${text.prio}` : null}
        </span>
        {details ? (
          <span className="text-muted-foreground text-xs text-pretty wrap-anywhere">{details}</span>
        ) : null}
      </span>
    </span>
  );
}
