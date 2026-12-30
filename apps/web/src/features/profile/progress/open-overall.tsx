import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useId, useMemo } from "react";

import { useFilterData } from "@/features/filters/use-filter-data";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { type Count, percentLabel, seasonClassTable, withHeld } from "./shape-progress";

export function OpenOverall({
  id,
  catalogue,
  owned,
}: {
  id: string;
  catalogue: readonly ValidObjekt[];
  owned: readonly GridObjekt[];
}) {
  const { compareNewestSeason, compareClass } = useFilterData();
  const { seasons, classes } = useMemo(() => {
    const table = seasonClassTable(catalogue, owned, { compareNewestSeason, compareClass });
    return {
      seasons: withHeld(table.seasons, owned, compareNewestSeason),
      classes: table.classes,
    };
  }, [catalogue, owned, compareNewestSeason, compareClass]);

  return (
    <div id={id} className="grid gap-x-10 gap-y-5 px-1.5 pt-2 pb-4 @min-[48rem]:grid-cols-2">
      <CountList
        heading={m.progress_by_season()}
        rows={seasons.map((count) => ({ name: count.season, count, held: count.held }))}
      />
      <CountList
        heading={m.progress_by_class()}
        rows={classes.map((count) => ({ name: count.class, count }))}
      />
    </div>
  );
}

function CountList({
  heading,
  rows,
}: {
  heading: string;
  rows: { name: string; count: Count; held?: number }[];
}) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="@container">
      <h3 id={headingId} className="font-display mb-2 text-sm font-semibold">
        {heading}
      </h3>
      <ul className="flex flex-col gap-1.5">
        {rows.map(({ name, count: { collected, total }, held }) => (
          <li
            key={name}
            className={cn(
              "grid items-center gap-x-2.5 text-sm",
              held === undefined
                ? "grid-cols-[5.5rem_minmax(0,1fr)_3.25rem_5.5rem]"
                : "grid-cols-[5.5rem_minmax(0,1fr)_3.25rem] @min-[28rem]:grid-cols-[5.5rem_minmax(0,1fr)_3.25rem_5.5rem_5.5rem]",
            )}
          >
            <span>{name}</span>
            <span aria-hidden className="bg-secondary h-1.5 rounded-sm">
              {collected > 0 && (
                <span
                  className="bg-foreground block h-full min-w-0.5 rounded-sm"
                  style={{ width: `${(collected / total) * 100}%` }}
                />
              )}
            </span>
            <span className="text-right font-semibold tabular-nums">
              {percentLabel(collected, total, 1)}
            </span>
            <span
              className={cn(
                "text-muted-foreground text-xs tabular-nums",
                held === undefined
                  ? "text-right"
                  : "col-span-2 col-start-2 flex justify-between gap-3 @min-[28rem]:contents",
              )}
            >
              <span className="@min-[28rem]:text-right">
                {formatCount(collected)}/{formatCount(total)}
              </span>
              {held !== undefined && (
                <span className="@min-[28rem]:text-right">
                  {m.progress_held_count({ count: formatCount(held) })}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
