import { WarningIcon } from "@phosphor-icons/react";
import { isReprintRow, planVersionPrices, type VersionRow } from "@repo/lib/list-version";
import type { ObjektVersion } from "@repo/lib/reprint";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogTitle,
} from "@/components/ui/dialog";
import { collectionName } from "@/features/objekt/collection-name";
import { ReprintChip } from "@/features/objekt/reprint-chip";
import { m } from "@/paraglide/messages";

import { useSetVersionPrices } from "./actions";
import { entriesDiffer } from "./list-price";
import { PriceFields, type PriceValue } from "./price-fields";

const sideOf = (entries: ListObjekt[], version: ObjektVersion) =>
  entries.filter((entry) => isReprintRow(entry) === isReprintRow({ version }));

function startValue(side: ListObjekt[]): PriceValue {
  const newest = side.toSorted((a, b) => b.entryId - a.entryId)[0];
  return {
    price: newest?.price ?? null,
    isQyop: newest?.isQyop ?? false,
    note: newest?.note ?? "",
  };
}

const boxOf = ({ price, isQyop, note }: PriceValue) => {
  const text = note.trim() || null;
  const amount = isQyop || !price ? null : price;
  return amount === null && !isQyop && text === null ? null : { price: amount, isQyop, note: text };
};

/** `objekts` must be every entry of one collection: the plan is worked out from them. */
export function SetVersionPricesForm({
  objekts,
  slug,
  currency,
  onDone,
}: {
  objekts: ListObjekt[];
  slug: string;
  currency: string;
  onDone: () => void;
}) {
  const save = useSetVersionPrices();
  const [original, setOriginal] = useState(() => startValue(sideOf(objekts, "original")));
  const [reprint, setReprint] = useState(() => startValue(sideOf(objekts, "reprint")));
  const [first] = objekts;
  if (!first) return null;

  const boxes = { original: boxOf(original), reprint: boxOf(reprint) };
  const held: VersionRow[] = objekts.map((entry) => ({
    id: entry.entryId,
    slug: entry.slug,
    version: entry.version ?? null,
    price: entry.price,
    isQyop: entry.isQyop,
    note: entry.note,
  }));
  const plan = planVersionPrices(held, boxes);
  const differ = (["original", "reprint"] as const).some((version) =>
    entriesDiffer(sideOf(objekts, version)),
  );
  const priceHint = (
    <span className="text-muted-foreground text-xs">
      {m.list_manage_objekt_set_price_clear_hint()}
    </span>
  );

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-display">{m.list_manage_objekt_set_price_title()}</DialogTitle>
        <DialogDescription>
          {m.list_set_price_version_desc({ currency })}
          {differ ? (
            <span className="text-warning-foreground mt-2 flex items-start gap-1.5 text-pretty">
              <WarningIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
              {m.list_set_price_differ()}
            </span>
          ) : null}
        </DialogDescription>
        <p className="text-sm font-medium">{collectionName(first.slug, first)}</p>
      </DialogHeader>
      <DialogPanel className="flex flex-col gap-6">
        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="mb-3 text-sm font-semibold">{m.objekt_original()}</legend>
          <PriceFields
            currency={currency}
            value={original}
            onChange={setOriginal}
            priceHint={priceHint}
          />
        </fieldset>
        <fieldset className="flex min-w-0 flex-col gap-4">
          <legend className="mb-3">
            <ReprintChip className="h-5 px-1 text-xs" />
          </legend>
          <PriceFields
            currency={currency}
            value={reprint}
            onChange={setReprint}
            priceHint={priceHint}
          />
        </fieldset>
        {/* stays mounted while empty, so a screen reader hears what appears in it */}
        <div role="status" className="text-muted-foreground text-xs text-pretty empty:-mt-6">
          {plan.label === "original" ? <p>{m.list_version_become_original()}</p> : null}
          {plan.label === "reprint" ? <p>{m.list_version_become_reprint()}</p> : null}
          {plan.add.includes("original") ? <p>{m.list_version_add_original()}</p> : null}
          {plan.add.includes("reprint") ? <p>{m.list_version_add_reprint()}</p> : null}
        </div>
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button
          loading={save.isPending}
          onClick={() =>
            save.mutate({ slug, collectionSlug: first.slug, ...boxes }, { onSuccess: onDone })
          }
        >
          {m.common_actions_save()}
        </Button>
      </DialogFooter>
    </>
  );
}
