import { CaretDownIcon } from "@phosphor-icons/react";
import { type ReactNode, useId } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { FOCUS_RING } from "@/lib/a11y";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { OVERALL } from "./open-view";
import { type Count, type MemberRow, percentLabel } from "./shape-progress";

export type HeldCount = Count & { held: number };

export function MemberList({
  overall,
  overallOpen,
  rows,
  openMember,
  locked,
  openRowRef,
  onToggle,
  renderOverall,
  renderOpen,
}: {
  overall: HeldCount | undefined;
  overallOpen: boolean;
  rows: readonly MemberRow[];
  openMember: string | undefined;
  locked: boolean;
  openRowRef: (row: HTMLElement | null) => void;
  onToggle: (name: string, isOpen: boolean, row: HTMLElement) => void;
  renderOverall: (id: string) => ReactNode;
  renderOpen: (row: MemberRow, id: string) => ReactNode;
}) {
  const id = useId();
  const overallId = `${id}-overall`;

  return (
    <section aria-labelledby={`${id}-heading`} className={LIST}>
      <h2 id={`${id}-heading`} className="sr-only">
        {m.filter_member()}
      </h2>
      {overall && (
        <div className={OVERALL_ROW}>
          <RowButton
            overall
            name={m.progress_overall()}
            color="var(--foreground)"
            count={overall}
            open={overallOpen}
            openId={overallId}
            rowRef={openRowRef}
            onToggle={(row) => onToggle(OVERALL, overallOpen, row)}
          />
          {overallOpen && renderOverall(overallId)}
        </div>
      )}
      <ul className="divide-y">
        {rows.map((row) => {
          const open = row.member === openMember;
          const openId = `${id}-${row.member}`;
          return (
            <li key={row.member}>
              {locked && open ? (
                <div ref={openRowRef} className={ROW}>
                  <RowFacts name={row.member} color={row.color} count={row} />
                </div>
              ) : (
                <RowButton
                  name={row.member}
                  color={row.color}
                  count={row}
                  open={open}
                  openId={openId}
                  rowRef={openRowRef}
                  onToggle={(element) => onToggle(row.member, open, element)}
                />
              )}
              {open && renderOpen(row, openId)}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function RowButton({
  name,
  color,
  count,
  overall,
  open,
  openId,
  rowRef,
  onToggle,
}: {
  name: string;
  color: string;
  count: HeldCount;
  overall?: boolean;
  open: boolean;
  openId: string;
  rowRef: (row: HTMLElement | null) => void;
  onToggle: (row: HTMLElement) => void;
}) {
  return (
    <button
      type="button"
      ref={open ? rowRef : undefined}
      aria-expanded={open}
      aria-controls={open ? openId : undefined}
      aria-label={m.progress_row_aria({
        member: name,
        pct: percentLabel(count.collected, count.total, 1),
        owned: formatCount(count.collected),
        total: formatCount(count.total),
        held: formatCount(count.held),
      })}
      onClick={(event) => onToggle(event.currentTarget)}
      className={cn(
        FOCUS_RING,
        ROW,
        "hover:bg-secondary/60 cursor-pointer",
        open && "bg-secondary/40",
      )}
    >
      <RowFacts overall={overall} name={name} color={color} count={count} />
      <CaretDownIcon
        aria-hidden
        className={cn(
          "text-muted-foreground col-start-3 row-start-1 size-3.5 transition-transform motion-reduce:transition-none @min-[35rem]:col-start-6",
          open && "rotate-180",
        )}
      />
    </button>
  );
}

const LIST = "@container border-y";

const OVERALL_ROW = "border-b py-1";

const ROW =
  "grid w-full scroll-mt-18 grid-cols-[minmax(0,1fr)_auto_0.875rem] items-center gap-x-2.5 gap-y-1.5 rounded-md px-1.5 py-2.5 text-left text-sm @min-[35rem]:grid-cols-[8.5rem_minmax(0,1fr)_4.75rem_6rem_7rem_0.875rem]";

const SKELETON_ROWS = 24;

export function MemberListSkeleton({ picked = 0 }: { picked?: number }) {
  return (
    <section aria-hidden className={LIST}>
      {picked !== 1 && (
        <div className={OVERALL_ROW}>
          <div className={ROW}>
            <RowFacts overall name={m.progress_overall()} color="var(--foreground)" />
          </div>
        </div>
      )}
      <ul className="divide-y">
        {Array.from({ length: picked || SKELETON_ROWS }, (_, index) => (
          <li key={index}>
            <div className={ROW}>
              <RowFacts name={<Ghost>SeoYeon</Ghost>} color="var(--color-muted)" />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Ghost({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Skeleton className={cn("w-fit text-transparent select-none", className)}>{children}</Skeleton>
  );
}

function RowFacts({
  name,
  color,
  count,
  overall = false,
}: {
  name: ReactNode;
  color: string;
  count?: HeldCount;
  overall?: boolean;
}) {
  const percent = count ? (
    percentLabel(count.collected, count.total, 1)
  ) : (
    <Ghost className="ms-auto">00.0%</Ghost>
  );
  const collected = count ? (
    `${formatCount(count.collected)}/${formatCount(count.total)}`
  ) : (
    <Ghost className="@min-[35rem]:ms-auto">000/000</Ghost>
  );
  const heldText = m.progress_held_count({ count: formatCount(count?.held ?? 1000) });
  const held = count ? heldText : <Ghost className="@min-[35rem]:ms-auto">{heldText}</Ghost>;

  return (
    <>
      <span className="col-start-1 row-start-1 flex min-w-0 items-center gap-2 font-medium">
        {!overall && (
          <span
            aria-hidden
            className="ring-foreground/15 size-2.5 flex-none rounded-[3px] ring-1"
            style={{ background: color }}
          />
        )}
        <span className="truncate">{name}</span>
      </span>
      <span
        className={cn(
          "col-start-2 row-start-1 text-right font-semibold tabular-nums @min-[35rem]:col-start-3",
          overall && "text-xl leading-none tracking-tight",
        )}
      >
        {percent}
      </span>
      <span
        aria-hidden
        className={cn(
          "bg-secondary col-span-full row-start-2 rounded-sm @min-[35rem]:col-span-1 @min-[35rem]:col-start-2 @min-[35rem]:row-start-1",
          overall ? "h-3" : "h-2",
        )}
      >
        {count && count.collected > 0 && (
          <span
            className="ring-foreground/15 block h-full min-w-0.5 rounded-sm ring-1 ring-inset"
            style={{ width: `${(count.collected / count.total) * 100}%`, background: color }}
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
