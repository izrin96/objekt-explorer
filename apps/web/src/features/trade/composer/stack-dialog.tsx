import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useId, useState } from "react";

import { FadeScrollArea } from "@/components/shared/fade-scroll-area";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogPopup,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { CollectionLabel, SerialNo } from "@/features/objekt/objekt-label";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { EstimatedSerialNote } from "@/features/offers/estimated-serial-note";
import { OfferThumb } from "@/features/offers/offer-item";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import {
  type Block,
  type CopyStack,
  type StackCopy,
  canSelectAll,
  confirmOf,
  draftOf,
  pickedOf,
  rowOf,
  selectAll,
} from "./copy-stacks";
import { blockText } from "./stack-text";
import type { Ticked } from "./ticked-tray";

type Draft = ReadonlySet<string>;

export function BlockText({ block }: { block: Block }) {
  return (
    <span
      className={
        block === "untransferable" ? "text-destructive-foreground" : "text-muted-foreground"
      }
    >
      {blockText(block)}
    </span>
  );
}

export function CopySerial({ copy }: { copy: StackCopy }) {
  if (copy.serial === null) return m.offer_serial_unnumbered();
  return <SerialNo serial={copy.serial} estimated={copy.serialEstimated} />;
}

const firstRow = () => {
  const first = document.querySelector<HTMLElement>("[data-stack-dialog] [data-first-control]");
  return (
    first?.querySelector<HTMLElement>("[role=checkbox], input:not([aria-hidden=true])") ?? true
  );
};

export function StackDialog({
  open,
  stack,
  collection,
  ticked,
  opens,
  finalFocus,
  onOpenChange,
  onClosed,
  onConfirm,
}: {
  open: boolean;
  stack: CopyStack;
  collection: ValidObjekt;
  ticked: Ticked;
  opens: number;
  finalFocus: () => HTMLElement | boolean;
  onOpenChange: (open: boolean) => void;
  onClosed: () => void;
  onConfirm: (draft: Draft) => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(next) => {
        if (!next) onClosed();
      }}
    >
      <DialogPopup
        data-stack-dialog
        bottomStickOnMobile={false}
        finalFocus={finalFocus}
        initialFocus={firstRow}
        className="max-lg:fixed max-lg:inset-0 max-lg:max-w-none max-lg:rounded-none max-lg:border-0 max-lg:before:hidden lg:max-h-[80dvh] lg:max-w-md"
      >
        <StackDialogBody
          key={opens}
          stack={stack}
          collection={collection}
          ticked={ticked}
          onClose={() => onOpenChange(false)}
          onConfirm={onConfirm}
        />
      </DialogPopup>
    </Dialog>
  );
}

function StackDialogBody({
  stack,
  collection,
  ticked,
  onClose,
  onConfirm,
}: {
  stack: CopyStack;
  collection: ValidObjekt;
  ticked: Ticked;
  onClose: () => void;
  onConfirm: (draft: Draft) => void;
}) {
  const { getArtist } = useCosmoArtist();
  const [draft, setDraft] = useState<Draft>(() => draftOf(stack, ticked));
  const baseId = useId();

  const { picked, count } = pickedOf(stack, draft);
  const confirm = confirmOf(stack, draft, ticked);
  const canAll = canSelectAll(stack, draft);
  const canClear = picked > 0;
  const first = stack.copies.findIndex((copy) => rowOf(copy, draft).block === null);
  const artist = getArtist(collection.artist)?.title ?? collection.artist;
  const confirmText =
    confirm.kind === "pick"
      ? (confirm.count === 1 ? m.offer_picker_confirm_one : m.offer_picker_confirm)({
          count: formatCount(confirm.count),
        })
      : confirm.kind === "remove"
        ? m.offer_picker_confirm_remove()
        : m.offer_picker_confirm_none();

  const toggle = (id: string) =>
    setDraft((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <DialogHeader className="flex-row items-start gap-3 pe-14 max-lg:p-4">
        <OfferThumb slug={stack.slug} collection={collection} className="w-14" />
        <div className="flex min-w-0 flex-col gap-1">
          <DialogTitle className="font-display text-base leading-tight break-words">
            <CollectionLabel slug={stack.slug} collection={collection} />
          </DialogTitle>
          <p className="text-muted-foreground text-xs">
            {m.offer_picker_dialog_meta({ artist, season: collection.season })}
          </p>
        </div>
      </DialogHeader>
      <div className="flex gap-1 px-6 pb-1 max-lg:px-4">
        <Button
          variant="ghost"
          size="xs"
          // not `disabled`, which drops focus to the page when the press itself empties the row
          aria-disabled={!canAll || undefined}
          className="aria-disabled:pointer-events-none aria-disabled:opacity-64"
          onClick={() => {
            if (canAll) setDraft(selectAll(stack));
          }}
        >
          {m.offer_picker_select_all()}
        </Button>
        <Button
          variant="ghost"
          size="xs"
          aria-disabled={!canClear || undefined}
          className="aria-disabled:pointer-events-none aria-disabled:opacity-64"
          onClick={() => {
            if (canClear) setDraft(new Set());
          }}
        >
          {m.offer_picker_clear()}
        </Button>
      </div>
      <FadeScrollArea className="flex-1">
        <div className="flex flex-col px-6 pb-3 max-lg:px-4">
          <ul className="flex flex-col">
            {stack.copies.map((copy, index) => {
              const row = rowOf(copy, draft);
              const id = `${baseId}-${copy.objektId}`;
              return (
                <li key={copy.objektId}>
                  <Label
                    data-first-control={index === first || undefined}
                    className={cn(
                      "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-md px-2 py-1.5 font-normal lg:min-h-9",
                      row.block && "cursor-not-allowed",
                    )}
                  >
                    <Checkbox
                      checked={row.checked}
                      aria-disabled={row.block !== null || undefined}
                      className="aria-disabled:opacity-64"
                      aria-labelledby={id}
                      onCheckedChange={() => {
                        if (row.block === null) toggle(copy.objektId);
                      }}
                    />
                    <span
                      id={id}
                      className={cn(
                        "flex min-w-0 flex-wrap items-center gap-x-1 text-sm",
                        row.block && "text-muted-foreground",
                      )}
                    >
                      <CopySerial copy={copy} />
                      {copy.reprint ? <ReprintChip /> : null}
                      {row.block ? (
                        <>
                          <span aria-hidden>·</span>
                          <BlockText block={row.block} />
                        </>
                      ) : null}
                    </span>
                  </Label>
                </li>
              );
            })}
          </ul>
          {stack.copies.some((copy) => copy.serialEstimated && copy.serial !== null) ? (
            <div className="pt-2">
              <EstimatedSerialNote />
            </div>
          ) : null}
        </div>
      </FadeScrollArea>
      <DialogFooter className="flex-row items-center max-lg:rounded-none max-lg:px-4">
        <p className="me-auto min-w-0 text-xs" aria-live="polite">
          {m.offer_picker_picked({ picked: formatCount(picked), count: formatCount(count) })}
        </p>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button
          disabled={confirm.kind === "idle"}
          onClick={() => {
            onConfirm(draft);
            onClose();
          }}
        >
          {confirmText}
        </Button>
      </DialogFooter>
    </>
  );
}
