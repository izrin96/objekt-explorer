import type { ValidObjekt } from "@repo/lib/types/objekt";

import { collectionName } from "@/features/objekt/collection-name";
import { ObjektArtwork } from "@/features/objekt/objekt-artwork";
import { isObjektOwned } from "@/features/objekt/objekt-utils";
import { joinList } from "@/lib/text";
import { cn } from "@/lib/utils";

const BEHIND = ["", "opacity-80", "opacity-60", "opacity-45"];

function nameOf(objekt: ValidObjekt) {
  const name = collectionName(objekt.slug, objekt);
  return isObjektOwned(objekt) ? `${name} #${objekt.serial}` : name;
}

/**
 * A set as one thing: up to four of its objekts, overlapped, beside its label. Its text names every
 * objekt, so a control around it needs no name of its own.
 */
export function SetFace({
  label,
  objekts,
  names = objekts.map(nameOf),
  className,
}: {
  label: string;
  objekts: readonly ValidObjekt[];
  names?: string[];
  className?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5 text-start", className)}>
      <span aria-hidden className="isolate flex shrink-0">
        {objekts.slice(0, BEHIND.length).map((objekt, i) => (
          <span
            // a post can list one collection twice in a set
            key={`${objekt.id}-${i}`}
            className={cn("@container w-10", i > 0 && "-ms-8")}
            style={{ zIndex: BEHIND.length - i }}
          >
            <span className="bg-background ring-background rounded-photocard block ring-[1.5px]">
              <span
                className={cn(
                  "bg-muted aspect-photocard rounded-photocard relative block overflow-hidden",
                  BEHIND[i],
                )}
              >
                <ObjektArtwork objekt={objekt} />
              </span>
            </span>
          </span>
        ))}
      </span>
      <span className="min-w-0 text-sm font-medium text-pretty wrap-anywhere">{label}</span>
      <span className="sr-only">{joinList(names, "compact")}</span>
    </span>
  );
}
