import { CaretDownIcon, CaretUpIcon, StorefrontIcon } from "@phosphor-icons/react";
import type { SortBy } from "@repo/api/schemas/market";
import { utcDate } from "@repo/api/schemas/price-history";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import { InfiniteSentinel } from "@/components/shared/infinite-sentinel";
import { WidgetBoundary } from "@/components/shared/widget-boundary";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { useStartConversation } from "@/features/chat/use-start-conversation";
import { PriceDelta } from "@/features/market/price-delta";
import { PriceSparkline } from "@/features/market/price-sparkline";
import { useOpenOffer } from "@/features/offers/use-open-offer";
import { useCurrency } from "@/features/settings/use-currency";
import { LoadError } from "@/features/trade/load-error";
import { useUserLists, useUserProfiles } from "@/features/user/hooks";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

import { marketListingsOptions, marketStatsOptions, priceHistoryOptions } from "../queries";
import {
  floorTrend,
  isOwnListing,
  messageRequest,
  offerStartOf,
  rowContact,
  trackingText,
} from "./market-listing";
import { MarketRow } from "./market-row";
import { OnTradeLine } from "./on-trade-line";
import { headRowClass, ScrollTable } from "./scroll-table";
import { nextSort } from "./sort-state";
import { SortableHeader, SortButton, type SortState } from "./sortable-header";
import { type Stat, StatRow } from "./stat-row";

const PriceHistoryChart = lazy(() =>
  import("@/features/market/price-history-chart").then((mod) => ({
    default: mod.PriceHistoryChart,
  })),
);

export function MarketPanel({
  slug,
  onOpenSerial,
}: {
  slug: string;
  onOpenSerial: (serial: number) => void;
}) {
  const [sort, setSort] = useState<SortState<SortBy>>({ key: "createdAt", dir: "desc" });
  const { currency, formatUsd } = useCurrency();

  const stats = useQuery(marketStatsOptions(slug));
  const history = useQuery(priceHistoryOptions(slug, "30d"));
  const [historyOpen, setHistoryOpen] = useState(false);
  const openOffer = useOpenOffer();
  const { start } = useStartConversation();
  const listings = useInfiniteQuery(marketListingsOptions(slug, sort.key, sort.dir));

  const toggle = (key: SortBy) =>
    setSort((prev) => nextSort(prev, key, key === "price" ? "asc" : "desc"));

  const liveFloor = stats.data?.floorPrice ?? null;
  const points = history.data?.points ?? [];
  const tracking = history.data?.tracking ?? null;
  const today = utcDate(new Date(history.dataUpdatedAt));
  const { change, sparkline } = floorTrend(points, liveFloor, today);

  const price = (usd: number | null | undefined) =>
    stats.data ? (usd == null ? "—" : formatUsd(usd)) : null;

  const figures: Stat[] = [
    {
      label: m.objekt_market_floor(),
      value: price(liveFloor),
      detail: change === null ? undefined : <PriceDelta change={change} />,
    },
    {
      label: m.objekt_market_listings(),
      value: stats.data ? formatCount(stats.data.total) : null,
    },
    {
      label: m.objekt_market_sellers(),
      value: stats.data ? formatCount(stats.data.sellers) : null,
    },
    { label: m.objekt_market_median(), value: price(stats.data?.medianPrice) },
    { label: m.objekt_market_highest(), value: price(stats.data?.maxPrice) },
  ];

  const statsFailed = stats.isError && !stats.data;
  const listingsFailed = listings.isError && !listings.data;
  const retry = () => {
    if (statsFailed) void stats.refetch();
    if (listingsFailed) void listings.refetch();
  };

  const items = listings.data?.pages.flatMap((page) => page.items) ?? [];
  const myListSlugs = new Set(useUserLists().map((list) => list.slug));
  const myAddresses = useUserProfiles().map((profile) => profile.address);

  return (
    <div className="flex flex-col gap-4">
      {statsFailed ? (
        <LoadError bordered={false} onRetry={retry} />
      ) : (
        <StatRow stats={figures} className="grid-cols-2 @md:grid-cols-3" />
      )}
      {tracking && (
        <Collapsible
          open={historyOpen}
          onOpenChange={setHistoryOpen}
          className="flex flex-col gap-3"
        >
          <CollapsibleTrigger className="hover:bg-secondary/60 focus-visible:ring-ring flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-sm outline-none focus-visible:ring-2">
            <span className="shrink-0">{m.objekt_market_history()}</span>
            <span className="text-muted-foreground flex min-w-0 flex-1 items-center justify-end gap-2 text-xs">
              {sparkline ? (
                <>
                  {m.objekt_market_floor_trend()}
                  <PriceSparkline values={sparkline} />
                </>
              ) : (
                trackingText(tracking, today)
              )}
            </span>
            {historyOpen ? (
              <CaretUpIcon className="text-muted-foreground size-4 shrink-0" aria-hidden />
            ) : (
              <CaretDownIcon className="text-muted-foreground size-4 shrink-0" aria-hidden />
            )}
          </CollapsibleTrigger>
          <CollapsiblePanel className="-m-1 p-1 motion-reduce:transition-none">
            <WidgetBoundary resetKey={slug} className="h-56">
              <Suspense fallback={<Skeleton className="h-56 rounded-lg" />}>
                <PriceHistoryChart slug={slug} since={tracking.since} liveFloor={liveFloor} />
              </Suspense>
            </WidgetBoundary>
          </CollapsiblePanel>
        </Collapsible>
      )}
      <OnTradeLine slug={slug} />

      {listings.isPending ? (
        <div className="flex flex-col gap-1.5">
          <PendingStatus />
          <Skeleton className="h-9 rounded-lg" />
          <Skeleton className="h-9 rounded-lg" />
          <Skeleton className="h-9 rounded-lg" />
        </div>
      ) : listingsFailed ? (
        !statsFailed && <LoadError bordered={false} onRetry={retry} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={StorefrontIcon}
          title={m.objekt_market_empty()}
          hint={m.objekt_market_empty_hint()}
          bordered={false}
        />
      ) : (
        <div className="flex flex-col gap-1.5">
          <ScrollTable
            label={m.objekt_market_listings()}
            className="max-sm:[&_td]:px-1.5 max-sm:[&_th]:px-1.5"
          >
            <thead>
              <tr className={headRowClass}>
                <th scope="col" className="px-3 py-2 text-left font-medium">
                  {m.objekt_serial()}
                </th>
                <th scope="col" className="w-full px-3 py-2 text-left font-medium">
                  {m.objekt_market_seller()}
                </th>
                <SortableHeader
                  sort={sort}
                  column="createdAt"
                  onToggle={toggle}
                  className="max-sm:hidden"
                >
                  {m.objekt_date()}
                </SortableHeader>
                <SortableHeader
                  sort={sort}
                  column="price"
                  onToggle={toggle}
                  className="text-right"
                  extra={
                    <div className="sm:hidden">
                      <SortButton sort={sort} column="createdAt" onToggle={toggle} pressable>
                        {m.objekt_date()}
                      </SortButton>
                    </div>
                  }
                >
                  {m.list_manage_objekt_set_price_label()}
                </SortableHeader>
                <th scope="col" className="w-10">
                  <span className="sr-only">{m.objekt_market_actions()}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const contact = rowContact(item, isOwnListing(item, myListSlugs, myAddresses));
                const offerStart = offerStartOf(item, slug);
                return (
                  <MarketRow
                    key={item.id}
                    item={item}
                    currency={currency}
                    formatUsd={formatUsd}
                    onOpenSerial={onOpenSerial}
                    closed={contact === "closed"}
                    actions={
                      contact === "open"
                        ? {
                            message: () => start(...messageRequest(item, slug)),
                            offer: offerStart && (() => openOffer(offerStart)),
                          }
                        : null
                    }
                  />
                );
              })}
            </tbody>
          </ScrollTable>

          <InfiniteSentinel
            label={m.infinite_query_load_more_aria()}
            hasNextPage={listings.hasNextPage}
            isFetchingNextPage={listings.isFetchingNextPage}
            isError={listings.isFetchNextPageError}
            fetchNextPage={() => void listings.fetchNextPage()}
          />
        </div>
      )}
    </div>
  );
}
