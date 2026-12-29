import { CaretDownIcon } from "@phosphor-icons/react";
import { type ReactNode, useId } from "react";

import { Skeleton } from "@/components/ui/skeleton";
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
      <h2 id={`${id}-heading`} className={HEADING}>
        {m.filter_member()}
      </h2>
      <ul className={LIST}>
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

const HEADING = "font-display mb-2 text-sm font-semibold";
const LIST = "@container divide-y border-y";

// narrow: name and percent, then the bar, then the counts
const ROW =
  "grid w-full scroll-mt-18 grid-cols-[minmax(0,1fr)_auto_0.875rem] items-center gap-x-2.5 gap-y-1.5 rounded-md px-1.5 py-2.5 text-left text-sm @min-[35rem]:grid-cols-[8.5rem_minmax(0,1fr)_3.75rem_6rem_7rem_0.875rem]";

/** As many rows as fill a screen; with one member picked, the one row. */
const SKELETON_ROWS = 24;

export function MemberListSkeleton({ picked = 0 }: { picked?: number }) {
  return (
    <section aria-hidden>
      <h2 className={HEADING}>{m.filter_member()}</h2>
      <ul className={LIST}>
        {Array.from({ length: picked || SKELETON_ROWS }, (_, index) => (
          <li key={index}>
            <div className={ROW}>
              <RowFacts />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Text that takes its real size and shows as a grey block. */
function Ghost({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Skeleton className={cn("w-fit text-transparent select-none", className)}>{children}</Skeleton>
  );
}

// without a row it draws its own skeleton, so the two can't differ in size
function RowFacts({ row }: { row?: MemberRow }) {
  const name = row?.member ?? <Ghost>SeoYeon</Ghost>;
  const percent = row ? (
    percentLabel(row.collected, row.total, 1)
  ) : (
    <Ghost className="ms-auto">00.0%</Ghost>
  );
  const collected = row ? (
    `${formatCount(row.collected)}/${formatCount(row.total)}`
  ) : (
    <Ghost className="@min-[35rem]:ms-auto">000/000</Ghost>
  );
  const heldText = m.progress_held_count({ count: formatCount(row?.held ?? 1000) });
  const held = row ? heldText : <Ghost className="@min-[35rem]:ms-auto">{heldText}</Ghost>;

  return (
    <>
      <span className="col-start-1 row-start-1 flex min-w-0 items-center gap-2 font-medium">
        <span
          aria-hidden
          className="ring-foreground/15 size-2.5 flex-none rounded-[3px] ring-1"
          style={{ background: row?.color ?? "var(--color-muted)" }}
        />
        <span className="truncate">{name}</span>
      </span>
      <span className="col-start-2 row-start-1 text-right font-semibold tabular-nums @min-[35rem]:col-start-3">
        {percent}
      </span>
      <span
        aria-hidden
        className="bg-secondary col-span-full row-start-2 h-2 rounded-sm @min-[35rem]:col-span-1 @min-[35rem]:col-start-2 @min-[35rem]:row-start-1"
      >
        {row && row.collected > 0 && (
          <span
            className="ring-foreground/15 block h-full min-w-0.5 rounded-sm ring-1 ring-inset"
            style={{ width: `${(row.collected / row.total) * 100}%`, background: row.color }}
          />
        )}
      </span>
      <span className="text-muted-foreground col-span-full row-start-3 flex gap-3 text-xs whitespace-nowrap tabular-nums @min-[35rem]:contents">
        <span className="@min-[35rem]:col-start-4 @min-[35rem]:row-start-1 @min-[35rem]:text-right">
          {collected}
        </span>
        <span className="@min-[35rem]:col-start-5 @min-[35rem]:row-start-1 @min-[35rem]:text-right">
          {held}
        </span>
      </span>
    </>
  );
}
