import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";
import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";

import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { AddToListMenuItem } from "@/features/list/add-to-list-menu-item";
import { ObjektCard } from "@/features/objekt/objekt-card";
import { ObjektCardMenu } from "@/features/objekt/objekt-card-menu";
import { ObjektGrid } from "@/features/objekt/objekt-grid";
import { copiesIn } from "@/features/objekt/objekt-utils";
import { allReprints, stackFront } from "@/features/objekt/reprint";
import { FOCUS_RING } from "@/lib/a11y";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import type { ClassGroup, MemberSeason, Tally } from "./shape-progress";

export function TallyValue({ row }: { row: Tally }) {
  return (
    <>
      <b className="text-foreground font-semibold">{row.owned}</b>/{row.total} ({row.pct.toFixed(1)}
      %)
    </>
  );
}

export function ClassCard({
  group,
  section,
  columns,
  open,
  onToggle,
  onOpen,
  ownedBySlug,
  showActions,
}: {
  group: ClassGroup;
  section: MemberSeason;
  columns: number;
  open: boolean;
  onToggle: () => void;
  onOpen: (objekt: ValidObjekt) => void;
  ownedBySlug: ReadonlyMap<string, GridObjekt[]>;
  showActions: boolean;
}) {
  const complete = group.pct >= 100;

  return (
    <Collapsible open={open} onOpenChange={onToggle} className="flex flex-col">
      <CollapsibleTrigger
        className={cn(
          FOCUS_RING,
          "bg-card hover:bg-secondary/60 grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg border px-3.5 py-3 text-left text-sm transition-colors",
          "sm:grid-cols-[7.5rem_minmax(0,1fr)_auto]",
          open && "bg-secondary/40",
        )}
      >
        <span className="flex items-center gap-2 font-medium max-sm:col-span-full">
          <span className="grid size-2.5 flex-none place-items-center">
            {complete && (
              <>
                <CheckIcon weight="bold" className="text-muted-foreground size-2.5" aria-hidden />
                <span className="sr-only">{m.progress_class_complete({ class: group.class })}</span>
              </>
            )}
          </span>
          <span className="truncate">{group.class}</span>
        </span>

        <span className="bg-secondary block h-2 overflow-hidden rounded-sm">
          <i
            className="block h-full rounded-sm"
            style={{ width: `${Math.max(group.pct, 1.2)}%`, background: section.color }}
          />
        </span>

        <span className="text-muted-foreground flex items-center gap-1.5 text-xs tabular-nums">
          <TallyValue row={group} />
          <CaretDownIcon
            className={cn(
              "size-3.5 shrink-0 opacity-60 transition-transform motion-reduce:transition-none",
              open && "rotate-180",
            )}
          />
        </span>
      </CollapsibleTrigger>

      <CollapsiblePanel
        role="region"
        aria-label={m.progress_section_aria({ section: section.key, class: group.class })}
        className="-mx-1 px-1 motion-reduce:transition-none"
      >
        <ObjektGrid columns={columns} className="mt-3">
          {group.items.map((item) => {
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
      </CollapsiblePanel>
    </Collapsible>
  );
}
