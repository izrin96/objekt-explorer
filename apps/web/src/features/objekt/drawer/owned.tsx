import {
  ArchiveIcon,
  CaretLeftIcon,
  CaretRightIcon,
  DotsThreeIcon,
  LockSimpleIcon,
  PushPinIcon,
} from "@phosphor-icons/react";
import type { OwnedGridObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Menu, MenuPopup, MenuTrigger } from "@/components/ui/menu";
import { FOCUS_RING } from "@/lib/a11y";
import { formatTimestamp } from "@/lib/time";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { ReprintChip } from "../reprint-chip";
import { headRowClass, ScrollTable } from "./scroll-table";
import { nextSort } from "./sort-state";
import { SortableHeader, type SortState } from "./sortable-header";

const PAGE_SIZE = 10;

type SortKey = "serial" | "receivedAt";
type Sort = SortState<SortKey>;

export type OwnedRowMenu = (objekt: OwnedGridObjekt) => ReactNode;

export function OwnedPanel({
  objekts,
  onOpenSerial,
  menu,
}: {
  objekts: OwnedGridObjekt[];
  onOpenSerial: (serial: number) => void;
  menu?: OwnedRowMenu;
}) {
  const [sort, setSort] = useState<Sort>({ key: "receivedAt", dir: "desc" });
  const [page, setPage] = useState(1);
  const previousRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const sorted = useMemo(() => {
    const sign = sort.dir === "desc" ? -1 : 1;
    return objekts.toSorted((a, b) =>
      sort.key === "serial"
        ? sign * (a.serial - b.serial)
        : sign * (new Date(a.receivedAt).getTime() - new Date(b.receivedAt).getTime()),
    );
  }, [objekts, sort]);

  if (objekts.length === 0) {
    return (
      <EmptyState
        icon={ArchiveIcon}
        title={m.objekt_not_owned()}
        hint={m.objekt_not_owned_hint()}
        bordered={false}
      />
    );
  }

  const totalPages = Math.ceil(sorted.length / PAGE_SIZE);
  const current = Math.min(page, totalPages);
  const rows = sorted.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // the clicked pager button disables itself at either end, which drops focus
  const goTo = (target: number, other: typeof nextRef) => {
    flushSync(() => setPage(target));
    if (target <= 1 || target >= totalPages) other.current?.focus();
  };

  const toggle = (key: SortKey) =>
    setSort((prev) => nextSort(prev, key, key === "serial" ? "asc" : "desc"));

  return (
    <div className="flex flex-col gap-2.5">
      <ScrollTable label={m.objekt_owned_table_aria()}>
        <thead>
          <tr className={headRowClass}>
            <SortableHeader sort={sort} column="serial" onToggle={toggle}>
              {m.objekt_serial()}
            </SortableHeader>
            <th scope="col" className="px-3 py-2 text-left font-medium">
              {m.objekt_token_id()}
            </th>
            <SortableHeader sort={sort} column="receivedAt" onToggle={toggle}>
              {m.objekt_received()}
            </SortableHeader>
            <th scope="col" className="px-3 py-2 text-left font-medium">
              {m.objekt_transferable()}
            </th>
            {menu && (
              <th scope="col" className="w-10">
                <span className="sr-only">{m.objekt_market_actions()}</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => (
            <tr key={item.id} className="border-t">
              <th scope="row" className="px-3 py-1.5 text-left font-normal">
                <button
                  type="button"
                  className={cn(
                    FOCUS_RING,
                    "hover:text-foreground inline-flex cursor-pointer items-center gap-1.5 rounded-sm font-mono font-medium underline-offset-2 hover:underline",
                  )}
                  onClick={() => onOpenSerial(item.serial)}
                >
                  {item.serial}
                  {item.reprint ? <ReprintChip /> : null}
                  {item.isPin === true && (
                    <>
                      <PushPinIcon className="size-3" aria-hidden />
                      <span className="sr-only">{m.objekt_owned_pinned()}</span>
                    </>
                  )}
                  {item.isLocked === true && (
                    <>
                      <LockSimpleIcon className="size-3" aria-hidden />
                      <span className="sr-only">{m.objekt_owned_locked()}</span>
                    </>
                  )}
                </button>
              </th>
              <td className="px-3 py-1.5 font-mono">{item.tokenId}</td>
              <td className="px-3 py-1.5 whitespace-nowrap tabular-nums">
                {formatTimestamp(new Date(item.receivedAt))}
              </td>
              <td className="px-3 py-1.5">
                <Badge variant={item.transferable ? "success" : "error"} size="sm">
                  {item.transferable ? m.objekt_yes() : m.objekt_no()}
                </Badge>
              </td>
              {menu && (
                <td className="pr-2 pl-1">
                  <Menu>
                    <MenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={m.objekt_menu_serial({ serial: item.serial })}
                        />
                      }
                    >
                      <DotsThreeIcon weight="bold" />
                    </MenuTrigger>
                    <MenuPopup align="end" className="min-w-44">
                      {menu(item)}
                    </MenuPopup>
                  </Menu>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </ScrollTable>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="icon-sm"
            ref={previousRef}
            disabled={current <= 1}
            aria-label={m.objekt_pagination_previous_aria()}
            onClick={() => goTo(current - 1, nextRef)}
          >
            <CaretLeftIcon />
          </Button>
          <span role="status" className="text-sm tabular-nums">
            {current} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="icon-sm"
            ref={nextRef}
            disabled={current >= totalPages}
            aria-label={m.objekt_pagination_next_aria()}
            onClick={() => goTo(current + 1, previousRef)}
          >
            <CaretRightIcon />
          </Button>
        </div>
      )}
    </div>
  );
}
