import { useLocation, useParams } from "@tanstack/react-router";

import { PageMain } from "@/components/layout/page-main";
import { PendingStatus } from "@/components/router/pending";
import { Skeleton } from "@/components/ui/skeleton";
import { FilterBarSkeleton } from "@/features/filters/filter-bar-skeleton";
import { useFilters } from "@/features/filters/use-filters";
import { ProfileListsSkeleton } from "@/features/list/profile-lists-skeleton";
import { CountedGridSkeleton } from "@/features/objekt/skeleton-grid";

import { ProfileStats } from "./profile-stats";
import { ProfileTabs } from "./profile-tabs";
import { MemberListSkeleton } from "./progress/member-list";
import { OverallPanel } from "./progress/overall-panel";
import { StatsSkeleton } from "./stats/stats-cards";
import { TradesSkeleton } from "./trades/trades-table";

export function ProfilePending() {
  const nickname = useParams({ strict: false, select: (params) => params.nickname });

  return (
    <PageMain>
      <PendingStatus />
      <ProfileHeaderSkeleton />
      <ProfileStats />
      {nickname === undefined ? null : <ProfileTabs nickname={nickname} />}
      <div className="flex min-h-svh flex-col gap-4.5">
        <TabSkeleton />
      </div>
    </PageMain>
  );
}

function ProfileHeaderSkeleton() {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 grow items-end gap-3.5">
        <Skeleton className="size-16 shrink-0 rounded-full" />
        <div className="flex min-w-0 grow flex-col">
          <Skeleton className="my-1 h-5 w-40" />
          <Skeleton className="my-1 h-3.5 w-32" />
          <Skeleton className="mt-1.5 mb-0.5 h-3 w-52 max-w-full" />
          <Skeleton className="mt-1.5 h-5 w-28" />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 max-md:w-full">
        <Skeleton className="size-8 rounded-lg sm:size-7" />
        <Skeleton className="size-8 rounded-lg sm:size-7" />
        <Skeleton className="h-8 w-24 rounded-lg sm:h-7" />
      </div>
    </div>
  );
}

const PROGRESS_CONTROL_WIDTHS = ["w-28", "w-26"];
const COLLECTION_CONTROL_WIDTHS = [
  "w-28",
  "w-23",
  "w-23 max-md:hidden",
  "w-26 max-md:hidden",
  "w-26",
  "w-33",
];

function TabSkeleton() {
  const tab = useLocation({ select: (location) => location.pathname.split("/")[2] });
  const picked = useFilters((filters) => filters.member?.length);

  switch (tab) {
    case "trades":
      return (
        <>
          <FilterBarSkeleton search={false} sort={false} columns={false} />
          <TradesSkeleton />
        </>
      );
    case "progress":
      return (
        <>
          <OverallPanel />
          {/* the Japanese labels take a fifth line on a phone, and the list mustn't move down */}
          <div className="max-md:in-[:lang(ja)]:min-h-48">
            <FilterBarSkeleton
              extraControlWidths={PROGRESS_CONTROL_WIDTHS}
              search={false}
              sort={false}
            />
          </div>
          <MemberListSkeleton picked={picked} />
        </>
      );
    case "stats":
      return (
        <>
          <FilterBarSkeleton search={false} sort={false} columns={false} />
          <StatsSkeleton />
        </>
      );
    case "list":
      return <ProfileListsSkeleton status={false} />;
    default:
      return (
        <>
          <FilterBarSkeleton extraControlWidths={COLLECTION_CONTROL_WIDTHS} />
          <CountedGridSkeleton status={false} />
        </>
      );
  }
}
