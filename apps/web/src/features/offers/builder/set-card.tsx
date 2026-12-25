import type { ReactNode } from "react";

import { SetFace } from "@/features/list/set-face";
import { itemLabel, itemName } from "@/features/offers/format";
import type { Collections, OfferPick } from "@/features/offers/pick";
import { countOf } from "@/features/offers/quantity";
import { itemsInNameOrder, setObjekts } from "@/features/offers/set-view";
import { joinList } from "@/lib/text";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

export function SetCard({
  name,
  label,
  picks,
  collections,
  problem,
  slot,
}: {
  name: string;
  label: string;
  picks: readonly OfferPick[];
  collections: Collections;
  problem: string | null;
  slot: ReactNode;
}) {
  const members = itemsInNameOrder(
    picks.flatMap((pick) => Array.from({ length: countOf(pick) }, () => pick)),
  );
  const onlyInSet = picks.find((pick) => pick.onlyInSet);
  return (
    <div
      className={cn(
        "flex min-w-0 items-start gap-2 rounded-lg border p-2",
        problem && "ring-destructive/50 ring-2",
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <SetFace name={name} label={label} objekts={setObjekts(members, collections)} names={[]} />
        <p className="text-muted-foreground text-xs text-pretty wrap-anywhere">
          {joinList(
            members.map((pick) => itemLabel(pick, collections)),
            "compact",
          )}
        </p>
        {problem ? (
          <p className="text-destructive-foreground text-xs text-pretty">{problem}</p>
        ) : null}
        {onlyInSet ? (
          <p className="text-xs text-pretty">
            {m.offer_set_only({ name: itemName(onlyInSet, collections) })}
          </p>
        ) : null}
      </div>
      {slot}
    </div>
  );
}
