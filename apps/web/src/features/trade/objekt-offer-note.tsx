import { HandshakeIcon } from "@phosphor-icons/react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { buyLabel } from "@/features/offers/buy-label";
import { m } from "@/paraglide/messages";

import type { ObjektAsk } from "./near";

export function ObjektOfferNote({ ask, onClose }: { ask: ObjektAsk; onClose: () => void }) {
  return (
    <Alert>
      <HandshakeIcon aria-hidden />
      <AlertDescription className="items-start">
        <p>{m.trade_objekt_offer_hint({ name: ask.person, list: ask.list })}</p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            onClose();
            ask.offer();
          }}
        >
          {ask.sale ? buyLabel(ask.price) : m.trade_objekt_offer()}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
