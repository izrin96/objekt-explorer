import { CaretDownIcon } from "@phosphor-icons/react";
import { type ReactNode, useId } from "react";

import { FOCUS_RING } from "@/lib/a11y";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { type MemberRow, percentLabel } from "./shape-progress";

export function MemberList({
  rows,
  openMember,
  locked,
  openRowRef,
  onToggle,
  renderOpen,
}: {
  rows: readonly MemberRow[];
  openMember: string | undefined;
  locked: boolean;
  openRowRef: (row: HTMLElement | null) => void;
  onToggle: (member: string, row: HTMLElement) => void;
  renderOpen: (row: MemberRow, id: string) => ReactNode;
}) {
  const id = useId();

  return (
    <section aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`} className="font-display mb-2 text-sm font-semibold">
        {m.filter_member()}
      </h2>
      <ul className="@container divide-y border-y">
        {rows.map((row) => {
          const open = row.member === openMember;
          const openId = `${id}-${row.member}`;
          return (
            <li key={row.member}>
              {locked && open ? (
                <div ref={openRowRef} className={ROW}>
                  <RowFacts row={row} />
                </div>
              ) : (
                <button
                  type="button"
                  ref={open ? openRowRef : undefined}
                  aria-expanded={open}
                  aria-controls={open ? openId : undefined}
                  aria-label={m.progress_row_aria({
                    member: row.member,
                    pct: percentLabel(row.collected, row.total, 1),
                    owned: formatCount(row.collected),
                    total: formatCount(row.total),
                    held: formatCount(row.held),
                  })}
                  onClick={(event) => onToggle(row.member, event.currentTarget)}
                  className={cn(
                    FOCUS_RING,
                    ROW,
                    "hover:bg-secondary/60 cursor-pointer",
                    open && "bg-secondary/40",
                  )}
                >
                  <RowFacts row={row} />
                  <CaretDownIcon
                    aria-hidden
                    className={cn(
                      "text-muted-foreground col-start-3 row-start-1 size-3.5 transition-transform motion-reduce:transition-none @min-[35rem]:col-start-6",
                      open && "rotate-180",
                    )}
                  />
                </button>
              )}
              {open && renderOpen(row, openId)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

// narrow: name and percent, then the bar, then the counts
const ROW =
  "grid w-full scroll-mt-18 grid-cols-[minmax(0,1fr)_auto_0.875rem] items-center gap-x-2.5 gap-y-1.5 rounded-md px-1.5 py-2.5 text-left text-sm @min-[35rem]:grid-cols-[8.5rem_minmax(0,1fr)_3.75rem_6rem_7rem_0.875rem]";

function RowFacts({ row }: { row: MemberRow }) {
  return (
    <>
      <span className="col-start-1 row-start-1 flex min-w-0 items-center gap-2 font-medium">
        <span
          aria-hidden
          className="ring-foreground/15 size-2.5 flex-none rounded-[3px] ring-1"
          style={{ background: row.color }}
        />
        <span className="truncate">{row.member}</span>
      </span>
      <span className="col-start-2 row-start-1 text-right font-semibold tabular-nums @min-[35rem]:col-start-3">
        {percentLabel(row.collected, row.total, 1)}
      </span>
      <span
        aria-hidden
        className="bg-secondary col-span-full row-start-2 h-2 rounded-sm @min-[35rem]:col-span-1 @min-[35rem]:col-start-2 @min-[35rem]:row-start-1"
      >
        {row.collected > 0 && (
          <span
            className="ring-foreground/15 block h-full min-w-0.5 rounded-sm ring-1 ring-inset"
            style={{ width: `${(row.collected / row.total) * 100}%`, background: row.color }}
          />
        )}
      </span>
      <span className="text-muted-foreground col-span-full row-start-3 flex gap-3 text-xs whitespace-nowrap tabular-nums @min-[35rem]:contents">
        <span className="@min-[35rem]:col-start-4 @min-[35rem]:row-start-1 @min-[35rem]:text-right">
          {formatCount(row.collected)}/{formatCount(row.total)}
        </span>
        <span className="@min-[35rem]:col-start-5 @min-[35rem]:row-start-1 @min-[35rem]:text-right">
          {m.progress_held_count({ count: formatCount(row.held) })}
        </span>
      </span>
    </>
  );
}
