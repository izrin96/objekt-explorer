import type { ActivityItem } from "@repo/api/schemas/activity";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { WindowVirtualizer } from "virtua";

import { PendingStatus } from "@/components/router/pending";
import {
  DataTable,
  DataTableColumnHeader,
  DataTableHead,
  DataTableRow,
} from "@/components/shared/data-table";
import { Skeleton } from "@/components/ui/skeleton";
import { m } from "@/paraglide/messages";

import { ActivityRow } from "./activity-row";

const COLUMNS = "grid-cols-[6rem_minmax(14rem,1.5fr)_1fr_1fr_10.5rem]";
const MIN_WIDTH = "min-w-172";

export function ActivityTable({
  rows,
  grouped,
  newIds,
  onOpen,
  onPointerEnter,
  onPointerLeave,
}: {
  rows: ActivityItem[];
  grouped: boolean;
  newIds: ReadonlySet<string>;
  onOpen: (objekt: ValidObjekt) => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}) {
  return (
    <DataTable columns={COLUMNS} minWidth={MIN_WIDTH} label={m.activity_table_aria_label()}>
      <ActivityTableHead />
      <div role="rowgroup" onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
        <WindowVirtualizer data={rows}>
          {(row: ActivityItem) => (
            <ActivityRow
              key={row.transfer.id}
              item={row}
              grouped={grouped}
              isNew={newIds.has(row.transfer.id)}
              onOpen={onOpen}
            />
          )}
        </WindowVirtualizer>
      </div>
    </DataTable>
  );
}

function ActivityTableHead() {
  return (
    <DataTableHead>
      <DataTableColumnHeader>{m.activity_table_event()}</DataTableColumnHeader>
      <DataTableColumnHeader>{m.activity_table_objekt()}</DataTableColumnHeader>
      <DataTableColumnHeader>{m.activity_table_from()}</DataTableColumnHeader>
      <DataTableColumnHeader>{m.activity_table_to()}</DataTableColumnHeader>
      <DataTableColumnHeader className="text-right">
        {m.activity_table_time()}
      </DataTableColumnHeader>
    </DataTableHead>
  );
}

export function ActivityTableSkeleton() {
  return (
    <>
      <PendingStatus />
      <DataTable columns={COLUMNS} minWidth={MIN_WIDTH} label={m.activity_table_aria_label()}>
        <ActivityTableHead />
        <div aria-hidden>
          {Array.from({ length: 12 }, (_, index) => (
            <DataTableRow key={index}>
              <Skeleton className="h-4.5 w-16" />
              <Skeleton className="h-3.5 w-44" />
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="ms-auto h-3 w-28" />
            </DataTableRow>
          ))}
        </div>
      </DataTable>
    </>
  );
}
