import { canHoldSets } from "@repo/api/schemas/list";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { type RefObject, useEffect, useRef } from "react";

import { useUngroupSets } from "@/features/list/actions";
import type { StoredList } from "@/features/list/list-draft";
import type { RatioSide } from "@/features/list/ratio-text";
import { RemoveFromListDialog } from "@/features/list/remove-from-list-dialog";
import { SetCountDialog } from "@/features/list/set-count-dialog";
import { SetDialog, type SetDialogMode } from "@/features/list/set-dialog";
import { setIdsOf } from "@/features/list/set-entries";
import { SetPriceDialog } from "@/features/list/set-price-dialog";
import { SetRatioDialog } from "@/features/list/set-ratio-dialog";
import { useEntryDialogs } from "@/features/list/use-entry-dialogs";
import type { Tile } from "@/features/list/want-tiles";

import type { EntryActions } from "./preview-entries";

const THUMBS = "[data-entry-thumb], [data-entry-more]";

type EntryTarget = {
  kind: "entry";
  grid: Element | null;
  id: string;
  next: string | null;
  index: number;
  removed: boolean;
};

type BulkTarget = { kind: "bulk"; from: HTMLElement | null; removed: boolean };

type FocusTarget = EntryTarget | BulkTarget;

function focusTarget(target: FocusTarget | null, fallback: HTMLElement | null) {
  if (!target) return fallback;
  if (target.kind === "bulk") {
    const { from, removed } = target;
    const usable = !removed && from?.isConnected === true && !from.matches(":disabled");
    return usable ? from : fallback;
  }
  if (!target.grid) return fallback;
  const thumbs = [...target.grid.querySelectorAll<HTMLElement>(THUMBS)];
  const byId = (id: string | null) =>
    id === null ? undefined : thumbs.find((el) => el.dataset.entryThumb === id);
  const found = target.removed ? (byId(target.next) ?? thumbs[target.index]) : byId(target.id);
  return found ?? fallback;
}

export function useSideDialogs({
  slug,
  stored,
  side,
  fallback,
  onGrouped,
}: {
  slug: string;
  stored: StoredList | undefined;
  side: RatioSide | null;
  fallback: RefObject<HTMLElement | null>;
  /** grouping uses up the ticks */
  onGrouped?: () => void;
}) {
  const { openPrice, openRatio, openCount, openRemove, openSet, price, ratio, count, remove, set } =
    useEntryDialogs();
  const ungroupSets = useUngroupSets();
  const target = useRef<FocusTarget | null>(null);
  const currency = stored?.listType === "sale" ? (stored.currency ?? null) : null;
  const listRatio = stored?.ratio ?? null;

  const isWant = stored?.listType === "want";
  const takesSets = stored !== undefined && canHoldSets(stored.listType, stored.isProfileBind);

  const entryTarget = (thumb: HTMLElement): EntryTarget => {
    const grid = thumb.closest("[data-entry-grid]");
    const thumbs = grid ? [...grid.querySelectorAll<HTMLElement>(THUMBS)] : [];
    const index = thumbs.indexOf(thumb);
    return {
      kind: "entry",
      grid,
      id: thumb.dataset.entryThumb!,
      next: thumbs[index + 1]?.dataset.entryThumb ?? null,
      index,
      removed: false,
    };
  };
  const openAt = (
    open: (objekts: ListObjekt[]) => void,
    tile: Tile<ListObjekt>,
    thumb: HTMLElement,
  ) => {
    target.current = entryTarget(thumb);
    open(tile);
  };
  const openAll = (
    open: (objekts: ListObjekt[]) => void,
    objekts: ListObjekt[],
    from: HTMLElement | null,
  ) => {
    target.current = { kind: "bulk", from, removed: false };
    open(objekts);
  };
  const finalFocus = () => focusTarget(target.current, fallback.current);
  // Ungroup has no dialog to return focus, and takes the control that was pressed with it
  const pressed = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!pressed.current || pressed.current.isConnected) return;
    pressed.current = null;
    if (document.activeElement === null || document.activeElement === document.body) {
      finalFocus()?.focus();
    }
  });
  const ungroup = (objekts: ListObjekt[], from: HTMLElement | null) => {
    pressed.current = from;
    ungroupSets.mutate({ slug, setIds: setIdsOf(objekts) });
  };
  const openSetAll = (mode: SetDialogMode) => (objekts: ListObjekt[], from: HTMLElement | null) =>
    openAll((ticked) => openSet(mode, ticked), objekts, from);
  /** what a set's tile in the preview offers */
  const setTileActions = {
    edit: (members: Tile<ListObjekt>, tile: HTMLElement) =>
      openAt((objekts) => openSet("edit", objekts), members, tile),
    ungroup: (members: ListObjekt[], tile: HTMLElement) => {
      target.current = { ...entryTarget(tile), removed: true };
      ungroup(members, tile);
    },
  };
  const bulkActions = {
    price:
      currency === null
        ? null
        : (objekts: ListObjekt[], from: HTMLElement | null) => openAll(openPrice, objekts, from),
    ratio:
      side === null
        ? null
        : (objekts: ListObjekt[], from: HTMLElement | null) => openAll(openRatio, objekts, from),
    count: isWant
      ? (objekts: ListObjekt[], from: HTMLElement | null) => openAll(openCount, objekts, from)
      : null,
    remove: (objekts: ListObjekt[], from: HTMLElement | null) => openAll(openRemove, objekts, from),
    make: openSetAll("make"),
    split: openSetAll("split"),
    edit: openSetAll("edit"),
    ungroup: (objekts: ListObjekt[], from: HTMLElement | null) => {
      target.current = { kind: "bulk", from, removed: false };
      ungroup(objekts, from);
    },
  };
  const actions: EntryActions = {
    price: currency === null ? null : (tile, thumb) => openAt(openPrice, tile, thumb),
    ratio: side === null ? null : (tile, thumb) => openAt(openRatio, tile, thumb),
    count: isWant ? (tile, thumb) => openAt(openCount, tile, thumb) : null,
    remove: (tile, thumb) => openAt(openRemove, tile, thumb),
  };
  const dialogs = (
    <>
      {currency === null ? null : (
        <SetPriceDialog {...price} slug={slug} currency={currency} finalFocus={finalFocus} />
      )}
      {side === null ? null : (
        <SetRatioDialog
          {...ratio}
          slug={slug}
          side={side}
          listRatio={listRatio}
          finalFocus={finalFocus}
        />
      )}
      {isWant ? <SetCountDialog {...count} slug={slug} finalFocus={finalFocus} /> : null}
      {takesSets ? (
        <SetDialog
          {...set}
          slug={slug}
          listType={stored.listType}
          currency={currency}
          finalFocus={finalFocus}
          onSaved={() => {
            if (set.mode === "edit") return;
            // the control that opened it goes with the ticks
            if (target.current?.kind === "bulk") target.current.removed = true;
            onGrouped?.();
          }}
        />
      ) : null}
      <RemoveFromListDialog
        {...remove}
        slug={slug}
        finalFocus={finalFocus}
        onRemoved={() => {
          if (target.current) target.current.removed = true;
        }}
      />
    </>
  );
  return { actions, bulkActions, setTileActions, dialogs, currency, takesSets };
}
