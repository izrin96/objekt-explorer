import { WarningIcon } from "@phosphor-icons/react";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useId, useState } from "react";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useSetNote } from "./actions";
import { noteUnchanged, notesDiffer, startNote } from "./entry-note";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  objekts: ListObjekt[];
  slug: string;
  finalFocus?: () => HTMLElement | null;
};

export function SetNoteDialog({ open, onOpenChange, objekts, slug, finalFocus }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-sm" finalFocus={finalFocus}>
        <SetNoteForm objekts={objekts} slug={slug} onDone={() => onOpenChange(false)} />
      </DialogPopup>
    </Dialog>
  );
}

function SetNoteForm({
  objekts,
  slug,
  onDone,
}: Pick<Props, "objekts" | "slug"> & { onDone: () => void }) {
  const id = useId();
  const setNote = useSetNote();
  const [note, setTyped] = useState(() => startNote(objekts));
  const disabled = objekts.length === 0 || noteUnchanged(objekts, note);

  return (
    <form
      className="contents"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled || setNote.isPending) return;
        setNote.mutate(
          { slug, entryIds: objekts.map((objekt) => objekt.entryId), note },
          { onSuccess: onDone },
        );
      }}
    >
      <DialogHeader>
        <DialogTitle className="font-display">{m.note_set()}</DialogTitle>
        <DialogDescription>
          {objekts.length > 1 ? (
            <span className="block">
              {m.objekt_count_multiple({ count: formatCount(objekts.length) })}
            </span>
          ) : null}
          {m.note_set_public()}
          {notesDiffer(objekts) ? (
            <span className="text-warning-foreground mt-2 flex items-start gap-1.5 text-pretty">
              <WarningIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              {m.note_set_differ()}
            </span>
          ) : null}
        </DialogDescription>
      </DialogHeader>
      <DialogPanel className="flex flex-col gap-1.5">
        <Label htmlFor={id}>{m.objekt_note()}</Label>
        <Input
          id={id}
          maxLength={255}
          value={note}
          onChange={(event) => setTyped(event.target.value)}
        />
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button type="submit" loading={setNote.isPending} disabled={disabled}>
          {m.common_actions_save()}
        </Button>
      </DialogFooter>
    </form>
  );
}
