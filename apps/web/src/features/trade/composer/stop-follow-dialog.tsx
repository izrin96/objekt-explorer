import type { ComponentProps } from "react";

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

export function StopFollowDialog({
  listName,
  open,
  onOpenChange,
  pending,
  onKeepCopy,
  onStartEmpty,
  finalFocus,
}: {
  listName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  pending: boolean;
  onKeepCopy: () => void;
  onStartEmpty: () => void;
  finalFocus?: ComponentProps<typeof AlertDialogPopup>["finalFocus"];
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogPopup finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {m.trade_composer_stop_follow_title({ list: listName })}
          </AlertDialogTitle>
          <AlertDialogDescription>{m.trade_composer_stop_follow_desc()}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>
            {m.common_modal_cancel()}
          </AlertDialogClose>
          <Button variant="outline" disabled={pending} onClick={onStartEmpty}>
            {m.trade_composer_stop_follow_empty()}
          </Button>
          <Button loading={pending} onClick={onKeepCopy}>
            {m.trade_composer_stop_follow_copy()}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
