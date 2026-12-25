import {
  LIST_SETS_MAX,
  type ListType,
  SET_PRICE_MAX,
  SET_SIZE_MAX,
  SET_SIZE_MIN,
} from "@repo/api/schemas/list";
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
import { Label } from "@/components/ui/label";
import { NumberField, NumberFieldGroup, NumberFieldInput } from "@/components/ui/number-field";
import { formatCount } from "@/lib/number";
import { joinSentences } from "@/lib/text";
import { m } from "@/paraglide/messages";
import { useSelection } from "@/stores/selection";

import { useEditSet, useMakeSets } from "./actions";
import { AmountField } from "./price-fields";
import { SetFace } from "./set-face";
import { entrySetLabel } from "./set-label";
import { inNameOrder, setNameOf } from "./set-name";
import { type Split, splitByMember } from "./split-sets";
import { withoutUntransferable } from "./untransferable";

export type SetDialogMode = "make" | "split" | "edit";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: SetDialogMode;
  objekts: ListObjekt[];
  /** all of the list, whatever its filters show: an edited set is named from it */
  entries: readonly ListObjekt[];
  slug: string;
  listType: ListType;
  listRatio: number | null;
  currency: string | null;
  finalFocus?: () => HTMLElement | boolean | null;
  onSaved?: () => void;
};

export function SetDialog({ open, onOpenChange, finalFocus, ...form }: Props) {
  const id = useId();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup
        className="max-w-sm"
        finalFocus={finalFocus}
        // the status lines are there as it opens, so a live region alone would not read them
        aria-describedby={`${id}-desc ${id}-status`}
      >
        <SetForm {...form} id={id} onDone={() => onOpenChange(false)} />
      </DialogPopup>
    </Dialog>
  );
}

function SetForm({
  id,
  mode,
  objekts,
  entries,
  slug,
  listType,
  listRatio,
  currency,
  onSaved,
  onDone,
}: Omit<Props, "open" | "onOpenChange" | "finalFocus"> & { id: string; onDone: () => void }) {
  const make = useMakeSets();
  const edit = useEditSet();
  const clearSelection = useSelection((s) => s.clear);
  const set = mode === "edit" ? objekts.find((objekt) => objekt.set)?.set : undefined;
  const [price, setPrice] = useState(set?.price ?? null);
  const [asks, setAsks] = useState(set?.asks ?? null);

  const members = set ? entries.filter((entry) => entry.set?.id === set.id) : [];

  const usable = withoutUntransferable(objekts);
  const leftOut = mode === "edit" ? 0 : objekts.length - usable.length;
  const split = mode === "split" ? splitByMember(usable) : null;
  const sets = split ? split.sets : [{ entryIds: usable.map((objekt) => objekt.entryId) }];

  const sale = listType === "sale";
  const terms = { price: sale ? price : null, asks: sale ? null : asks };
  const tooBig = mode === "make" && usable.length > SET_SIZE_MAX;
  const tooMany = split !== null && split.sets.length > LIST_SETS_MAX;
  const blocked =
    mode === "edit"
      ? set === undefined
      : mode === "make"
        ? usable.length < SET_SIZE_MIN || tooBig
        : sets.length === 0 || tooMany;
  const validAsks =
    terms.asks === null ||
    (Number.isInteger(terms.asks) && terms.asks >= 1 && terms.asks <= SET_SIZE_MAX);

  const saved = () => {
    if (mode !== "edit") clearSelection();
    onSaved?.();
    onDone();
  };

  const title = {
    make: m.list_set_make,
    split: m.list_set_split,
    edit: m.list_set_edit,
  }[mode]();

  return (
    <form
      className="flex min-h-0 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (blocked || !validAsks) return;
        if (set) edit.mutate({ slug, setId: set.id, ...terms }, { onSuccess: saved });
        else make.mutate({ slug, sets, ...terms }, { onSuccess: saved });
      }}
    >
      <DialogHeader>
        <DialogTitle className="font-display">{title}</DialogTitle>
        <DialogDescription id={`${id}-desc`}>{m.list_set_desc()}</DialogDescription>
      </DialogHeader>
      <DialogPanel className="flex flex-col gap-4">
        {members.length > 0 ? (
          <SetFace
            name={setNameOf(members)}
            label={entrySetLabel(members, { currency, swaps: sale ? null : { listRatio } })}
            objekts={inNameOrder(members, ({ slug }) => slug)}
          />
        ) : null}
        <div
          id={`${id}-status`}
          role="status"
          className="flex flex-col gap-1.5 text-sm text-pretty empty:sr-only"
        >
          {split ? <SplitPreview split={split} /> : null}
          {leftOut > 0 ? <p>{m.list_set_left_out({ count: formatCount(leftOut) })}</p> : null}
          {tooBig ? <p>{m.list_set_max({ max: formatCount(SET_SIZE_MAX) })}</p> : null}
          {tooMany ? <p>{m.list_set_refused_many({ max: LIST_SETS_MAX })}</p> : null}
        </div>
        {!sale ? (
          <div className="flex min-w-0 flex-col gap-1.5">
            <Label htmlFor={`${id}-asks`}>{m.list_set_asks_field()}</Label>
            <NumberField
              id={`${id}-asks`}
              value={asks}
              onValueChange={setAsks}
              min={1}
              max={SET_SIZE_MAX}
              format={{ maximumFractionDigits: 0 }}
            >
              <NumberFieldGroup>
                <NumberFieldInput aria-describedby={`${id}-hint`} />
              </NumberFieldGroup>
            </NumberField>
            <p id={`${id}-hint`} className="text-muted-foreground text-xs text-pretty">
              {m.list_set_asks_hint()}
            </p>
          </div>
        ) : currency !== null ? (
          <AmountField
            id={`${id}-price`}
            label={m.list_set_price_field()}
            currency={currency}
            value={price}
            onChange={setPrice}
            max={SET_PRICE_MAX}
            describedBy={`${id}-hint`}
          >
            <p id={`${id}-hint`} className="text-muted-foreground text-xs text-pretty">
              {m.list_set_price_hint()}
            </p>
          </AmountField>
        ) : null}
      </DialogPanel>
      <DialogFooter>
        <DialogClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</DialogClose>
        <Button
          type="submit"
          loading={make.isPending || edit.isPending}
          disabled={blocked || !validAsks}
          aria-describedby={`${id}-status`}
        >
          {mode === "edit" ? m.common_actions_save() : title}
        </Button>
      </DialogFooter>
    </form>
  );
}

function SplitPreview({ split }: { split: Split }) {
  const { sets, loose, drop } = split;
  const size = sets[0]?.entryIds.length ?? 0;

  return (
    <>
      {sets.length === 0 ? (
        <p>{m.list_set_split_none()}</p>
      ) : (
        <p className="font-medium">
          {joinSentences([
            sets.length === 1
              ? m.list_set_split_result_one({ size: formatCount(size) })
              : m.list_set_split_result({
                  sets: formatCount(sets.length),
                  size: formatCount(size),
                }),
            loose.length > 0 ? m.list_set_split_loose({ loose: formatCount(loose.length) }) : null,
          ])}
        </p>
      )}
      {drop ? (
        <p className="text-muted-foreground text-xs">
          {m.list_set_split_drop({
            number: drop.number,
            members: formatCount(drop.members),
            sets: formatCount(drop.sets),
          })}
        </p>
      ) : null}
    </>
  );
}
