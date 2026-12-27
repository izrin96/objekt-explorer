import {
  CurrencyDollarIcon,
  LinkBreakIcon,
  PencilSimpleIcon,
  ScalesIcon,
  StackIcon,
  StackPlusIcon,
  TagIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useCallback, useLayoutEffect, useRef } from "react";

import { MenuItem, MenuSeparator } from "@/components/ui/menu";
import type { SelectBarAction } from "@/features/objekt/select-bar";
import { focusIfLost } from "@/lib/a11y";
import { m } from "@/paraglide/messages";

import { AddToListMenuItem } from "./add-to-list-menu-item";
import { LIST_TITLE_ID } from "./list-header";
import type { SetDialogMode } from "./set-dialog";
import { canGroup, looseOf, setIdsOf } from "./set-entries";
import type { SetTileActions } from "./set-member-actions";

const openMenuTrigger = () =>
  document.querySelector<HTMLElement>("[aria-haspopup=menu][aria-expanded=true]");

export function useListEntryActions({
  isOwner,
  canPrice,
  canAddPrice,
  canRatio,
  canCount,
  canSet,
  comparing,
  openPrice,
  openAddPrice,
  openRatio,
  openCount,
  openRemove,
  openSet,
  openUngroup,
  selected,
  targets,
}: {
  isOwner: boolean;
  canPrice: boolean;
  canAddPrice: boolean;
  canRatio: boolean;
  canCount: boolean;
  canSet: boolean;
  comparing: boolean;
  openPrice: (objekts: ListObjekt[]) => void;
  openAddPrice: (objekt: ListObjekt) => void;
  openRatio: (objekts: ListObjekt[]) => void;
  openCount: (objekts: ListObjekt[]) => void;
  openRemove: (objekts: ListObjekt[]) => void;
  openSet: (mode: SetDialogMode, objekts: ListObjekt[]) => void;
  openUngroup: (objekts: ListObjekt[]) => void;
  selected: ListObjekt[];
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
  const title = () => document.getElementById(LIST_TITLE_ID);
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
          <AddToListMenuItem objekts={[objekt]} />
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
            <MenuItem onClick={() => openPrice(objekts)}>
              <CurrencyDollarIcon />
              {m.objekt_menu_set_price()}
            </MenuItem>
          ) : null}
          {canAddPrice && !comparing ? (
            <MenuItem
              onClick={() => openFrom(openMenuTrigger() ?? "menu", () => openAddPrice(objekt))}
            >
              <TagIcon />
              {m.objekt_menu_add_price()}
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
      canAddPrice,
      canRatio,
      canCount,
      sets,
      comparing,
      openPrice,
      openAddPrice,
      openRatio,
      openCount,
      openRemove,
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
            // a want tile stands for every copy wanted; one entry would only lower its count
            onClick: () => openRemove(canCount ? targets : selected),
          },
        ]
      : []),
    ...(canPrice && (selected.length === 0 || priced.length > 0)
      ? [
          {
            label: m.filter_set_price(),
            icon: <CurrencyDollarIcon />,
            onClick: () => openPrice(priced),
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

  return { menuItems, ownerActions, setTileActions, setDialog, ungroupDialog };
}
