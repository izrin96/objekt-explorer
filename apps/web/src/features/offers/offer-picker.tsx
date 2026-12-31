import { askOf, type ListPrices } from "@repo/api/schemas/asking-total";
import {
  type CandidateItem,
  OFFER_SIDE_LIMIT,
  type PartnerList,
  type PartnerSet,
} from "@repo/api/schemas/offer";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPopup,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { GiveMatch } from "./builder/post-choice";
import { type CopyGroup, applyGroup } from "./copy-groups";
import { type GetSource, addLabel, pickerDescription } from "./get-source";
import { MineGrid, TheirsGrid } from "./offer-picker-grids";
import { type Collections, type OfferPick, type OfferSide, pickKey, toPick } from "./pick";
import { PickerSelectionContext } from "./picker-selection";
import { anyTop, countOf, totalOf, withCount } from "./quantity";
import type { OfferAddress } from "./queries";
import { SerialDialog } from "./serial-dialog";
import { addSet, picksBeside, setPicked, takeOutSet } from "./set-picks";

export type PickerRules = {
  give: GiveMatch;
  post?: { slug: string; name: string; prices?: ListPrices; sets?: PickerSets };
};

export type PickerSets = {
  all: readonly PartnerSet[];
  collections: Collections;
};

export function OfferPicker({
  open,
  onOpenChange,
  side,
  to,
  name,
  source,
  theirLists,
  startList,
  rules,
  picked,
  live,
  onDone,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side: OfferSide;
  to: OfferAddress;
  name: string;
  source: GetSource;
  theirLists: PartnerList[];
  startList?: string;
  rules: PickerRules;
  picked: OfferPick[];
  live?: ReadonlyMap<number, PartnerSet>;
  onDone: (picks: OfferPick[], collections: Collections) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetPopup
        side="right"
        // the caller places focus: the sheet would look before the side it fills has redrawn
        finalFocus={false}
        className="h-full w-full max-w-none lg:w-[min(calc(100vw-(--spacing(96))),80rem)]"
        portalProps={{ className: "*:data-[slot=sheet-backdrop]:backdrop-blur-none" }}
      >
        <PickerBody
          side={side}
          to={to}
          name={name}
          source={source}
          theirLists={theirLists}
          startList={startList}
          rules={rules}
          picked={picked}
          live={live}
          onDone={onDone}
        />
      </SheetPopup>
    </Sheet>
  );
}

function PickerBody({
  side,
  to,
  name,
  source,
  theirLists,
  startList,
  rules,
  picked,
  live,
  onDone,
}: {
  side: OfferSide;
  to: OfferAddress;
  name: string;
  source: GetSource;
  theirLists: PartnerList[];
  startList?: string;
  rules: PickerRules;
  picked: OfferPick[];
  live?: ReadonlyMap<number, PartnerSet>;
  onDone: (picks: OfferPick[], collections: Collections) => void;
}) {
  const [selection, setSelection] = useState(() => new Map(picked.map((p) => [p.key, p])));
  const [dialog, setDialog] = useState<{
    group: CopyGroup;
    collections: Collections;
    groupKey: string;
    open: boolean;
  } | null>(null);
  const [opens, setOpens] = useState(0);
  const seen = useRef<Record<string, ValidObjekt>>({});
  const opener = useRef<HTMLElement | null>(null);
  const total = totalOf(selection.values());
  const full = total >= OFFER_SIDE_LIMIT;
  const fullId = useId();

  const remember = (slug: string, collections: Collections) => {
    const collection = collections[slug];
    if (collection) seen.current[slug] = collection;
  };

  const beside = (current: ReadonlyMap<string, OfferPick>, items: readonly CandidateItem[]) =>
    new Map(
      picksBeside([...current.values()], items.map(toPick), live).map((pick) => [pick.key, pick]),
    );

  const toggle = (item: CandidateItem, collections: Collections) => {
    const key = pickKey(item);
    setSelection((current) => {
      const held = current.get(key);
      if (held && held.setId === undefined) {
        const next = new Map(current);
        next.delete(key);
        return next;
      }
      const next = beside(current, [item]);
      if (
        totalOf(next.values()) >= OFFER_SIDE_LIMIT ||
        (item.objektId === null && anyTop(item, next.values()) === 0)
      ) {
        return current;
      }
      return next.set(key, toPick(item));
    });
    remember(item.collectionSlug, collections);
  };

  const setCount = (item: CandidateItem, count: number, collections: Collections) => {
    setSelection((current) => {
      const more = count > countOf(current.get(pickKey(item)) ?? { count: 0 });
      const from = more ? beside(current, [item]) : current;
      return withCount(from, toPick(item), count, anyTop(item, from.values()), OFFER_SIDE_LIMIT);
    });
    remember(item.collectionSlug, collections);
  };

  const toggleSet = (set: PartnerSet, collections: Collections) => {
    setSelection((current) => {
      const picks = [...current.values()];
      const next = setPicked(picks, set)
        ? takeOutSet(picks, set.id)
        : addSet(picks, set, OFFER_SIDE_LIMIT, live);
      return next === null ? current : new Map(next.map((pick) => [pick.key, pick]));
    });
    for (const { collectionSlug } of set.items) remember(collectionSlug, collections);
  };

  const prices = rules.post?.prices;
  const selected = {
    selection,
    live,
    roomFor: (items: readonly CandidateItem[]) =>
      OFFER_SIDE_LIMIT - totalOf(beside(selection, items).values()),
    lists: side === "get" && source === "lists" ? theirLists : [],
    sale:
      side === "get" && prices
        ? { askOf: (item: CandidateItem) => askOf(prices, item), currency: prices.currency }
        : undefined,
    fullId,
    onToggle: toggle,
    onCount: setCount,
    onOpen: (group: CopyGroup, collections: Collections, from: HTMLElement, groupKey: string) => {
      opener.current = from;
      setOpens((count) => count + 1);
      setDialog({ group, collections, groupKey, open: true });
    },
    onToggleSet: toggleSet,
  };

  return (
    <PickerSelectionContext value={selected}>
      <SheetHeader>
        <SheetTitle className="font-display pe-8">
          {addLabel(side, source, name, rules.post?.name)}
        </SheetTitle>
        <SheetDescription className="max-sm:sr-only">
          {pickerDescription(side, name)}
        </SheetDescription>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col px-6 pb-4">
        {side === "give" ? (
          <MineGrid to={to} name={name} give={rules.give} />
        ) : (
          <TheirsGrid
            to={to}
            name={name}
            lists={theirLists}
            startList={startList}
            post={rules.post}
          />
        )}
      </div>
      <SheetFooter className="flex-row items-center">
        <p className="text-muted-foreground me-auto text-xs" aria-live="polite">
          {m.offer_picker_count({
            count: formatCount(total),
            max: OFFER_SIDE_LIMIT,
          })}
          {full ? (
            <span id={fullId} className="block">
              {m.offer_picker_full()}
            </span>
          ) : null}
        </p>
        <SheetClose render={<Button variant="outline" />}>{m.common_modal_cancel()}</SheetClose>
        <Button onClick={() => onDone([...selection.values()], { ...seen.current })}>
          {m.offer_picker_done()}
        </Button>
      </SheetFooter>
      {dialog ? (
        <SerialDialog
          open={dialog.open}
          group={dialog.group}
          collection={dialog.collections[dialog.group.slug]}
          side={side}
          name={name}
          lists={theirLists}
          saleCurrency={selected.sale?.currency}
          selection={selection}
          live={live}
          opens={opens}
          finalFocus={() =>
            document.querySelector<HTMLElement>(
              `[data-slot="sheet-popup"] [data-group="${CSS.escape(dialog.groupKey)}"]`,
            ) ??
            opener.current ??
            true
          }
          onOpenChange={(open) => setDialog((current) => current && { ...current, open })}
          onClosed={() => setDialog(null)}
          onConfirm={(draft) => {
            setSelection((current) => applyGroup(current, dialog.group, draft, live));
            remember(dialog.group.slug, dialog.collections);
          }}
        />
      ) : null}
    </PickerSelectionContext>
  );
}
