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
import { focusIfLost } from "@/lib/a11y";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { useKeepSet, useUngroupSets } from "./actions";
import { setsToFix } from "./set-entries";
import { SetFace } from "./set-face";
import { currencyOf, missingSetsText, setDeal, setLabel, type SetListTerms } from "./set-label";
import { inNameOrder, objektNames, setNameOf } from "./set-name";
import { keepTerms, type OwnTerms, validAsks } from "./set-terms";
import { SetTermsField } from "./set-terms-field";

type SetToFix = ReturnType<typeof setsToFix<ListObjekt>>[number];

const rowKey = ({ set, left }: SetToFix) => [set.id, left, set.price, set.asks].join("-");

export function FixSets({
  entries,
  slug,
  sale,
  listTerms,
  finalFocus,
  className,
}: {
  entries: readonly ListObjekt[];
  slug: string;
  sale: boolean;
  listTerms: SetListTerms;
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
        sale={sale}
        listTerms={listTerms}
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
  sale,
  listTerms,
  finalFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sets: SetToFix[];
  slug: string;
  sale: boolean;
  listTerms: SetListTerms;
  finalFocus: () => HTMLElement | boolean | null;
}) {
  const keep = useKeepSet();
  const ungroup = useUngroupSets();
  const pending = keep.isPending || ungroup.isPending;
  const listRef = useRef<HTMLUListElement>(null);
  const rows = sets.map(rowKey).join();

  useEffect(() => {
    if (pending) return;
    focusIfLost(() => listRef.current?.querySelector<HTMLElement>("[data-set-actions] button"));
  }, [pending, rows]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogPopup className="max-w-md" finalFocus={finalFocus}>
        <DialogHeader>
          <DialogTitle className="font-display">{m.list_set_fix()}</DialogTitle>
          <DialogDescription>{missingSetsText(sets.length)}</DialogDescription>
        </DialogHeader>
        <DialogPanel>
          <ul ref={listRef} className="flex flex-col divide-y">
            {sets.map((entry) => (
              <SetRow
                key={rowKey(entry)}
                {...entry}
                sale={sale}
                listTerms={listTerms}
                pending={pending}
                keeping={keep.isPending && keep.variables?.setId === entry.set.id}
                ungrouping={ungroup.isPending && ungroup.variables?.setIds[0] === entry.set.id}
                onKeep={(terms) =>
                  keep.mutate({ slug, setId: entry.set.id, expectedLeft: entry.left, ...terms })
                }
                onUngroup={() => ungroup.mutate({ slug, setIds: [entry.set.id] })}
              />
            ))}
          </ul>
        </DialogPanel>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{m.common_modal_close()}</DialogClose>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}

function SetRow({
  set,
  left,
  objekts,
  sale,
  listTerms,
  pending,
  keeping,
  ungrouping,
  onKeep,
  onUngroup,
}: SetToFix & {
  sale: boolean;
  listTerms: SetListTerms;
  pending: boolean;
  keeping: boolean;
  ungrouping: boolean;
  onKeep: (terms: OwnTerms) => void;
  onUngroup: () => void;
}) {
  const id = useId();
  const [terms, setTerms] = useState(() => keepTerms(set, left));
  const gone = objekts.filter((objekt) => objekt.set?.gone);
  const removed = set.missing - gone.length;
  const keepable = left >= SET_SIZE_MIN;

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (keepable && !pending && validAsks(terms.asks)) onKeep(terms);
        }}
      >
        <div id={id} className="flex flex-col gap-1.5">
          <SetFace
            name={setNameOf(objekts)}
            label={setLabel(set, currencyOf(listTerms))}
            objekts={inNameOrder(objekts, ({ slug }) => slug)}
            dimmed={new Set(gone.map((objekt) => objekt.id))}
          />
          {gone.length > 0 ? (
            <p className="text-sm text-pretty">{m.list_set_gone({ objekts: objektNames(gone) })}</p>
          ) : null}
          {removed > 0 ? (
            <p className="text-sm text-pretty">
              {m.list_set_gone_off({ count: formatCount(removed) })}
            </p>
          ) : null}
        </div>
        {keepable ? (
          <SetTermsField
            id={`${id}-terms`}
            sale={sale}
            currency={currencyOf(listTerms)}
            terms={terms}
            onChange={setTerms}
            deals={[
              setDeal(
                objekts.filter((objekt) => !objekt.set?.gone),
                left,
                listTerms,
              ),
            ]}
          />
        ) : null}
        <div data-set-actions="" className="flex flex-wrap gap-2">
          {keepable ? (
            <Button
              type="submit"
              variant="outline"
              size="sm"
              aria-describedby={id}
              disabled={pending || !validAsks(terms.asks)}
              loading={keeping}
            >
              {m.list_set_keep({ count: formatCount(left) })}
            </Button>
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            aria-describedby={id}
            disabled={pending}
            loading={ungrouping}
            onClick={onUngroup}
          >
            {m.list_set_ungroup()}
          </Button>
        </div>
      </form>
    </li>
  );
}
