import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

import type { HeldAction } from "./hold";

export type EndOfferAsk = { action: HeldAction; title: string; body: string };

export function EndOfferDialog({
  ask,
  open,
  onOpenChange,
  onConfirm,
  finalFocus,
}: {
  ask: EndOfferAsk | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: (action: HeldAction) => void;
  finalFocus: () => HTMLElement | null;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogPopup finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>{ask?.title}</AlertDialogTitle>
          <AlertDialogDescription>{ask?.body}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>
            {m.offer_sent_keep()}
          </AlertDialogClose>
          <Button onClick={() => ask && onConfirm(ask.action)}>
            {ask?.action === "withdraw"
              ? m.offer_sent_withdraw_anyway()
              : m.offer_sent_decline_anyway()}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
