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
        { Mark: ArrowDownLeftIcon, label: m.offer_side_get(), text: get },
        { Mark: ArrowUpRightIcon, label: m.offer_side_give(), text: give },
      ].map(({ Mark, label, text }) => (
        <span key={label} className="flex min-w-0 items-center gap-0.5">
          <Mark aria-hidden className="size-3.5 shrink-0" />
          <span className="sr-only">{label} </span>
          <span className="truncate">{text}</span>
        </span>
      ))}
    </span>
  );
}
