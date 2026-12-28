import type { ShownCopy, TradeView } from "@repo/api/schemas/offer";
import { useState } from "react";

import { rich } from "@/components/shared/rich-message";
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, type ButtonProps } from "@/components/ui/button";
import { SerialNo } from "@/features/objekt/objekt-label";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { m } from "@/paraglide/messages";

import { useOfferActions } from "./actions";

type Leg = TradeView["legs"][number];
type Substitute = Leg["substitutes"][number];

export function Serial({ serial, estimated, reprint }: ShownCopy) {
  return serial === null ? (
    <span className="font-sans">
      {m.offer_serial_unnumbered()}
      {reprint ? <ReprintChip className="ms-1 align-middle" /> : null}
    </span>
  ) : (
    <SerialNo serial={serial} estimated={estimated} reprint={reprint} />
  );
}

export function AnySerial() {
  return <span className="font-sans">{m.offer_leg_any_copy()}</span>;
}

export function LegSerial({ leg }: { leg: Leg }) {
  return leg.objektId === null ? (
    <AnySerial />
  ) : (
    <Serial serial={leg.serial} estimated={leg.serialEstimated} />
  );
}

export function InPlaceOf({ leg }: { leg: Leg }) {
  if (
    leg.state !== "verified" ||
    leg.objektId === null ||
    leg.verifiedObjektId === null ||
    leg.verifiedObjektId === leg.objektId
  ) {
    return null;
  }
  return (
    <span className="text-muted-foreground block text-xs font-normal">
      {rich(m.offer_leg_in_place_of, {
        sent: (
          <Serial
            serial={leg.verifiedSerial}
            estimated={leg.verifiedSerialEstimated}
            reprint={leg.verifiedReprint}
          />
        ),
        asked: <Serial serial={leg.serial} estimated={leg.serialEstimated} reprint={leg.reprint} />,
      })}
      {leg.autoAccepted ? <> · {m.offer_leg_auto_accepted()}</> : null}
    </span>
  );
}

function AcceptCopy({
  sub,
  leg,
  actions,
  size = "sm",
  className,
}: {
  sub: Substitute;
  leg: Leg;
  actions: ReturnType<typeof useOfferActions>;
  size?: ButtonProps["size"];
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const sent = <Serial serial={sub.serial} estimated={sub.serialEstimated} reprint={sub.reprint} />;
  const asked = (
    <Serial serial={leg.serial} estimated={leg.serialEstimated} reprint={leg.reprint} />
  );
  return (
    <>
      <Button size={size} className={className} onClick={() => setOpen(true)}>
        <span className="truncate">{rich(m.offer_wrong_copy_accept, { sent })}</span>
      </Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogPopup>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {rich(m.offer_wrong_copy_accept_title, { sent, asked })}
            </AlertDialogTitle>
            <AlertDialogDescription>{m.offer_wrong_copy_accept_desc()}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogClose render={<Button variant="outline" />}>
              {m.common_modal_cancel()}
            </AlertDialogClose>
            <Button
              loading={actions.acceptSubstitute.isPending}
              onClick={() =>
                actions.acceptSubstitute.mutate(
                  { substituteId: sub.id },
                  { onSettled: () => setOpen(false) },
                )
              }
            >
              {rich(m.offer_wrong_copy_accept, { sent })}
            </Button>
          </AlertDialogFooter>
        </AlertDialogPopup>
      </AlertDialog>
    </>
  );
}

export function DecideActions({
  trade,
  leg,
  copyId,
  size = "sm",
}: {
  trade: TradeView;
  leg: Leg;
  copyId: number;
  size?: ButtonProps["size"];
}) {
  const actions = useOfferActions(trade.conversationId, () => "");
  const sub = leg.substitutes.find((copy) => copy.id === copyId)!;
  const bar = size !== "sm";
  return (
    <>
      <Button
        variant="outline"
        size={size}
        className={bar ? "shrink-0 px-3 text-base" : undefined}
        loading={actions.declineSubstitute.isPending}
        onClick={() => actions.declineSubstitute.mutate({ substituteId: sub.id })}
      >
        {m.offer_wrong_copy_decline()}
      </Button>
      <AcceptCopy
        sub={sub}
        leg={leg}
        actions={actions}
        size={size}
        className={bar ? "min-w-0 flex-1 px-3 text-base" : undefined}
      />
    </>
  );
}
