import type { ListObjekt } from "@repo/lib/types/objekt";

import {
  AlertDialog,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";
import { useSelection } from "@/stores/selection";

import { useRemoveObjektsFromList } from "./actions";

export function RemoveFromListDialog({
  open,
  onOpenChange,
  objekts,
  slug,
  finalFocus,
  onRemoved,
  title,
  description,
  keepSelection = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  objekts: ListObjekt[];
  slug: string;
  finalFocus?: () => HTMLElement | null;
  onRemoved?: () => void;
  title?: string;
  description?: string;
  keepSelection?: boolean;
}) {
  const remove = useRemoveObjektsFromList();
  const clearSelection = useSelection((s) => s.clear);
  const dropFromSelection = useSelection((s) => s.drop);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogPopup className="max-w-sm" finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display">
            {title ?? m.list_manage_objekt_remove_title()}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {description ?? m.list_manage_objekt_remove_description()}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {m.common_modal_cancel()}
          </Button>
          <Button
            variant="destructive"
            loading={remove.isPending}
            onClick={() =>
              remove.mutate(
                { slug, entryIds: objekts.map((objekt) => objekt.entryId) },
                {
                  onSuccess: () => {
                    onRemoved?.();
                    if (keepSelection) dropFromSelection(objekts.map((objekt) => objekt.id));
                    else clearSelection();
                    onOpenChange(false);
                  },
                },
              )
            }
          >
            {m.common_actions_remove()}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
