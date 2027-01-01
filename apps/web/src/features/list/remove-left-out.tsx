import type { ListObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { RemoveFromListDialog } from "./remove-from-list-dialog";

// The dialog stays mounted when `objekts` empties: its success handler runs after the refetch,
// and unmounting it then would drop focus to <body>.
/** A count of entries Trade leaves out, with Remove for those alone. Says "not transferable" unless told other words. */
export function RemoveLeftOut({
  objekts,
  slug,
  finalFocus,
  className,
  icon,
  text,
  removeLabel,
  title,
  description,
}: {
  objekts: ListObjekt[];
  slug: string;
  finalFocus: () => HTMLElement | null;
  className?: string;
  icon?: ReactNode;
  text?: string;
  removeLabel?: string;
  title?: string;
  description?: string;
}) {
  const [open, setOpen] = useState(false);
  // Safari doesn't focus a clicked button, so the dialog's default return would miss it.
  const button = useRef<HTMLButtonElement>(null);
  const one = objekts.length === 1;
  const count = formatCount(objekts.length);

  return (
    <>
      {objekts.length > 0 ? (
        <div className={className}>
          <p className="text-muted-foreground flex min-w-0 items-start gap-1.5 text-pretty">
            {icon}
            <span>
              {text ?? (one ? m.list_untransferable_one() : m.list_untransferable_some({ count }))}
            </span>
          </p>
          <Button
            ref={button}
            aria-label={
              removeLabel ??
              (one
                ? m.list_untransferable_remove_one()
                : m.list_untransferable_remove_some({ count }))
            }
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
        finalFocus={() => button.current ?? finalFocus()}
        keepSelection
        title={title ?? m.list_untransferable_remove_title()}
        description={description ?? m.list_untransferable_remove_description()}
      />
    </>
  );
}
