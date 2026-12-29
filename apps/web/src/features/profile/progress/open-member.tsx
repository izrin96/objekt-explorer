import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useId, useMemo } from "react";

import { useFilterData } from "@/features/filters/use-filter-data";
import { m } from "@/paraglide/messages";

import { type CardProps, CellObjekts } from "./cell-objekts";
import { MemberTable } from "./member-table";
import type { CellKey } from "./open-view";
import { memberTable } from "./shape-progress";

/** What sits under an open member's row: the table and the open cell. */
export function OpenMember({
  id,
  member,
  catalogue,
  owned,
  openCell,
  onCell,
  cards,
}: {
  id: string;
  member: string;
  catalogue: readonly ValidObjekt[];
  owned: readonly GridObjekt[];
  openCell: CellKey | undefined;
  onCell: (cell: CellKey | undefined) => void;
  cards: CardProps;
}) {
  const { compareSeason, compareClass } = useFilterData();
  const panelId = useId();
  const table = useMemo(
    () => memberTable(catalogue, owned, member, { compareSeason, compareClass }),
    [catalogue, owned, member, compareSeason, compareClass],
  );
  const cell = openCell && table.cell(openCell.season, openCell.class);
  const shown = cell && openCell;

  return (
    <div id={id} className="flex flex-col gap-3 py-3">
      <MemberTable
        member={member}
        table={table}
        openCell={shown}
        panelId={panelId}
        onCell={(cell) =>
          onCell(shown?.season === cell.season && shown.class === cell.class ? undefined : cell)
        }
      />
      {shown ? (
        <CellObjekts id={panelId} member={member} cellKey={shown} cell={cell} {...cards} />
      ) : (
        <p className="text-muted-foreground text-xs">{m.progress_pick_cell()}</p>
      )}
    </div>
  );
}
