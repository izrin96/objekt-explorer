import {
  CurrencyDollarIcon,
  LinkBreakIcon,
  PencilSimpleIcon,
  ScalesIcon,
  StackIcon,
  StackPlusIcon,
  TrashIcon,
} from "@phosphor-icons/react";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useCallback, useEffect, useRef } from "react";

import { MenuItem, MenuSeparator } from "@/components/ui/menu";
import type { SelectBarAction } from "@/features/objekt/select-bar";
import { m } from "@/paraglide/messages";

import { AddToListMenuItem } from "./add-to-list-menu-item";
import { LIST_TITLE_ID } from "./list-header";
import type { SetDialogMode } from "./set-dialog";
import { canGroup, looseOf, priceTargets, setIdsOf } from "./set-entries";

export function useListEntryActions({
  isOwner,
  canPrice,
  canRatio,
  canCount,
  canSet,
  comparing,
  openPrice,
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
  canRatio: boolean;
  canCount: boolean;
  canSet: boolean;
  comparing: boolean;
  openPrice: (objekts: ListObjekt[]) => void;
  openRatio: (objekts: ListObjekt[]) => void;
  openCount: (objekts: ListObjekt[]) => void;
  openRemove: (objekts: ListObjekt[]) => void;
  openSet: (mode: SetDialogMode, objekts: ListObjekt[]) => void;
  openUngroup: (objekts: ListObjekt[]) => void;
  selected: ListObjekt[];
  targets: ListObjekt[];
}) {
  const fromBar = useRef(false);
  const ungrouping = useRef(false);
  const ungroup = useCallback(
    (objekts: ListObjekt[]) => {
      fromBar.current = false;
      openUngroup(objekts);
    },
    [openUngroup],
  );
  const ungroupTicked = () => {
    fromBar.current = true;
    openUngroup(targets);
  };
  const ungroupEvents = {
    onConfirm: () => {
      ungrouping.current = fromBar.current;
    },
    onError: () => {
      ungrouping.current = false;
    },
  };
  const setsTicked = setIdsOf(targets).length > 0;
  useEffect(() => {
    if (setsTicked || !ungrouping.current) return;
    ungrouping.current = false;
    if (document.activeElement !== document.body) return;
    document.getElementById(LIST_TITLE_ID)?.focus({ preventScroll: true });
  }, [setsTicked]);
  const sets = canSet && !comparing;

  const menuItems = useCallback(
    (objekts: ListObjekt[]) => {
      const objekt = objekts[0];
      if (!objekt) return null;
      const loose = looseOf(objekts).length > 0;
      const inSet = setIdsOf(objekts).length > 0;
      return (
        <>
          <AddToListMenuItem objekts={[objekt]} />
          {sets && inSet ? (
            <>
              <MenuItem onClick={() => openSet("edit", objekts)}>
                <PencilSimpleIcon />
                {m.list_set_edit()}
              </MenuItem>
              <MenuItem onClick={() => ungroup(objekts)}>
                <LinkBreakIcon />
                {m.list_set_ungroup()}
              </MenuItem>
            </>
          ) : null}
          {canPrice && !comparing && loose ? (
            <MenuItem onClick={() => openPrice(objekts)}>
              <CurrencyDollarIcon />
              {m.objekt_menu_set_price()}
            </MenuItem>
          ) : null}
          {canRatio && !comparing && loose ? (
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
      canRatio,
      canCount,
      sets,
      comparing,
      openPrice,
      openRatio,
      openCount,
      openRemove,
      openSet,
      ungroup,
    ],
  );

  const priced = priceTargets(selected, targets);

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
            onClick: () => openSet("make", targets),
          },
        ]
      : []),
    ...(sets && setsTicked
      ? [
          {
            label: m.list_set_ungroup(),
            icon: <LinkBreakIcon />,
            onClick: ungroupTicked,
          },
        ]
      : []),
  ];

  return { menuItems, ownerActions, ungroupEvents };
}
