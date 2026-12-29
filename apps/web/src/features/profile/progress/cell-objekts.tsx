import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { PickerSwitch } from "@/features/filters/picker-switch";
import { AddToListMenuItem } from "@/features/list/add-to-list-menu-item";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { ObjektCardMenu } from "@/features/objekt/objekt-card-menu";
import { ObjektGrid } from "@/features/objekt/objekt-grid";
import { copiesIn } from "@/features/objekt/objekt-utils";
import { allReprints, stackFront } from "@/features/objekt/reprint";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import type { CellKey } from "./open-view";
import type { TableCell } from "./shape-progress";

export type CardProps = {
  ownedBySlug: ReadonlyMap<string, GridObjekt[]>;
  columns: number;
  showActions: boolean;
  onOpen: (objekt: ValidObjekt) => void;
  missingOnly: boolean;
  onMissingOnly: (missingOnly: boolean) => void;
};

/** The objekts of the open cell, the ones the profile lacks faded. */
export function CellObjekts({
  id,
  member,
  cellKey,
  cell,
  ownedBySlug,
  columns,
  showActions,
  onOpen,
  missingOnly,
  onMissingOnly,
}: CardProps & { id: string; member: string; cellKey: CellKey; cell: TableCell }) {
  const items = missingOnly ? cell.items.filter((item) => !item.owned) : cell.items;

  return (
    <div
      id={id}
      role="region"
      aria-label={m.progress_section_aria({
        section: `${member} ${cellKey.season}`,
        class: cellKey.class,
      })}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h3 className="font-display text-base font-semibold">
          {cellKey.season} {cellKey.class}
        </h3>
        <span className="text-muted-foreground text-xs">
          {m.progress_collected_value({
            owned: formatCount(cell.collected),
            total: formatCount(cell.total),
          })}
        </span>
        <span className="ms-auto">
          <PickerSwitch
            checked={missingOnly}
            onChange={onMissingOnly}
            label={m.progress_missing_only()}
          />
        </span>
      </div>

      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">{m.progress_nothing_missing()}</p>
      ) : (
        <ObjektGrid columns={columns}>
          {items.map((item) => {
            const copies = ownedBySlug.get(item.objekt.slug);
            const owned = copies?.[0];
            const menu = showActions ? (
              <ObjektCardMenu>
                <AddToListMenuItem
                  objekts={[(copies && stackFront(copies)) ?? item.objekt]}
                  combined
                />
              </ObjektCardMenu>
            ) : null;
            return owned ? (
              <ObjektCard
                key={item.objekt.slug}
                objekt={owned}
                qty={copiesIn(copies) > 1 ? copiesIn(copies) : undefined}
                reprint={allReprints(copies)}
                unobtainable={item.unobtainable}
                hideSerial
                onOpen={onOpen}
              >
                {menu}
              </ObjektCard>
            ) : (
              <ObjektCard
                key={item.objekt.slug}
                objekt={item.objekt}
                faded
                unobtainable={item.unobtainable}
                hideSerial
                onOpen={onOpen}
              >
                {menu}
              </ObjektCard>
            );
          })}
        </ObjektGrid>
      )}
    </div>
  );
}
