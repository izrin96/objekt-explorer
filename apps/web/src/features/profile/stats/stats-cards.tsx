import type { ReactNode } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { m } from "@/paraglide/messages";

function StatsCard({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="gap-1 p-4 pb-0">
        <CardTitle className="font-display text-base">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="p-4">{children}</CardContent>
    </Card>
  );
}

export function StatsCards({
  member,
  season,
  progress,
}: {
  member: ReactNode;
  season: ReactNode;
  progress: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,520px),1fr))] gap-4">
      <StatsCard
        title={m.stats_breakdown_member_title()}
        description={m.stats_breakdown_member_description()}
      >
        {member}
      </StatsCard>
      <StatsCard
        title={m.stats_breakdown_season_title()}
        description={m.stats_breakdown_season_description()}
      >
        {season}
      </StatsCard>
      <StatsCard
        title={m.stats_member_progress_title()}
        description={m.stats_member_progress_description()}
      >
        {progress}
      </StatsCard>
    </div>
  );
}

export function StatsSkeleton() {
  const chart = <Skeleton className="h-112.5" />;
  return <StatsCards member={chart} season={chart} progress={chart} />;
}
