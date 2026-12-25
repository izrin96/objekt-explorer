import { LinkBreakIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import type { ListObjekt } from "@repo/lib/types/objekt";

import { Button } from "@/components/ui/button";
import { m } from "@/paraglide/messages";

import type { SetActions } from "./set-tile";
import type { Tile } from "./want-tiles";

/** What a set's tile runs; `tile` is where the focus belongs while the set is still there. */
export type SetTileActions = {
  edit: (members: Tile<ListObjekt>, tile: HTMLElement) => void;
  ungroup: (members: ListObjekt[], tile: HTMLElement) => void;
};

/** Edit this set and Ungroup, for the owner, where a set's tile is opened. */
export function SetMemberActions({
  members,
  from: { close, tile },
  actions,
}: {
  members: ListObjekt[];
  from: Parameters<SetActions>[1];
  actions: SetTileActions;
}) {
  const [first, ...rest] = members;
  if (!first) return null;
  const run = (action: (element: HTMLElement) => void) => {
    close();
    if (tile) action(tile);
  };
  return (
    <>
      <Button
        variant="outline"
        size="sm"
        onClick={() => run((element) => actions.edit([first, ...rest], element))}
      >
        <PencilSimpleIcon />
        {m.list_set_edit()}
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => run((element) => actions.ungroup(members, element))}
      >
        <LinkBreakIcon />
        {m.list_set_ungroup()}
      </Button>
    </>
  );
}
