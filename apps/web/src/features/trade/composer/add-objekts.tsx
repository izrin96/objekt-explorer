import { CardsThreeIcon, CaretUpIcon, InfoIcon, LinkIcon } from "@phosphor-icons/react";
import { canBeOnTrade } from "@repo/api/schemas/list";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Popover, PopoverPopup, PopoverTrigger } from "@/components/ui/popover";
import { SheetClose, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { toastManager } from "@/components/ui/toast";
import { LoadError } from "@/features/chat/attach/attach-picker-parts";
import { PickerFilterBar } from "@/features/filters/picker-filter-bar";
import { NO_PICKER_FILTERS } from "@/features/filters/picker-filters";
import { PickerSwitch } from "@/features/filters/picker-switch";
import { PickerViewControls } from "@/features/filters/picker-view-controls";
import { useAddToList } from "@/features/list/actions";
import { addedToast, profileLabel } from "@/features/list/add-to-list-text";
import type { StoredList } from "@/features/list/list-draft";
import { PriceFields, type PriceValue } from "@/features/list/price-fields";
import { listFindOptions } from "@/features/list/queries";
import { CardGridSkeleton } from "@/features/objekt/card-grid";
import { viewActiveCount } from "@/features/offers/picker-view";
import { usePickerView } from "@/features/offers/use-picker-view";
import { formatCurrency } from "@/features/settings/currency-format";
import { useUserProfiles } from "@/features/user/hooks";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";
import { useSettings } from "@/stores/settings";

import { CollectionGrid, StackGrid } from "./add-objekts-grids";
import { addObjektsRequest, addSourceOf, type Kept } from "./add-objekts-request";
import { type Ticked, TickedTray } from "./ticked-tray";

export function AddObjektsSheet({
  slug,
  name,
  onDone,
  focusTitle = false,
  kept,
  onKeep,
  onAdded,
}: {
  slug: string;
  name: string;
  onDone: () => void;
  focusTitle?: boolean;
  kept: Kept<ValidObjekt>;
  onKeep: (update: (prev: Kept<ValidObjekt>) => Kept<ValidObjekt>) => void;
  onAdded: (sent: readonly string[]) => void;
}) {
  const stored = useQuery(listFindOptions(slug, true));
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (focusTitle) title.current?.focus();
  }, [focusTitle]);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 p-4 sm:p-6">
      <SheetTitle ref={title} tabIndex={-1} className="font-display pe-8 text-lg outline-none">
        {m.trade_composer_add_title({ list: name })}
      </SheetTitle>
      {stored.data ? (
        <AddObjektsBody
          list={stored.data}
          name={name}
          onDone={onDone}
          kept={kept}
          onKeep={onKeep}
          onAdded={onAdded}
        />
      ) : stored.isError ? (
        <LoadError onRetry={() => void stored.refetch()} />
      ) : (
        <CardGridSkeleton />
      )}
    </div>
  );
}

function AddObjektsBody({
  list,
  name,
  onDone,
  kept,
  onKeep,
  onAdded,
}: {
  list: StoredList;
  name: string;
  onDone: () => void;
  kept: Kept<ValidObjekt>;
  onKeep: (update: (prev: Kept<ValidObjekt>) => Kept<ValidObjekt>) => void;
  onAdded: (sent: readonly string[]) => void;
}) {
  const profiles = useUserProfiles();
  const add = useAddToList();
  const [filters, setFilters] = useState(NO_PICKER_FILTERS);
  const { ticked, price } = kept;
  const setTicked = (next: Ticked | ((prev: Ticked) => Ticked)) =>
    onKeep((prev) => ({
      ...prev,
      ticked: typeof next === "function" ? next(prev.ticked) : next,
    }));
  const setPrice = (next: PriceValue) => onKeep((prev) => ({ ...prev, price: next }));
  const source = addSourceOf(list);
  const owner = source === "owned" ? list.profileAddress : null;
  const profileName = (address: string) => profileLabel(profiles, address);
  const onTrade = list.discoverable === true && canBeOnTrade(list.listType, list.isProfileBind);
  const [onlyExtras, setOnlyExtras] = useState(false);
  const view = usePickerView(onlyExtras);
  const pickerHideHeld = useSettings((s) => s.pickerHideHeld);
  const setSettings = useSettings((s) => s.set);
  const canHideHeld = source === "collections" && profiles.length > 0;
  const hideHeld = canHideHeld && pickerHideHeld;

  const toggle = (key: string, objekt: ValidObjekt) =>
    setTicked((prev) => {
      const next = new Map(prev);
      if (next.has(key)) next.delete(key);
      else next.set(key, objekt);
      return next;
    });

  const submit = () => {
    const sent = [...ticked.keys()];
    const request = addObjektsRequest(list, sent, price);
    if (!request) return;
    // the promise settles after the sheet is closed too, where a callback would not run
    void add.mutateAsync(request).then(
      (result) => {
        toastManager.add(
          addedToast(result, { listType: list.listType, dropped: 0, owner, profileName }),
        );
        onAdded(sent);
        onDone();
      },
      () => {},
    );
  };

  const count = ticked.size;
  const gridProps = { slug: list.slug, filters, ticked, onToggle: toggle };
  const sale = list.listType === "sale";
  const tray = {
    ticked,
    onUntick: toggle,
    onClear: () => setTicked(new Map()),
    stacked: source === "owned",
  };
  const priceFields = sale ? (
    <PriceFields
      currency={list.currency ?? ""}
      value={price}
      onChange={setPrice}
      priceHint={
        <p className="text-muted-foreground text-xs text-pretty">
          {m.trade_composer_add_price_hint()}
        </p>
      }
    />
  ) : null;
  const addButton = (
    <Button className="flex-1" disabled={count === 0} loading={add.isPending} onClick={submit}>
      {count === 0
        ? m.list_manage_objekt_add_button()
        : m.trade_composer_add_button({ count: formatCount(count) })}
    </Button>
  );

  return (
    <>
      {owner !== null ? (
        <SheetDescription className="-mt-2 text-pretty max-md:sr-only">
          {m.trade_composer_add_source_owned({ profile: profileName(owner) })}
        </SheetDescription>
      ) : null}
      {onTrade ? (
        <>
          <Alert variant="warning" role="status" className="max-md:hidden">
            <InfoIcon aria-hidden />
            <AlertDescription>{m.trade_composer_add_on_trade({ list: name })}</AlertDescription>
          </Alert>
          <p className="text-muted-foreground flex items-start gap-1.5 text-xs text-pretty md:hidden">
            <InfoIcon aria-hidden className="text-warning mt-px size-3.5 shrink-0" />
            {m.trade_composer_add_on_trade({ list: name })}
          </p>
        </>
      ) : null}
      <PickerFilterBar
        filters={filters}
        onChange={setFilters}
        extraActive={owner !== null ? viewActiveCount(view) : Number(hideHeld)}
      >
        {owner !== null ? (
          <>
            <PickerViewControls defaultSortLabel={m.offer_picker_sort_newest()} />
            <PickerSwitch
              checked={onlyExtras}
              onChange={setOnlyExtras}
              label={m.offer_picker_only_extras()}
            />
          </>
        ) : canHideHeld ? (
          <PickerSwitch
            checked={pickerHideHeld}
            onChange={(next) => setSettings({ pickerHideHeld: next })}
            label={m.trade_composer_add_hide_held()}
          />
        ) : null}
      </PickerFilterBar>
      <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_auto] gap-3 md:grid-cols-[minmax(0,1fr)_16rem] md:grid-rows-1 md:gap-4">
        <div className="flex min-h-0 flex-col">
          {owner !== null ? (
            <StackGrid
              view={view}
              onExtrasOff={() => setOnlyExtras(false)}
              onApply={setTicked}
              {...gridProps}
            />
          ) : source === "collections" ? (
            <CollectionGrid hideHeld={hideHeld} {...gridProps} />
          ) : (
            <EmptyState icon={LinkIcon} bordered={false} title={m.trade_composer_add_unbound()} />
          )}
        </div>
        <aside className="flex min-h-0 flex-col gap-3 border-s ps-4 max-md:hidden">
          <TickedTray {...tray} scrollClassName="flex-1" listClassName="grid-cols-3" />
          {priceFields ? <div className="flex flex-col gap-3">{priceFields}</div> : null}
          <div className="flex gap-2">
            <SheetClose render={<Button variant="outline" className="flex-1" />}>
              {m.common_modal_cancel()}
            </SheetClose>
            {addButton}
          </div>
        </aside>
        <div className="flex min-w-0 items-center gap-2 border-t pt-3 md:hidden">
          <Popover>
            <PopoverTrigger render={<Button variant="outline" className="shrink-0" />}>
              <CardsThreeIcon aria-hidden />
              <span className="sr-only">{m.trade_composer_add_ticked()}</span>
              <span>{formatCount(count)}</span>
              <CaretUpIcon aria-hidden className="size-3.5 opacity-60" />
            </PopoverTrigger>
            <PopoverPopup side="top" align="start" className="w-80 max-w-full">
              <div className="flex flex-col gap-3">
                <TickedTray {...tray} scrollClassName="max-h-64" listClassName="grid-cols-4" />
              </div>
            </PopoverPopup>
          </Popover>
          {priceFields ? (
            <Popover>
              <PopoverTrigger render={<Button variant="outline" className="min-w-0 shrink" />}>
                <PriceButtonLabel summary={priceSummary(price, list.currency ?? "")} />
                <CaretUpIcon aria-hidden className="size-3.5 shrink-0 opacity-60" />
              </PopoverTrigger>
              <PopoverPopup side="top" className="w-80 max-w-full">
                <div className="flex flex-col gap-3">{priceFields}</div>
              </PopoverPopup>
            </Popover>
          ) : null}
          {addButton}
        </div>
      </div>
    </>
  );
}

function priceSummary({ price, isQyop, note }: PriceValue, currency: string) {
  const parts = [
    isQyop
      ? m.list_manage_objekt_set_price_qyop()
      : price !== null
        ? formatCurrency(price, currency)
        : null,
    note.trim() ? m.list_manage_objekt_set_price_note() : null,
  ].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(" · ") : null;
}

function PriceButtonLabel({ summary }: { summary: string | null }) {
  if (summary === null)
    return <span className="truncate">{m.trade_composer_add_price_note()}</span>;
  return (
    <span className="truncate">
      <span className="sr-only">{m.trade_composer_add_price_note()}: </span>
      {summary}
    </span>
  );
}
