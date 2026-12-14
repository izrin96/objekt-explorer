import type { ListObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useState } from "react";

import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

import { RemoveFromListDialog } from "./remove-from-list-dialog";

// The dialog stays mounted when `objekts` empties: its success handler runs after the refetch,
// and unmounting it then would drop focus to <body>.
export function RemoveUntransferable({
  objekts,
  slug,
  finalFocus,
  className,
  children,
}: {
  objekts: ListObjekt[];
  slug: string;
  finalFocus: () => HTMLElement | null;
  className?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      {objekts.length > 0 ? (
        <div className={className}>
          {children}
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            {m.list_untransferable_remove()}
          </Button>
        </div>
      ) : null}
      <RemoveFromListDialog
        open={open}
        onOpenChange={setOpen}
        objekts={objekts}
        slug={slug}
        finalFocus={finalFocus}
        keepSelection
        title={m.list_untransferable_remove_title()}
        description={m.list_untransferable_remove_description()}
      />
    </>
  );
}
