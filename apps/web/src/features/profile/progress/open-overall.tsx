import type { GridObjekt, ValidObjekt } from "@repo/lib/types/objekt";
import { useId, useMemo } from "react";

import { useFilterData } from "@/features/filters/use-filter-data";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { type Count, percentLabel, seasonClassTable } from "./shape-progress";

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
  const { seasons, classes } = useMemo(
    () => seasonClassTable(catalogue, owned, { compareNewestSeason, compareClass }),
    [catalogue, owned, compareNewestSeason, compareClass],
  );

  return (
    <div id={id} className="grid gap-x-10 gap-y-5 px-1.5 pt-2 pb-4 @min-[48rem]:grid-cols-2">
      <CountList
        heading={m.progress_by_season()}
        rows={seasons.map((count) => ({ name: count.season, count }))}
      />
      <CountList
        heading={m.progress_by_class()}
        rows={classes.map((count) => ({ name: count.class, count }))}
      />
    </div>
  );
}

function CountList({ heading, rows }: { heading: string; rows: { name: string; count: Count }[] }) {
  const headingId = useId();

  return (
    <section aria-labelledby={headingId}>
      <h3 id={headingId} className="mb-2 text-sm font-semibold">
        {heading}
      </h3>
      <ul className="flex flex-col gap-1.5">
        {rows.map(({ name, count: { collected, total } }) => (
          <li
            key={name}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)_3.25rem_5.5rem] items-center gap-2.5 text-sm"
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
            <span className="text-muted-foreground text-right text-xs tabular-nums">
              {formatCount(collected)}/{formatCount(total)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
