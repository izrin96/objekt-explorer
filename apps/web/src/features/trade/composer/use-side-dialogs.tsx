import { canHoldSets, takesNote } from "@repo/api/schemas/list";
import type { FollowedRatio } from "@repo/api/schemas/trade-ratio";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { type RefObject, useEffect, useRef } from "react";

import type { StoredList } from "@/features/list/list-draft";
import type { RatioSide } from "@/features/list/ratio-text";
import { RemoveFromListDialog } from "@/features/list/remove-from-list-dialog";
import { SetCountDialog } from "@/features/list/set-count-dialog";
import { SetDialog, type SetDialogMode } from "@/features/list/set-dialog";
import { setsOf } from "@/features/list/set-entries";
import { setListTerms } from "@/features/list/set-label";
import type { SetTileActions } from "@/features/list/set-member-actions";
import { SetNoteDialog } from "@/features/list/set-note-dialog";
import { SetPriceDialog } from "@/features/list/set-price-dialog";
import { SetRatioDialog } from "@/features/list/set-ratio-dialog";
import { SetVersionDialog } from "@/features/list/set-version-dialog";
import { UngroupDialog } from "@/features/list/ungroup-dialog";
import { useEntryDialogs } from "@/features/list/use-entry-dialogs";
import type { Tile } from "@/features/list/want-tiles";
import { focusIfLost } from "@/lib/a11y";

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
  if (!target.grid?.isConnected) return fallback;
  const thumbs = [...target.grid.querySelectorAll<HTMLElement>(THUMBS)];
  const byId = (id: string | null) =>
    id === null ? undefined : thumbs.find((el) => el.dataset.entryThumb === id);
  // a tile merged into another by Set version is gone without being removed
  const found = target.removed
    ? (byId(target.next) ?? thumbs[target.index])
    : (byId(target.id) ?? thumbs[target.index] ?? thumbs.at(-1));
  return found ?? fallback;
}

export function useSideDialogs({
  slug,
  entries,
  stored,
  side,
  follows,
  fallback,
  onGrouped,
}: {
  slug: string;
  entries: readonly ListObjekt[];
  stored: StoredList | undefined;
  side: RatioSide | null;
  follows: FollowedRatio;
  fallback: RefObject<HTMLElement | null>;
  onGrouped?: () => void;
}) {
  const {
    openPrice,
    openRatio,
    openNote,
    openCount,
    openRemove,
    openVersion,
    openSet,
    openUngroup,
    ...opened
  } = useEntryDialogs();
  const { price, ratio, note, count, version, remove, set, ungroup } = opened;
  const target = useRef<FocusTarget | null>(null);
  const currency = stored?.listType === "sale" ? (stored.currency ?? null) : null;

  const isWant = stored?.listType === "want";
  const canNote = stored !== undefined && takesNote(stored.listType);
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
  const ungroupFrom = useRef<HTMLElement | null>(null);
  const pressed = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!pressed.current || pressed.current.isConnected) return;
    pressed.current = null;
    focusIfLost(finalFocus);
  });
  const askUngroup = (objekts: ListObjekt[], from: HTMLElement | null, back: FocusTarget) => {
    target.current = back;
    ungroupFrom.current = from;
    openUngroup(setsOf(entries, objekts));
  };
  const openSetAll = (mode: SetDialogMode) => (objekts: ListObjekt[], from: HTMLElement | null) =>
    openAll((ticked) => openSet(mode, ticked), objekts, from);
  const setTileActions: SetTileActions = {
    edit: (members, tile) => openAt((objekts) => openSet("edit", objekts), members, tile),
    ungroup: (members, tile) => askUngroup(members, tile, entryTarget(tile)),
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
    note: canNote
      ? (objekts: ListObjekt[], from: HTMLElement | null) => openAll(openNote, objekts, from)
      : null,
    count: isWant
      ? (objekts: ListObjekt[], from: HTMLElement | null) => openAll(openCount, objekts, from)
      : null,
    version: isWant
      ? (objekts: ListObjekt[], from: HTMLElement | null) => openAll(openVersion, objekts, from)
      : null,
    remove: (objekts: ListObjekt[], from: HTMLElement | null) => openAll(openRemove, objekts, from),
    make: openSetAll("make"),
    edit: openSetAll("edit"),
    ungroup: (objekts: ListObjekt[], from: HTMLElement | null) =>
      askUngroup(objekts, from, { kind: "bulk", from, removed: false }),
  };
  const actions: EntryActions = {
    price: currency === null ? null : (tile, thumb) => openAt(openPrice, tile, thumb),
    ratio: side === null ? null : (tile, thumb) => openAt(openRatio, tile, thumb),
    note: canNote ? (tile, thumb) => openAt(openNote, tile, thumb) : null,
    count: isWant ? (tile, thumb) => openAt(openCount, tile, thumb) : null,
    version: isWant ? (tile, thumb) => openAt(openVersion, tile, thumb) : null,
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
          follows={follows}
          finalFocus={finalFocus}
        />
      )}
      {canNote ? <SetNoteDialog {...note} slug={slug} finalFocus={finalFocus} /> : null}
      {isWant ? <SetCountDialog {...count} slug={slug} finalFocus={finalFocus} /> : null}
      {isWant ? (
        <SetVersionDialog {...version} entries={entries} slug={slug} finalFocus={finalFocus} />
      ) : null}
      {takesSets ? (
        <SetDialog
          {...set}
          wholeList={entries}
          slug={slug}
          listType={stored.listType}
          follows={follows}
          currency={currency}
          finalFocus={finalFocus}
          onSaved={() => {
            if (set.mode === "edit") return;
            if (target.current?.kind === "bulk") target.current.removed = true;
            onGrouped?.();
          }}
        />
      ) : null}
      {takesSets ? (
        <UngroupDialog
          {...ungroup}
          slug={slug}
          listTerms={setListTerms({ side, currency, follows })}
          finalFocus={() => (ungroupFrom.current?.isConnected ? ungroupFrom.current : finalFocus())}
          onConfirm={() => {
            pressed.current = ungroupFrom.current;
            if (target.current?.kind === "entry") target.current.removed = true;
          }}
          onError={() => {
            pressed.current = null;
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
