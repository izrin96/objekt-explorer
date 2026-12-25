import { HandshakeIcon } from "@phosphor-icons/react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SetPartNote } from "@/features/list/set-part-note";
import { buyLabel } from "@/features/offers/buy-label";
import { m } from "@/paraglide/messages";

import type { ObjektAsk } from "./near";

export function ObjektOfferNote({ ask, onClose }: { ask: ObjektAsk; onClose: () => void }) {
  const button = (label: string, offer: () => void) => (
    <Button
      variant="outline"
      size="sm"
      onClick={() => {
        onClose();
        offer();
      }}
    >
      {label}
    </Button>
  );

  if (ask.set) {
    return (
      <SetPartNote {...ask.set}>
        {ask.button ? button(ask.button.label, ask.button.offer) : null}
      </SetPartNote>
    );
  }
  return (
    <Alert>
      <HandshakeIcon aria-hidden />
      <AlertDescription className="items-start">
        <p>{m.trade_objekt_offer_hint({ name: ask.person, list: ask.list })}</p>
        {button(ask.sale ? buyLabel(ask.price) : m.trade_objekt_offer(), ask.offer)}
      </AlertDescription>
    </Alert>
  );
}
