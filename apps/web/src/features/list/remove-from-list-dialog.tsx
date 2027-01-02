import type { ListObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogPopup,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";
import { useSelection } from "@/stores/selection";

import { useRemoveObjektsFromList } from "./actions";
import { listEntriesOptions } from "./queries";
import { setsBroken } from "./set-entries";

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
  const whole = useQuery({ ...listEntriesOptions(slug, []), staleTime: 30_000, enabled: open });
  const [atClick, setAtClick] = useState<{ count: number; broken: number } | null>(null);
  const { count, broken } = atClick ?? {
    count: objekts.length,
    broken: setsBroken(objekts, whole.data ?? []),
  };

  return (
    <AlertDialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(next) => {
        if (!next) setAtClick(null);
      }}
    >
      <AlertDialogPopup className="max-w-sm" finalFocus={finalFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display">
            {title ?? m.list_manage_objekt_remove_title()}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {description ?? m.list_manage_objekt_remove_description()}
            {count > 1 ? (
              <span className="text-foreground mt-2 block font-medium">
                {m.objekt_count_multiple({ count: formatCount(count) })}
              </span>
            ) : null}
            <span role="status" className="text-foreground mt-2 block empty:sr-only">
              {broken === 0
                ? null
                : broken === 1
                  ? m.list_set_remove_one()
                  : m.list_set_remove_some({ count: formatCount(broken) })}
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {m.common_modal_cancel()}
          </Button>
          <Button
            variant="destructive"
            loading={remove.isPending}
            onClick={() => {
              setAtClick({ count, broken });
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
              );
            }}
          >
            {m.common_actions_remove()}
          </Button>
        </AlertDialogFooter>
      </AlertDialogPopup>
    </AlertDialog>
  );
}
