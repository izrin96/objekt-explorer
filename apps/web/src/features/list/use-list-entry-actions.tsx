import {
  ArrowsClockwiseIcon,
  CurrencyDollarIcon,
  LinkBreakIcon,
  NoteIcon,
  PencilSimpleIcon,
  ScalesIcon,
  StackIcon,
  StackPlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import { canBeReprint } from "@repo/lib/reprint";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useCallback, useLayoutEffect, useRef } from "react";

import { MenuItem, MenuSeparator } from "@/components/ui/menu";
import { CARD_MENU } from "@/features/objekt/objekt-card-menu";
import { stackFront } from "@/features/objekt/reprint";
import type { SelectBarAction } from "@/features/objekt/select-bar";
import { focusIfLost } from "@/lib/a11y";
import { m } from "@/paraglide/messages";

import { AddToListMenuItem } from "./add-to-list-menu-item";
import { LIST_TITLE_ID } from "./list-header";
import type { SetDialogMode } from "./set-dialog";
import { canGroup, looseOf, setIdsOf } from "./set-entries";
import type { SetTileActions } from "./set-member-actions";

function pressedControl(): HTMLElement | "menu" {
  const trigger = document.querySelector<HTMLElement>("[aria-haspopup=menu][aria-expanded=true]");
  if (trigger) return trigger;
  const active = document.activeElement;
  return active instanceof HTMLElement && active !== document.body ? active : "menu";
}

export function useListEntryActions({
  isOwner,
  canPrice,
  canRatio,
  canCount,
  canSet,
  canNote,
  comparing,
  openPrice,
  openRatio,
  openNote,
  openCount,
  openRemove,
  openVersion,
  openSet,
  openUngroup,
  targets,
}: {
  isOwner: boolean;
  canPrice: boolean;
  canRatio: boolean;
  canCount: boolean;
  canSet: boolean;
  canNote: boolean;
  comparing: boolean;
  openPrice: (objekts: ListObjekt[]) => void;
  openRatio: (objekts: ListObjekt[]) => void;
  openNote: (objekts: ListObjekt[]) => void;
  openCount: (objekts: ListObjekt[]) => void;
  openRemove: (objekts: ListObjekt[]) => void;
  openVersion: (objekts: ListObjekt[]) => void;
  openSet: (mode: SetDialogMode, objekts: ListObjekt[]) => void;
  openUngroup: (objekts: ListObjekt[]) => void;
  targets: ListObjekt[];
}) {
  const opener = useRef<{ from: "menu" | "bar" | HTMLElement; gone: boolean }>({
    from: "menu",
    gone: false,
  });
  const openFrom = useCallback((from: "menu" | "bar" | HTMLElement, open: () => void) => {
    opener.current = { from, gone: false };
    open();
  }, []);
  const editPrice = useCallback(
    (objekts: ListObjekt[]) => openFrom(pressedControl(), () => openPrice(objekts)),
    [openFrom, openPrice],
  );
  const title = () => document.getElementById(LIST_TITLE_ID);
  const versionFrom = useRef<{ trigger: HTMLElement | null; index: number }>(null);
  const editVersion = useCallback(
    (objekts: ListObjekt[]) => {
      const pressed = pressedControl();
      const trigger = pressed === "menu" ? null : pressed;
      const index = trigger ? [...document.querySelectorAll(CARD_MENU)].indexOf(trigger) : -1;
      versionFrom.current = { trigger, index };
      openVersion(objekts);
    },
    [openVersion],
  );
  // two tiles of a collection can become one, taking the pressed card with them
  const versionFocus = () => {
    const { trigger, index } = versionFrom.current ?? { trigger: null, index: -1 };
    if (trigger?.isConnected) return trigger;
    if (index < 0) return trigger ? title() : true;
    const cards = [...document.querySelectorAll<HTMLElement>(CARD_MENU)];
    return cards[index] ?? cards.at(-1) ?? title();
  };
  const finalFocus = () => {
    const { from, gone } = opener.current;
    const lost = from instanceof HTMLElement && !from.isConnected;
    if (gone || lost) return title();
    return from instanceof HTMLElement ? from : true;
  };
  const setDialog = {
    finalFocus,
    onSaved: () => {
      opener.current.gone = opener.current.from === "bar";
    },
  };
  const ungrouping = useRef(false);
  useLayoutEffect(() => {
    if (ungrouping.current) focusIfLost(title, { preventScroll: true });
  });
  const ungroupDialog = {
    finalFocus,
    onConfirm: () => {
      ungrouping.current = opener.current.from !== "menu";
    },
    onSuccess: () => {
      if (!ungrouping.current) return;
      ungrouping.current = false;
      opener.current.gone = true;
      const inBar = document.activeElement?.closest("[role=toolbar]") != null;
      if (opener.current.from === "bar" && inBar) title()?.focus({ preventScroll: true });
    },
    onError: () => {
      ungrouping.current = false;
    },
  };
  const sets = canSet && !comparing;
  const setsTicked = setIdsOf(targets).length > 0;
  const setTileActions: SetTileActions | undefined = sets
    ? {
        edit: (members, tile) => openFrom(tile, () => openSet("edit", members)),
        ungroup: (members, tile) => openFrom(tile, () => openUngroup(members)),
      }
    : undefined;

  const menuItems = useCallback(
    (objekts: ListObjekt[]) => {
      const objekt = objekts[0];
      if (!objekt) return null;
      const inSet = objekt.set !== undefined;
      return (
        <>
          <AddToListMenuItem
            objekts={[stackFront(objekts.filter(({ slug }) => slug === objekt.slug)) ?? objekt]}
          />
          {sets && inSet ? (
            <>
              <MenuItem onClick={() => openFrom("menu", () => openSet("edit", objekts))}>
                <PencilSimpleIcon />
                {m.list_set_edit()}
              </MenuItem>
              <MenuItem onClick={() => openFrom("menu", () => openUngroup(objekts))}>
                <LinkBreakIcon />
                {m.list_set_ungroup()}
              </MenuItem>
            </>
          ) : null}
          {canPrice && !comparing && !inSet ? (
            <MenuItem onClick={() => editPrice(objekts)}>
              <CurrencyDollarIcon />
              {m.objekt_menu_set_price()}
            </MenuItem>
          ) : null}
          {canRatio && !comparing && !inSet ? (
            <MenuItem onClick={() => openRatio(objekts)}>
              <ScalesIcon />
              {m.objekt_menu_set_ratio()}
            </MenuItem>
          ) : null}
          {canCount && !comparing ? (
            <MenuItem onClick={() => openCount(objekts)}>
              <StackPlusIcon />
              {m.want_count_set()}
            </MenuItem>
          ) : null}
          {canCount && !comparing && canBeReprint(objekt) ? (
            <MenuItem onClick={() => editVersion(objekts)}>
              <ArrowsClockwiseIcon />
              {m.want_version_set()}
            </MenuItem>
          ) : null}
          {canNote && !comparing ? (
            <MenuItem onClick={() => openNote(objekts)}>
              <NoteIcon />
              {m.note_set()}
            </MenuItem>
          ) : null}
          {isOwner && !comparing ? (
            <>
              <MenuSeparator />
              <MenuItem variant="destructive" onClick={() => openRemove(objekts)}>
                <TrashIcon />
                {m.objekt_menu_remove_from_list()}
              </MenuItem>
            </>
          ) : null}
        </>
      );
    },
    [
      isOwner,
      canPrice,
      canRatio,
      canCount,
      canNote,
      sets,
      comparing,
      editPrice,
      openRatio,
      openNote,
      openCount,
      openRemove,
      editVersion,
      openSet,
      openUngroup,
      openFrom,
    ],
  );

  const priced = looseOf(targets);

  const ownerActions: SelectBarAction[] = [
    ...(isOwner
      ? [
          {
            label: m.filter_remove_from_list(),
            icon: <TrashIcon />,
            onClick: () => openRemove(targets),
          },
        ]
      : []),
    ...(canPrice && (targets.length === 0 || priced.length > 0)
      ? [
          {
            label: m.filter_set_price(),
            icon: <CurrencyDollarIcon />,
            onClick: () => editPrice(priced),
          },
        ]
      : []),
    ...(canRatio && (targets.length === 0 || looseOf(targets).length > 0)
      ? [
          {
            label: m.filter_set_ratio(),
            icon: <ScalesIcon />,
            onClick: () => openRatio(targets),
          },
        ]
      : []),
    ...(canCount
      ? [
          {
            label: m.want_count_set(),
            icon: <StackPlusIcon />,
            onClick: () => openCount(targets),
          },
        ]
      : []),
    ...(canCount && !comparing && (targets.length === 0 || targets.some(canBeReprint))
      ? [
          {
            label: m.want_version_set(),
            icon: <ArrowsClockwiseIcon />,
            onClick: () => editVersion(targets),
          },
        ]
      : []),
    ...(canNote && !comparing
      ? [
          {
            label: m.note_set(),
            icon: <NoteIcon />,
            onClick: () => openNote(targets),
          },
        ]
      : []),
    ...(sets && canGroup(targets)
      ? [
          {
            label: m.list_set_make(),
            icon: <StackIcon />,
            onClick: () => openFrom("bar", () => openSet("make", targets)),
          },
        ]
      : []),
    ...(sets && setsTicked
      ? [
          {
            label: m.list_set_ungroup(),
            icon: <LinkBreakIcon />,
            onClick: () => openFrom("bar", () => openUngroup(targets)),
          },
        ]
      : []),
  ];

  return {
    editPrice,
    menuItems,
    ownerActions,
    setTileActions,
    setDialog,
    ungroupDialog,
    versionFocus,
  };
}
