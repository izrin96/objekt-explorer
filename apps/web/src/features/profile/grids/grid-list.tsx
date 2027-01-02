import { CaretDownIcon } from "@phosphor-icons/react";
import type { OwnedByFilters } from "@repo/api/schemas/objekts";
import type { OwnedGridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useId, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { useMemberColor } from "@/features/filters/member-colors";
import { FOCUS_RING } from "@/lib/a11y";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { useOpenRowScroll } from "../progress/use-open-row-scroll";
import { useProfile } from "../use-profile";
import { gridName } from "./grid-name";
import { OpenGrid } from "./open-grid";
import { useOpenGrid } from "./search-schema";
import type { listGrids } from "./shape-grids";
import { useDraftPost } from "./use-draft-post";

type Row = ReturnType<typeof listGrids<ValidObjekt>>["ready"][number];

export function GridList({
  ready,
  notReady,
  unused,
  leaveRsOut,
  artist,
  ownedBySlug,
  onOpen,
  empty,
}: ReturnType<typeof listGrids<ValidObjekt>> & {
  leaveRsOut: boolean;
  artist: OwnedByFilters["artist"];
  ownedBySlug: ReadonlyMap<string, OwnedGridObjekt[]>;
  onOpen: (objekt: ValidObjekt) => void;
  empty: ReactNode;
}) {
  const id = useId();
  const { address } = useProfile();
  const { drafting, draft } = useDraftPost(address, artist);
  const [open, setOpen] = useOpenGrid();
  const [showUnused, setShowUnused] = useState(() => unused.some((row) => row.grid.key === open));

  const rest = showUnused ? [...notReady, ...unused] : notReady;
  const openKey = [...ready, ...rest].some((row) => row.grid.key === open) ? open : undefined;
  const openRow = useOpenRowScroll({
    open: openKey,
    openedByAddress: openKey !== undefined,
    listReady: true,
  });
  const rowId = (key: string) => `${id}-${key}`;

  const section = (heading: string, rows: Row[]) =>
    rows.length > 0 && (
      <section aria-labelledby={`${id}-${heading}`} className="flex flex-col gap-1.5">
        <h2 id={`${id}-${heading}`} className="font-display text-sm font-semibold">
          {heading}
        </h2>
        <ul className="divide-y border-y">
          {rows.map((row) => {
            const { key } = row.grid;
            const isOpen = key === openKey;
            return (
              <li
                key={key}
                // content-visibility clips what it draws: the padding keeps a focus ring inside.
                // A ready row can be two lines, and a wrong placeholder moves a reload's position
                className={cn(
                  "p-0.5",
                  !isOpen &&
                    row.ready === 0 &&
                    "[contain-intrinsic-size:auto_2.25rem] [content-visibility:auto]",
                )}
              >
                <GridRow
                  id={rowId(key)}
                  row={row}
                  open={isOpen}
                  rowRef={openRow.ref}
                  onToggle={(element) => {
                    openRow.keepInPlace(element);
                    setOpen(isOpen ? undefined : key);
                  }}
                />
                {isOpen && (
                  <OpenGrid
                    key={String(leaveRsOut)}
                    id={`${rowId(key)}-open`}
                    grid={row.grid}
                    leaveRsOut={leaveRsOut}
                    ownedBySlug={ownedBySlug}
                    onOpen={onOpen}
                    drafting={drafting}
                    onDraft={(pick) => draft(rowId(key), pick)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      </section>
    );

  return (
    <>
      {ready.length + rest.length === 0 && empty}
      {section(m.grids_ready_heading(), ready)}
      {section(m.grids_rest_heading(), rest)}
      {!showUnused && unused.length > 0 && (
        <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm">
          <span id={`${id}-unused`}>
            {m.grids_none_usable({ count: formatCount(unused.length) })}
          </span>
          <Button
            variant="link"
            size="sm"
            aria-describedby={`${id}-unused`}
            className="px-0 underline"
            onClick={() => {
              flushSync(() => setShowUnused(true));
              document.getElementById(rowId(unused[0]!.grid.key))?.focus({ preventScroll: true });
            }}
          >
            {m.grids_show()}
          </Button>
        </p>
      )}
    </>
  );
}

function GridRow({
  id,
  row: { grid, ready, missing },
  open,
  rowRef,
  onToggle,
}: {
  id: string;
  row: Row;
  open: boolean;
  rowRef: (row: HTMLElement | null) => void;
  onToggle: (row: HTMLElement) => void;
}) {
  const memberColor = useMemberColor();
  const count = formatCount(missing);

  return (
    <button
      type="button"
      id={id}
      ref={open ? rowRef : undefined}
      aria-expanded={open}
      aria-controls={open ? `${id}-open` : undefined}
      onClick={(event) => onToggle(event.currentTarget)}
      className={cn(
        FOCUS_RING,
        "hover:bg-secondary/60 flex w-full cursor-pointer scroll-mt-18 items-center gap-2 rounded-md px-1.5 py-2 text-left text-sm",
        open && "bg-secondary/40",
      )}
    >
      <span
        aria-hidden
        className="ring-foreground/15 size-2.5 flex-none rounded-[3px] ring-1"
        style={{ background: memberColor(grid.member) }}
      />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-medium">{gridName(grid)}</span>
        <span className="text-muted-foreground flex flex-wrap gap-x-2 text-xs">
          {ready > 0 && (
            <span className="text-foreground font-medium">
              {m.grids_row_ready({ count: formatCount(ready) })}
            </span>
          )}
          <span>
            {ready > 0 ? m.grids_row_next_missing({ count }) : m.grids_row_missing({ count })}
          </span>
        </span>
      </span>
      <CaretDownIcon
        aria-hidden
        className={cn(
          "text-muted-foreground size-3.5 flex-none transition-transform motion-reduce:transition-none",
          open && "rotate-180",
        )}
      />
    </button>
  );
}
