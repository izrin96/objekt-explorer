import type { ObjektVersion } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";

import { ObjektCard } from "@/features/objekt/objekt-card";
import { cn } from "@/lib/utils";

export function OfferThumb({
  slug,
  collection,
  onOpen,
  description,
  version,
  className,
}: {
  slug: string;
  collection: ValidObjekt | undefined;
  onOpen?: (objekt: ValidObjekt) => void;
  description?: string;
  version?: ObjektVersion | null;
  className?: string;
}) {
  return (
    <div className={cn("@container shrink-0", className)}>
      {collection ? (
        <ObjektCard
          objekt={collection}
          image="thumbnail"
          hideLabel
          hideSerial
          onOpen={onOpen}
          description={description}
          version={version}
          reprintDecorative={description !== undefined}
        />
      ) : (
        <div className="bg-muted text-muted-foreground rounded-photocard aspect-photocard grid place-items-center p-0.5 text-center font-mono text-[8cqi] leading-tight break-all">
          {slug}
          {description !== undefined ? <span className="sr-only">{description}</span> : null}
        </div>
      )}
    </div>
  );
}
