import { TagIcon, WarningIcon } from "@phosphor-icons/react";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";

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
import { copyName } from "@/features/objekt/collection-name";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { isSaving, useAddToList, useUpdateEntryPrices } from "./actions";
import { AddPriceForm } from "./add-price-dialog";
import { entriesDiffer } from "./list-price";
import { PriceFields, type PriceValue } from "./price-fields";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  objekts: ListObjekt[];
  slug: string;
  currency: string;
  canAddPrice?: boolean;
  isProfileBind?: boolean;
  finalFocus?: () => HTMLElement | boolean | null;
};

export function SetPriceDialog({
  open,
  onOpenChange,
  objekts,
  slug,
  currency,
  canAddPrice = false,
  isProfileBind = false,
  finalFocus,
}: Props) {
  const add = useAddToList();
  const form = { objekts, slug, currency, onDone: () => onOpenChange(false) };
  const [first] = objekts;
  const entries = objekts.map(({ entryId }) => entryId).join();
  const oneCollection = first && objekts.every(({ slug: own }) => own === first.slug);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next || !isSaving(add)) onOpenChange(next);
      }}
    >
      <DialogPopup className="max-w-sm" finalFocus={finalFocus}>
        {canAddPrice && oneCollection ? (
          <SetOrAddPrice key={entries} {...form} add={add} objekt={first} />
        ) : (
          <SetPriceForm key={entries} {...form} pricedByCopy={isProfileBind && oneCollection} />
        )}
      </DialogPopup>
    </Dialog>
  );
}

type FormProps = Pick<Props, "objekts" | "slug" | "currency"> & { onDone: () => void };

function SetOrAddPrice({
  add,
  objekt,
  ...form
}: FormProps & { add: ReturnType<typeof useAddToList>; objekt: ListObjekt }) {
  const [adding, setAdding] = useState(false);
  const fields = useRef<HTMLDivElement>(null);
  const startAdding = () => {
    flushSync(() => setAdding(true));
    fields.current?.querySelector<HTMLElement>("[data-slot=number-field-input]")?.focus();
  };
  return (
    <div ref={fields} className="contents">
      {adding ? (
        <AddPriceForm {...form} add={add} objekt={objekt} />
      ) : (
        <SetPriceForm {...form} onAddPrice={startAdding} />
      )}
    </div>
  );
}

type Update = { entryId: number; price: number | null; isQyop: boolean; note: string | null };

function SetPriceForm({
  objekts,
  slug,
  currency,
  onDone,
  onAddPrice,
  pricedByCopy = false,
}: FormProps & { onAddPrice?: () => void; pricedByCopy?: boolean }) {
  const update = useUpdateEntryPrices();
  const first = objekts[0];
  const [value, setValue] = useState<PriceValue>({
    price: first?.price ?? null,
    isQyop: first?.isQyop ?? false,
    note: first?.note ?? "",
  });
  const { price, isQyop, note } = value;

  const entryIds = objekts.map((objekt) => objekt.entryId);
  const save = (updates: Update[]) => update.mutate({ slug, updates }, { onSuccess: onDone });

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">{m.list_manage_objekt_set_price_title()}</DialogTitle>
        <DialogDescription>
          {objekts.length === 1
            ? m.list_set_price_one_desc({ currency })
            : m.list_manage_objekt_set_price_desc({ currency })}
          {entriesDiffer(objekts) ? (
            <span className="text-warning-foreground mt-2 flex items-start gap-1.5 text-pretty">
              <WarningIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              {m.list_set_price_differ()}
            </span>
          ) : null}
        </DialogDescription>
        <p className="text-sm font-medium">
          {objekts.length === 1 && first
            ? copyName(first)
            : m.objekt_count_multiple({ count: formatCount(objekts.length) })}
        </p>
      </DialogHeader>
      <DialogPanel className="flex flex-col gap-4">
        <PriceFields
          currency={currency}
          value={value}
          onChange={setValue}
          priceHint={
            <span className="text-muted-foreground text-xs">
              {m.list_manage_objekt_set_price_clear_hint()}
            </span>
          }
        />
        {onAddPrice ? (
          <Button variant="outline" size="sm" className="self-start" onClick={onAddPrice}>
            <TagIcon />
            {m.objekt_menu_add_price()}
          </Button>
        ) : null}
        {pricedByCopy ? (
          <p className="text-muted-foreground text-xs text-pretty">{m.list_set_price_by_copy()}</p>
        ) : null}
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button
          loading={update.isPending}
          onClick={() =>
            save(
              entryIds.map((entryId) => ({
                entryId,
                price: isQyop || !price ? null : price,
                isQyop,
                note: note.trim() || null,
              })),
            )
          }
        >
          {m.common_actions_save()}
        </Button>
      </DialogFooter>
    </>
  );
}
