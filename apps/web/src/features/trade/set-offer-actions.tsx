import { HandshakeIcon } from "@phosphor-icons/react";

import { Button } from "@/components/ui/button";
import type { SetActions } from "@/features/list/set-tile";
import type { SetTileView } from "@/features/list/set-tile-view";

import { setOfferLabel } from "./set-tiles";

export function offerActions(
  role: "have" | "want" | "sale",
  sets: readonly SetTileView[],
  currency: string | null,
  onOffer: ((set: SetTileView) => void) | undefined,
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
