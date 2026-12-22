import { CurrencyDollarIcon, ScalesIcon, StackPlusIcon, TrashIcon } from "@phosphor-icons/react";
import type { ListObjekt } from "@repo/lib/types/objekt";
import { useCallback } from "react";

import { MenuItem, MenuSeparator } from "@/components/ui/menu";
import type { SelectBarAction } from "@/features/objekt/select-bar";
import { m } from "@/paraglide/messages";

import { AddToListMenuItem } from "./add-to-list-menu-item";

export function useListEntryActions({
  isOwner,
  canPrice,
  canRatio,
  canCount,
  comparing,
  openPrice,
  openRatio,
  openCount,
  openRemove,
  selected,
  targets,
}: {
  isOwner: boolean;
  canPrice: boolean;
  canRatio: boolean;
  canCount: boolean;
  comparing: boolean;
  openPrice: (objekts: ListObjekt[]) => void;
  openRatio: (objekts: ListObjekt[]) => void;
  openCount: (objekts: ListObjekt[]) => void;
  openRemove: (objekts: ListObjekt[]) => void;
  selected: ListObjekt[];
  targets: ListObjekt[];
}) {
  const menuItems = useCallback(
    (objekts: ListObjekt[]) => {
      const objekt = objekts[0];
      if (!objekt) return null;
      return (
        <>
          <AddToListMenuItem objekts={[objekt]} />
          {canPrice && !comparing ? (
            <MenuItem onClick={() => openPrice(objekts)}>
              <CurrencyDollarIcon />
              {m.objekt_menu_set_price()}
            </MenuItem>
          ) : null}
          {canRatio && !comparing ? (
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
    [isOwner, canPrice, canRatio, canCount, comparing, openPrice, openRatio, openCount, openRemove],
  );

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
    ...(canPrice
      ? [
          {
            label: m.filter_set_price(),
            icon: <CurrencyDollarIcon />,
            onClick: () => openPrice(selected),
          },
        ]
      : []),
    ...(canRatio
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
  ];

  return { menuItems, ownerActions };
}
