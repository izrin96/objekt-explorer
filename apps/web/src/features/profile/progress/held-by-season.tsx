import type { GridObjekt } from "@repo/lib/types/objekt";
import { useId, useMemo } from "react";

import { useFilterData } from "@/features/filters/use-filter-data";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { heldBySeason } from "./shape-progress";

export function HeldBySeason({ owned }: { owned: readonly GridObjekt[] }) {
  const { compareNewestSeason } = useFilterData();
  const headingId = useId();
  const seasons = useMemo(
    () => heldBySeason(owned, compareNewestSeason),
    [owned, compareNewestSeason],
  );
  const largest = seasons[0]?.held;
  if (largest === undefined) return null;

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="font-display mb-2 text-sm font-semibold">
        {m.progress_held_by_season()}
      </h2>
      <ul className="flex flex-col gap-1.5">
        {seasons.map(({ season, held }) => (
          <li
            key={season}
            className="grid grid-cols-[5.5rem_minmax(0,1fr)_4.5rem] items-center gap-2.5 text-sm"
          >
            <span>{season}</span>
            <span aria-hidden className="h-1.5">
              <span
                className="bg-foreground/50 block h-full min-w-0.5 rounded-sm"
                style={{ width: `${(held / largest) * 100}%` }}
              />
            </span>
            <span className="text-right text-xs tabular-nums">{formatCount(held)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
