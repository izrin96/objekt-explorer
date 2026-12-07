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

/**
 * Stop following: Keep a copy makes the side the post's own, holding what the list holds now;
 * Start empty leaves the side empty. The list stays as it is either way.
 */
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
  /** Keep a copy is running: the side's list is being made and filled */
  pending: boolean;
  onKeepCopy: () => void;
  onStartEmpty: () => void;
  /** opened from code, not a trigger, so the caller says where focus goes back to */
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
