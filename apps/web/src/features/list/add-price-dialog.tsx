import type { ListObjekt } from "@repo/lib/types/objekt";
import { useState } from "react";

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
import { toastManager } from "@/components/ui/toast";
import { m } from "@/paraglide/messages";

import { useAddToList } from "./actions";
import { addToListInput } from "./add-to-list-source";
import { PriceFields, type PriceValue } from "./price-fields";

type FormProps = { objekt: ListObjekt; slug: string; currency: string; onDone: () => void };

export function AddPriceDialog({
  open,
  onOpenChange,
  objekt,
  slug,
  currency,
  finalFocus,
}: Omit<FormProps, "objekt" | "onDone"> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  objekt: ListObjekt | null;
  finalFocus?: () => HTMLElement | boolean | null;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-sm" finalFocus={finalFocus}>
        {objekt ? (
          <AddPriceForm
            objekt={objekt}
            slug={slug}
            currency={currency}
            onDone={() => onOpenChange(false)}
          />
        ) : null}
      </DialogPopup>
    </Dialog>
  );
}

function AddPriceForm({ objekt, slug, currency, onDone }: FormProps) {
  const add = useAddToList();
  const [value, setValue] = useState<PriceValue>({ price: null, isQyop: false, note: "" });

  const save = () =>
    add.mutate(
      addToListInput({
        slug,
        skipDups: false,
        from: { type: "collections", slugs: [objekt.slug] },
        isSale: true,
        ...value,
      }),
      {
        onSuccess: () => {
          toastManager.add({ type: "success", title: m.list_add_another_price_success() });
          onDone();
        },
      },
    );

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">{m.objekt_menu_add_price()}</DialogTitle>
        <DialogDescription>{m.list_add_another_price_desc({ currency })}</DialogDescription>
        <p className="text-sm font-medium">{objekt.collectionId}</p>
      </DialogHeader>
      <DialogPanel className="flex flex-col gap-4">
        <PriceFields
          currency={currency}
          value={value}
          onChange={setValue}
          noteHint={
            <span className="text-muted-foreground text-xs text-pretty">
              {m.list_add_another_price_note_hint()}
            </span>
          }
        />
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button disabled={!value.isQyop && !value.price} loading={add.isPending} onClick={save}>
          {m.common_actions_save()}
        </Button>
      </DialogFooter>
    </>
  );
}
