import type { ReactNode } from "react";

import { Meter, MeterIndicator, MeterTrack } from "@/components/ui/meter";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { type Count, floorPercent, percentLabel } from "./shape-progress";

export type OverallTotals = Count & { held: number };

/** The counts in scope. Without `totals` it is its own skeleton, so the two can't differ in size. */
export function OverallPanel({ totals }: { totals?: OverallTotals }) {
  const label = totals && percentLabel(totals.collected, totals.total, 1);
  const collected =
    totals &&
    m.progress_collected_value({
      owned: formatCount(totals.collected),
      total: formatCount(totals.total),
    });

  return (
    <section className="bg-card rounded-lg border px-4 py-3.5">
      <h2 className="font-display text-foreground/80 mb-2.5 text-sm font-semibold">
        {m.progress_overall()}
      </h2>
      {totals ? (
        <div aria-hidden className="text-3xl leading-none font-semibold tracking-tight">
          {label}
        </div>
      ) : (
        <Skeleton aria-hidden className="h-7.5 w-24" />
      )}
      {totals ? (
        <Meter
          value={floorPercent(totals.collected, totals.total, 1) ?? 0}
          aria-label={m.progress_overall()}
          getAriaValueText={() => `${label}, ${collected}`}
          className="mt-2.5"
        >
          <MeterTrack className="bg-secondary h-1.5 rounded-sm">
            <MeterIndicator
              className={totals.collected > 0 ? "bg-foreground min-w-0.5 rounded-sm" : "hidden"}
            />
          </MeterTrack>
        </Meter>
      ) : (
        <Skeleton aria-hidden className="mt-2.5 h-1.5" />
      )}
      <dl className="mt-3 grid grid-cols-2 gap-x-4">
        <Fact term={m.progress_collected()} hint={m.progress_collected_hint()} value={collected} />
        <Fact
          term={m.progress_held()}
          hint={m.progress_held_hint()}
          value={totals && formatCount(totals.held)}
        />
      </dl>
    </section>
  );
}

function Fact({ term, hint, value }: { term: string; hint: string; value: ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground text-xs">{term}</dt>
      <dd className="text-base font-semibold">
        {value ?? (
          <Skeleton aria-hidden className="w-24 text-transparent select-none">
            0
          </Skeleton>
        )}
      </dd>
      <dd className="text-muted-foreground text-xs">{hint}</dd>
    </div>
  );
}
