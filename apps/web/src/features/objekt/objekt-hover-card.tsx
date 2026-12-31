import type { OwnedObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { CursorCard } from "@/components/shared/cursor-card";
import { cursorCardDelays } from "@/components/shared/cursor-card-delays";
import { TooltipPrimitive } from "@/components/ui/tooltip";

import { ObjektArtwork } from "./objekt-artwork";
import { getCollectionShortNo } from "./objekt-utils";
import { isReprint } from "./reprint";
import { ReprintChip } from "./reprint-chip";
import { thumbnailProps } from "./thumbnail-props";

const OBJEKT_CARD_ENABLED = false;

const objektCardHandle = TooltipPrimitive.createHandle<OwnedObjekt>();

export function ObjektNameButton({
  objekt,
  onOpen,
  srPrefix,
}: {
  objekt: OwnedObjekt;
  onOpen: (objekt: ValidObjekt) => void;
  srPrefix?: string;
}) {
  return (
    <TooltipPrimitive.Trigger
      handle={objektCardHandle}
      payload={objekt}
      disabled={!OBJEKT_CARD_ENABLED}
      {...cursorCardDelays}
      render={
        <button
          type="button"
          onClick={() => onOpen(objekt)}
          className="focus-visible:ring-ring flex min-w-0 cursor-pointer items-center gap-2.5 self-stretch rounded-sm text-left outline-none focus-visible:ring-2"
        />
      }
    >
      {srPrefix !== undefined && <span className="sr-only">{srPrefix} </span>}
      <img
        {...thumbnailProps(objekt.thumbnailImage)}
        alt=""
        decoding="async"
        className="bg-secondary h-7 w-4.5 shrink-0 rounded-[3px] object-cover"
      />
      <ObjektName objekt={objekt} className="truncate" />
      {isReprint(objekt) ? <ReprintChip className="-ms-1" /> : null}
    </TooltipPrimitive.Trigger>
  );
}

function ObjektName({ objekt, className }: { objekt: OwnedObjekt; className?: string }) {
  return (
    <span className={className}>
      {objekt.member}{" "}
      <span className="text-xs">
        {getCollectionShortNo(objekt)} <b className="font-mono font-semibold">#{objekt.serial}</b>
      </span>
    </span>
  );
}

export function ObjektHoverCard() {
  if (!OBJEKT_CARD_ENABLED) return null;

  return (
    <CursorCard handle={objektCardHandle} className="w-36 p-1.5">
      {(objekt) => (
        <div key={objekt.id} className="flex flex-col gap-1.5">
          <div className="@container">
            <div className="rounded-photocard bg-secondary aspect-photocard relative overflow-hidden">
              <ObjektArtwork objekt={objekt} />
            </div>
          </div>
          <ObjektName objekt={objekt} className="px-0.5 text-xs leading-snug" />
        </div>
      )}
    </CursorCard>
  );
}
