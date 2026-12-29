import { XIcon } from "@phosphor-icons/react";
import { wantKey } from "@repo/lib/reprint";
import type { ValidObjekt } from "@repo/lib/types/objekt";
import { type ReactNode, useRef } from "react";

import { FadeScrollArea } from "@/components/shared/fade-scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { collectionName, copyName } from "@/features/objekt/collection-name";
import { ObjektCard, QTY_BADGE } from "@/features/objekt/objekt-card";
import { allReprints, entryVersion, versionName } from "@/features/objekt/reprint";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

export type Ticked = ReadonlyMap<string, ValidObjekt>;

type Entry = [key: string, objekt: ValidObjekt];

type TickedSets = ReadonlyMap<string, { id: number; name: string }>;

function groupsOf(ticked: Ticked, stacked: boolean) {
  const groups = new Map<string, Entry[]>();
  for (const [key, objekt] of ticked) {
    const id = stacked ? wantKey(objekt.slug, entryVersion(objekt)) : key;
    const group = groups.get(id);
    if (group) group.push([key, objekt]);
    else groups.set(id, [[key, objekt]]);
  }
  return [...groups];
}

export function TickedTray({
  ticked,
  onUntick,
  onClear,
  scrollClassName,
  listClassName,
  action,
  stacked = false,
  emptyText = m.trade_composer_add_tray_empty(),
  sets,
}: {
  ticked: Ticked;
  onUntick: (key: string, objekt: ValidObjekt) => void;
  onClear: () => void;
  scrollClassName: string;
  listClassName: string;
  action?: ReactNode;
  stacked?: boolean;
  emptyText?: string;
  sets?: TickedSets;
}) {
  const heading = useRef<HTMLSpanElement>(null);
  const count = ticked.size;
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span
          ref={heading}
          tabIndex={-1}
          className="text-sm font-medium whitespace-nowrap outline-none"
        >
          {m.trade_composer_add_ticked()}
        </span>
        <Badge variant="outline">{formatCount(count)}</Badge>
        <div className="ms-auto flex items-center">
          {action}
          <Button
            variant="ghost"
            size="xs"
            disabled={count === 0}
            onClick={() => {
              heading.current?.focus();
              onClear();
            }}
          >
            {m.trade_composer_add_clear()}
          </Button>
        </div>
      </div>
      {count === 0 ? (
        <p className="text-muted-foreground text-xs text-pretty">{emptyText}</p>
      ) : (
        <TickedList
          groups={groupsOf(ticked, stacked)}
          onUntick={onUntick}
          onEmptied={() => heading.current?.focus()}
          scrollClassName={scrollClassName}
          className={listClassName}
          sets={sets}
          stacked={stacked}
        />
      )}
    </>
  );
}

function TickedList({
  groups,
  onUntick,
  onEmptied,
  scrollClassName,
  className,
  sets,
  stacked,
}: {
  stacked: boolean;
  groups: [id: string, entries: Entry[]][];
  onUntick: (key: string, objekt: ValidObjekt) => void;
  onEmptied: () => void;
  scrollClassName: string;
  className: string;
  sets: TickedSets | undefined;
}) {
  const listRef = useRef<HTMLUListElement>(null);
  const setOf = (group: Entry[]) => sets?.get(group[0]![0]);
  const untick = (index: number) => {
    const set = setOf(groups[index]![1]);
    const goes = groups.map(([, group], i) => (set ? setOf(group)?.id === set.id : i === index));
    const buttons = listRef.current?.querySelectorAll("button") ?? [];
    const next = goes.indexOf(false, index);
    const stays = buttons[next === -1 ? goes.lastIndexOf(false, index) : next];
    if (stays) stays.focus();
    else onEmptied();
    groups.forEach(([, group], i) => {
      if (goes[i]) for (const [key, objekt] of group) onUntick(key, objekt);
    });
  };
  return (
    <FadeScrollArea className={scrollClassName}>
      <ul
        ref={listRef}
        // clear of the scrollbar, which takes clicks even while hidden
        className={cn("grid content-start gap-1.5 pe-2.5", className)}
      >
        {groups.map(([id, group], index) => {
          const [, objekt] = group[0]!;
          const several = group.length > 1;
          const version = stacked ? entryVersion(objekt) : undefined;
          return (
            <li key={id} className="relative min-w-0">
              <ObjektCard
                objekt={objekt}
                image="thumbnail"
                hideLabel
                hideSerial={several}
                reprint={allReprints(group.map(([, copy]) => copy))}
                version={version}
              />
              {several ? (
                <span
                  className={cn(QTY_BADGE, "pointer-events-none absolute start-0.5 bottom-0.5")}
                >
                  {m.trade_composer_add_tray_count({ count: formatCount(group.length) })}
                </span>
              ) : null}
              <button
                type="button"
                aria-label={
                  several
                    ? m.trade_composer_add_untick_group({
                        count: formatCount(group.length),
                        name: versionName(collectionName(objekt.slug, objekt), version),
                      })
                    : m.trade_composer_add_untick({
                        name:
                          setOf(group)?.name ??
                          (version
                            ? versionName(collectionName(objekt.slug, objekt), version)
                            : copyName(objekt)),
                      })
                }
                onClick={() => untick(index)}
                className="bg-background hover:bg-muted focus-visible:ring-ring absolute end-0.5 top-0.5 z-10 grid size-6 place-items-center rounded-full border shadow-xs outline-none focus-visible:ring-2"
              >
                <XIcon className="size-3" />
              </button>
            </li>
          );
        })}
      </ul>
    </FadeScrollArea>
  );
}
