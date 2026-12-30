import type { ListObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useId, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { RemoveFromListDialog } from "./remove-from-list-dialog";

// The dialog stays mounted when `objekts` empties: its success handler runs after the refetch,
// and unmounting it then would drop focus to <body>.
export function RemoveUntransferable({
  objekts,
  slug,
  finalFocus,
  className,
  icon,
  text,
}: {
  objekts: ListObjekt[];
  slug: string;
  finalFocus: () => HTMLElement | null;
  className?: string;
  icon?: ReactNode;
  text?: string;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const count =
    objekts.length === 1
      ? m.list_untransferable_one()
      : m.list_untransferable_some({ count: formatCount(objekts.length) });

  return (
    <>
      {objekts.length > 0 ? (
        <div className={className}>
          <p className="text-muted-foreground flex min-w-0 items-start gap-1.5 text-pretty">
            {icon}
            <span>{text ?? count}</span>
          </p>
          {/* named by itself and the count, so the name says what it removes, whatever `text` says */}
          <span id={`${id}-count`} hidden>
            {count}
          </span>
          <Button
            id={`${id}-remove`}
            aria-labelledby={`${id}-remove ${id}-count`}
            variant="outline"
            size="xs"
            onClick={() => setOpen(true)}
          >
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
