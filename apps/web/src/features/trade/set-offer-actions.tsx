import { HandshakeIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";

import type { SetActions } from "./set-tile";
import { type FeedSet, setOfferLabel } from "./set-tiles";

/** Make offer for this set, on the sets of a post that takes offers. */
export function offerActions(
  role: "have" | "want" | "sale",
  sets: readonly FeedSet[],
  currency: string | null,
  onOffer: ((set: FeedSet) => void) | undefined,
): SetActions | undefined {
  if (!onOffer || role === "want") return undefined;
  return (setId, { close }) => {
    const set = sets.find((entry) => entry.id === setId);
    if (!set) return null;
    return (
      <Button
        size="sm"
        className="w-full"
        onClick={() => {
          close();
          onOffer(set);
        }}
      >
        <HandshakeIcon />
        {setOfferLabel(role, set, currency)}
      </Button>
    );
  };
}
