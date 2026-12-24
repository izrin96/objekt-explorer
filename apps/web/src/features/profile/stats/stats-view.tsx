import { ChartPieSliceIcon } from "@phosphor-icons/react";
import type { GridObjekt } from "@repo/lib/types/objekt";
import { useMemo } from "react";
import { Pie, PieChart } from "recharts";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import { WidgetBoundary } from "@/components/shared/widget-boundary";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { LONG_TAIL } from "@/features/filters/long-tail";
import { useMemberColor } from "@/features/filters/member-colors";
import { EmptyStateReset } from "@/features/filters/reset-button";
import { useFilterData } from "@/features/filters/use-filter-data";
import { useResetFilters } from "@/features/filters/use-filters";
import { m } from "@/paraglide/messages";

import { CheckpointPopover } from "../checkpoint-popover";
import { ProfileToolbar } from "../profile-toolbar";
import { MemberProgressChart } from "../progress/member-progress-chart";
import { memberProgress, rankableMembers } from "../progress/shape-progress";
import { useChartMembers } from "../progress/use-chart-members";
import { useProfile } from "../use-profile";
import { isSpinAddress, useProfileCatalogue } from "../use-profile-objekts";
import { StatsCards, StatsSkeleton } from "./stats-cards";

type Slice = { name: string; count: number; percentage: number; fill: string };

function seasonFill(season: string): string {
  return `var(--season-${season.replace(/\d+$/, "").toLowerCase()})`;
}

function toSlices(
  names: readonly string[],
  counts: ReadonlyMap<string, number>,
  fill: (name: string) => string,
): Slice[] {
  const total = names.reduce((sum, name) => sum + (counts.get(name) ?? 0), 0);
  return names
    .map((name) => {
      const count = counts.get(name) ?? 0;
      return {
        name,
        count,
        percentage: total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0,
        fill: fill(name),
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function tally(objekts: readonly GridObjekt[], keys: (objekt: GridObjekt) => readonly string[]) {
  const counts = new Map<string, number>();
  for (const objekt of objekts) {
    for (const key of keys(objekt)) counts.set(key, (counts.get(key) ?? 0) + (objekt.copies ?? 1));
  }
  return counts;
}

const PIE_CONFIG = {} satisfies ChartConfig;

function BreakdownPie({ data, label }: { data: Slice[]; label: string }) {
  return (
    <ChartContainer config={PIE_CONFIG} className="aspect-auto h-112.5 w-full">
      <PieChart>
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideLabel
              formatter={(value, _name, item) => {
                const row = data.find((candidate) => candidate.name === item.payload?.name);
                if (!row) return null;
                return (
                  <>
                    <div
                      className="ring-foreground/15 size-2.5 shrink-0 rounded-full bg-(--swatch) ring-1"
                      style={{ "--swatch": row.fill }}
                    />
                    <div className="flex flex-1 items-center justify-between gap-2 leading-none">
                      <span className="text-foreground">{row.name}</span>
                      <span className="text-foreground font-medium tabular-nums">
                        {row.percentage}% ({String(value)})
                      </span>
                    </div>
                  </>
                );
              }}
            />
          }
        />
        <Pie
          animationBegin={0}
          animationDuration={500}
          startAngle={90}
          endAngle={-270}
          data={data}
          dataKey="count"
          nameKey="name"
          aria-label={label}
        />
      </PieChart>
    </ChartContainer>
  );
}

export function StatsView() {
  const { owned, catalogue, filters, isPending } = useProfileCatalogue();
  const profile = useProfile();
  const memberColor = useMemberColor();
  const members = useChartMembers();
  const { seasons } = useFilterData();
  const reset = useResetFilters();

  const byMember = useMemo(
    () =>
      toSlices(
        members.map((member) => member.name),
        tally(owned, (objekt) => objekt.members),
        memberColor,
      ),
    [owned, members, memberColor],
  );
  const bySeason = useMemo(
    () =>
      toSlices(
        seasons,
        tally(owned, (objekt) => [objekt.season]),
        seasonFill,
      ),
    [owned, seasons],
  );
  const progress = useMemo(() => {
    const ownedSlugs = new Set(owned.map((objekt) => objekt.slug));
    const ranked = rankableMembers(members, filters.member);
    return memberProgress(catalogue, ownedSlugs, ranked).toSorted(
      (a, b) => b.pct - a.pct || b.total - a.total,
    );
  }, [owned, catalogue, members, filters.member]);

  return (
    <>
      <ProfileToolbar
        longTail={LONG_TAIL.stats}
        showSearch={false}
        showSort={false}
        showColumns={false}
        extra={isSpinAddress(profile.address) ? undefined : <CheckpointPopover />}
      />

      {isPending ? (
        <>
          <PendingStatus />
          <StatsSkeleton />
        </>
      ) : owned.length === 0 ? (
        <EmptyState
          icon={ChartPieSliceIcon}
          title={m.stats_empty_title()}
          hint={m.stats_empty_hint()}
          action={<EmptyStateReset onReset={reset} />}
        />
      ) : (
        <StatsCards
          member={
            <WidgetBoundary>
              <BreakdownPie data={byMember} label={m.stats_breakdown_member_title()} />
            </WidgetBoundary>
          }
          season={
            <WidgetBoundary>
              <BreakdownPie data={bySeason} label={m.stats_breakdown_season_title()} />
            </WidgetBoundary>
          }
          progress={
            <WidgetBoundary>
              <MemberProgressChart rows={progress} />
            </WidgetBoundary>
          }
        />
      )}
    </>
  );
}
