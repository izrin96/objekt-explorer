import { InfoIcon } from "@phosphor-icons/react";
import type { Outputs } from "@repo/api";
import { Link } from "@tanstack/react-router";

import { TONE_EDGE, TONE_FILL } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { openOfferText } from "./open-offer-text";

type OpenOffer = NonNullable<Outputs["offer"]["candidates"]["openOffer"]>;

export function OpenOfferLine({ id, offer, name }: { id: string; offer: OpenOffer; name: string }) {
  return (
    <div
      className={cn(
        "flex items-start gap-1.5 rounded-lg border px-3 py-2 text-sm",
        TONE_FILL.neutral,
        TONE_EDGE.neutral,
      )}
    >
      <InfoIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="flex min-w-0 flex-col items-start gap-0.5">
        <p id={id} className="text-pretty">
          {openOfferText(offer, name)}
        </p>
        <Link
          to="/messages/$id"
          params={{ id: String(offer.conversationId) }}
          className="font-medium underline underline-offset-2"
        >
          {m.chat_deal_view_offer()}
        </Link>
      </div>
    </div>
  );
}
