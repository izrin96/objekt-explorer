import { CheckIcon } from "@phosphor-icons/react";

import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FOCUS_RING } from "@/lib/a11y";
import { formatCount } from "@/lib/number";
import { cn, scrollXOnlyClass } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import type { CellKey } from "./open-view";
import {
  type Count,
  type memberTable,
  percentLabel,
  type TableCell as Cell,
} from "./shape-progress";

export function MemberTable({
  member,
  table,
  openCell,
  panelId,
  onCell,
}: {
  member: string;
  table: ReturnType<typeof memberTable>;
  openCell: CellKey | undefined;
  panelId: string;
  onCell: (cell: CellKey) => void;
}) {
  return (
    <ScrollArea
      data-overflow-ok
      className={cn(
        scrollXOnlyClass,
        "bg-card w-auto *:data-[slot=scroll-area-viewport]:mask-r-from-[calc(100%-min(1.5rem,var(--scroll-area-overflow-x-end)))] **:data-[slot=table-container]:overflow-visible max-sm:-mx-5 max-sm:border-y sm:rounded-lg sm:border",
      )}
    >
      <Table
        aria-label={m.progress_table_label({ member })}
        className="border-separate border-spacing-0 text-xs"
      >
        <TableHeader>
          <TableRow className={ROW}>
            <TableHead scope="col" className={cn(HEAD, STICKY, "sm:w-28")}>
              {m.filter_season()}
            </TableHead>
            {table.classes.map((column) => (
              <TableHead key={column.class} scope="col" className={cn(HEAD, "text-center")}>
                {column.class}
              </TableHead>
            ))}
            <TableHead scope="col" className={cn(HEAD, "text-center")}>
              {m.progress_total()}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {table.seasons.map((row) => (
            <TableRow key={row.season} className={ROW}>
              <TableHead scope="row" className={cn(ROW_HEAD, STICKY)}>
                {row.season}
              </TableHead>
              {table.classes.map((column) => {
                const cellKey = { season: row.season, class: column.class };
                const cell = table.cell(cellKey);
                const open = openCell?.season === row.season && openCell.class === column.class;
                return (
                  <TableCell key={column.class} className={CELL}>
                    {cell ? (
                      <CellButton
                        cellKey={cellKey}
                        cell={cell}
                        open={open}
                        panelId={panelId}
                        onClick={() => onCell(cellKey)}
                      />
                    ) : (
                      <span className="text-muted-foreground block text-center">
                        <span aria-hidden>—</span>
                        <span className="sr-only">{m.progress_no_class_aria(cellKey)}</span>
                      </span>
                    )}
                  </TableCell>
                );
              })}
              <TableCell className={TOTAL_FITTING_PHONE}>
                <TotalValue count={row} />
              </TableCell>
            </TableRow>
          ))}
          <TableRow className={cn(ROW, "*:border-b-0")}>
            <TableHead scope="row" className={cn(ROW_HEAD, STICKY)}>
              {m.progress_total()}
            </TableHead>
            {table.classes.map((column) => (
              <TableCell key={column.class} className={TOTAL_FITTING_PHONE}>
                <TotalValue count={column} />
              </TableCell>
            ))}
            <TableCell className={TOTAL_FITTING_PHONE}>
              <TotalValue count={table.total} />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </ScrollArea>
  );
}

// no row wash: the sticky season cell would keep its own colour through it
const ROW =
  "not-in-data-[variant=card]:hover:bg-transparent dark:not-in-data-[variant=card]:hover:bg-transparent";
const STICKY = "bg-card sticky left-0 z-10";
// lines on the cells, not the rows: a sticky cell paints over half of a collapsed one
const HEAD = "h-9 border-b px-1 text-[0.6875rem] sm:text-xs";
const ROW_HEAD = "text-foreground h-10 border-b px-1 py-1 text-[0.6875rem] sm:text-xs";
const CELL = "border-b px-1 py-1 text-center";
const TOTAL_FITTING_PHONE = "border-b px-0.5 py-1 text-center";

function CellButton({
  cellKey,
  cell,
  open,
  panelId,
  onClick,
}: {
  cellKey: CellKey;
  cell: Cell;
  open: boolean;
  panelId: string;
  onClick: () => void;
}) {
  const { collected, total } = cell;
  const complete = total > 0 && collected === total;
  const name = complete ? m.progress_cell_complete_aria : m.progress_cell_aria;

  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      aria-label={name({
        ...cellKey,
        owned: formatCount(collected),
        total: formatCount(total),
      })}
      onClick={onClick}
      className={cn(
        FOCUS_RING,
        "hover:bg-secondary aria-expanded:bg-accent aria-expanded:inset-ring-accent-foreground flex min-h-10 w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-md py-1 tabular-nums aria-expanded:inset-ring-1",
      )}
    >
      {formatCount(collected)}/{formatCount(total)}
      {total > 0 && (
        <span aria-hidden className="flex h-2.5 w-full items-center justify-center px-1">
          {complete ? (
            <CheckIcon weight="bold" className="text-muted-foreground size-2.5" />
          ) : (
            <span className="bg-secondary block h-0.75 max-w-12 grow rounded-full">
              {collected > 0 && (
                <span
                  className="bg-foreground block h-full min-w-0.5 rounded-full"
                  style={{ width: `${(collected / total) * 100}%` }}
                />
              )}
            </span>
          )}
        </span>
      )}
    </button>
  );
}

function TotalValue({ count: { collected, total } }: { count: Count }) {
  return (
    <span className="flex flex-col items-center gap-0.5 tabular-nums">
      <span className="font-semibold">{percentLabel(collected, total, 0)}</span>
      <span className="text-muted-foreground text-[0.6875rem] tracking-tight sm:text-xs">
        {formatCount(collected)}/{formatCount(total)}
      </span>
    </span>
  );
}
