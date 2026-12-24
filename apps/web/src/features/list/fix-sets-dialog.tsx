import { SET_SIZE_MIN } from "@repo/api/schemas/list";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useKeepSet, useUngroupSets } from "./actions";
import { setsToFix } from "./set-entries";
import { SetFace } from "./set-face";
import { missingSetsText, setLabel } from "./set-label";

/** The line naming the sets missing an objekt, with Fix sets; nothing when every set is whole. */
export function FixSets({
  entries,
  slug,
  currency,
  finalFocus,
  className,
}: {
  /** the whole list's, never a filtered one */
  entries: readonly ListObjekt[];
  slug: string;
  currency: string | null;
  /** where focus goes once no set is left to fix, the button being gone with them */
  finalFocus: () => HTMLElement | null;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const sets = setsToFix(entries);
  if (open && sets.length === 0) setOpen(false);

  return (
    <>
      {sets.length > 0 ? (
        <div className={className}>
          <p className="text-muted-foreground text-sm text-pretty">
            {missingSetsText(sets.length)}
          </p>
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
            {m.list_set_fix()}
          </Button>
        </div>
      ) : null}
      <FixSetsDialog
        open={open}
        onOpenChange={setOpen}
        sets={sets}
        slug={slug}
        currency={currency}
        finalFocus={() => (sets.length > 0 ? true : finalFocus())}
      />
    </>
  );
}

function FixSetsDialog({
  open,
  onOpenChange,
  sets,
  slug,
  currency,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sets: ReturnType<typeof setsToFix<ListObjekt>>;
  slug: string;
  currency: string | null;
  finalFocus: () => HTMLElement | boolean | null;
}) {
  const id = useId();
  const keep = useKeepSet();
  const ungroup = useUngroupSets();
  const pending = keep.isPending || ungroup.isPending;
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    // a fixed set's row goes, and a button turns off while it saves: focus goes with either
    if (pending || document.activeElement !== document.body) return;
    listRef.current?.querySelector("button")?.focus();
  }, [pending, sets.length]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-md" finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle className="font-display">{m.list_set_fix()}</DialogTitle>
          <DialogDescription>{missingSetsText(sets.length)}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <ul ref={listRef} className="flex flex-col divide-y">
            {sets.map(({ set, left, objekts }) => {
              const face = `${id}-${set.id}`;
              return (
                <li key={set.id} className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0">
                  <span id={face}>
                    <SetFace label={setLabel(set, currency)} objekts={objekts} />
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {left >= SET_SIZE_MIN ? (
                      <Button
                        variant="outline"
                        size="sm"
                        aria-describedby={face}
                        disabled={pending}
                        loading={keep.isPending && keep.variables?.setId === set.id}
                        onClick={() => keep.mutate({ slug, setId: set.id, expected: left })}
                      >
                        {m.list_set_keep({ count: formatCount(left) })}
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-describedby={face}
                      disabled={pending}
                      loading={ungroup.isPending && ungroup.variables?.setIds[0] === set.id}
                      onClick={() => ungroup.mutate({ slug, setIds: [set.id] })}
                    >
                      {m.list_set_ungroup()}
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m.common_modal_close()}</DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
