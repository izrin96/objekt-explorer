import type { ReactNode } from "react";

import { SetFace } from "@/features/list/set-face";
import { itemLabel, itemName } from "@/features/offers/format";
import type { Collections, OfferPick } from "@/features/offers/pick";
import { countOf } from "@/features/offers/quantity";
import { setObjekts } from "@/features/offers/set-view";
import { joinList } from "@/lib/text";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

export function SetCard({
  label,
  picks,
  collections,
  problem,
  slot,
}: {
  label: string;
  picks: readonly OfferPick[];
  collections: Collections;
  problem: string | null;
  slot: ReactNode;
}) {
  const members = picks.flatMap((pick) => Array.from({ length: countOf(pick) }, () => pick));
  const asked = picks.find((pick) => pick.asked);
  return (
    <div
      className={cn(
        "flex min-w-0 items-start gap-2 rounded-lg border p-2",
        problem && "ring-destructive/50 ring-2",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {/* The face names every objekt for a screen reader, which the line below does for everyone. */}
        <div aria-hidden>
          <SetFace label={label} objekts={setObjekts(members, collections)} />
        </div>
        <span className="sr-only">{label}</span>
        <p className="text-muted-foreground text-xs text-pretty wrap-anywhere">
          {joinList(
            members.map((pick) => itemLabel(pick, collections)),
            "compact",
          )}
        </p>
        {problem ? (
          <p className="text-destructive-foreground text-xs text-pretty">{problem}</p>
        ) : null}
        {asked ? (
          <p className="text-xs text-pretty">
            {m.offer_set_only({ name: itemName(asked, collections) })}
          </p>
        ) : null}
      </div>
      {slot}
    </div>
  );
}
