import { ArrowDownLeftIcon, ArrowUpRightIcon } from "@phosphor-icons/react";
import type { OfferView } from "@repo/api/schemas/offer";

import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { offerSides } from "./format";
import type { Collections } from "./pick";

export function OfferSummary({
  offer,
  collections,
  className,
}: {
  offer: Pick<OfferView, "give" | "get" | "topup">;
  collections: Collections;
  className?: string;
}) {
  const { get, give } = offerSides(offer, collections);
  return (
    <span className={cn("text-muted-foreground flex min-w-0 gap-x-2", className)}>
      {[
        { Mark: ArrowDownLeftIcon, label: m.offer_side_get(), side: get },
        { Mark: ArrowUpRightIcon, label: m.offer_side_give(), side: give },
      ].map(({ Mark, label, side }) => (
        // a grid, not a flex row: its smallest width keeps `whole` and an ellipsis of the names
        <span
          key={label}
          className={cn(
            "grid",
            side.names ? "grid-cols-[auto_minmax(1rem,1fr)]" : "grid-cols-[auto_minmax(0,1fr)]",
          )}
        >
          <span className="flex items-center whitespace-nowrap">
            <Mark aria-hidden className="me-0.5 size-3.5 shrink-0" />
            <span className="sr-only">{label} </span>
            {side.whole}
          </span>
          <span className="truncate whitespace-pre">{side.names}</span>
        </span>
      ))}
    </span>
  );
}
