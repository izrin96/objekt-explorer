import type { ValidObjekt } from "@repo/lib/types/objekt";

import { copyName } from "@/features/objekt/collection-name";
import { ObjektArtwork } from "@/features/objekt/objekt-artwork";
import { allReprints } from "@/features/objekt/reprint";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { ReprintRim } from "@/features/objekt/reprint-glow";
import { joinList } from "@/lib/text";
import { cn } from "@/lib/utils";

const BEHIND = ["", "opacity-80", "opacity-60", "opacity-45"];

export function SetName({ children }: { children: string }) {
  return children.split(/(\S+–\S+)/).map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

export function SetFace({
  name,
  label,
  objekts,
  names = objekts.map(copyName),
  dimmed,
  rest = 0,
  className,
}: {
  name: string;
  label: string;
  objekts: readonly ValidObjekt[];
  names?: string[];
  dimmed?: ReadonlySet<string>;
  rest?: number;
  className?: string;
}) {
  const reprint = rest === 0 && allReprints(objekts);
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5 text-start", className)}>
      <span aria-hidden className="isolate flex shrink-0">
        {objekts.slice(0, BEHIND.length).map((objekt, i) => (
          <span
            key={`${objekt.id}-${i}`}
            className={cn("@container w-10", i > 0 && "-ms-8")}
            style={{ zIndex: BEHIND.length - i }}
          >
            <span className="bg-background ring-background rounded-photocard block ring-[1.5px]">
              <span
                className={cn(
                  "bg-muted aspect-photocard rounded-photocard relative block overflow-hidden",
                  dimmed?.has(objekt.id) ? "opacity-25 grayscale" : BEHIND[i],
                )}
              >
                <ObjektArtwork objekt={objekt} />
                {reprint ? <ReprintRim /> : null}
                {i === 0 && reprint ? (
                  <ReprintChip decorative className="absolute start-0.5 top-0.5 shadow-xs" />
                ) : null}
              </span>
            </span>
          </span>
        ))}
      </span>
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium text-pretty wrap-anywhere">
          <SetName>{name}</SetName>
        </span>
        <span className="text-muted-foreground text-xs text-pretty">{label}</span>
      </span>
      <span className="sr-only">{joinList(names, "compact")}</span>
    </span>
  );
}
