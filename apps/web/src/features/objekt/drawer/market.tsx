import { CaretDownIcon, CaretUpIcon, StorefrontIcon } from "@phosphor-icons/react";
import type { SortBy } from "@repo/api/schemas/market";
import { type PriceHistoryRange, utcDate } from "@repo/api/schemas/price-history";
import type { ObjektVersion } from "@repo/lib/reprint";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { lazy, Suspense, useState } from "react";

import { PendingStatus } from "@/components/router/pending";
import { EmptyState } from "@/components/shared/empty-state";
import { InfiniteSentinel } from "@/components/shared/infinite-sentinel";
import { WidgetBoundary } from "@/components/shared/widget-boundary";
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { useStartConversation } from "@/features/chat/use-start-conversation";
import { SingleSelect } from "@/features/filters/single-select";
import { versionOptions } from "@/features/filters/version-filter";
import { PriceDelta } from "@/features/market/price-delta";
import { PriceSparkline } from "@/features/market/price-sparkline";
import { useOpenOffer } from "@/features/offers/use-open-offer";
import { useCurrency } from "@/features/settings/use-currency";
import { LoadError } from "@/features/trade/load-error";
import { useUserLists, useUserProfiles } from "@/features/user/hooks";
import { formatCount } from "@/lib/number";
import { cn } from "@/lib/utils";
import { m } from "@/paraglide/messages";

import { LineVersion } from "../price-lines";
import { marketListingsOptions, marketStatsOptions, priceHistoryOptions } from "../queries";
import {
  isOwnListing,
  messageRequest,
  offerStartOf,
  rowContact,
  tabFigures,
  tabTrend,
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
  version,
  onVersionChange,
  onOpenSerial,
}: {
  slug: string;
  version: ObjektVersion | "all";
  onVersionChange: (version: ObjektVersion | "all") => void;
  onOpenSerial: (serial: number) => void;
}) {
  const [sort, setSort] = useState<SortState<SortBy>>({ key: "createdAt", dir: "desc" });
  const { currency, formatUsd } = useCurrency();

  const stats = useQuery(marketStatsOptions(slug));
  const history = useQuery(priceHistoryOptions(slug, "30d"));
  const hasReprint = history.isPending ? undefined : (history.data?.tracking?.hasReprint ?? false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRange, setHistoryRange] = useState<PriceHistoryRange>("30d");
  const openOffer = useOpenOffer();
  const { start } = useStartConversation();
  const { offered, shown, figures, floors } = tabFigures(stats.data, version, hasReprint);
  const shownVersion = shown === "all" ? undefined : shown;
  const versionSettled = !shownVersion || offered || (!stats.isPending && !history.isPending);
  const listings = useInfiniteQuery({
    ...marketListingsOptions(slug, sort.key, sort.dir, shownVersion),
    enabled: versionSettled,
  });
  // on All this is the query above
  const shownHistory = useQuery(priceHistoryOptions(slug, "30d", shownVersion));

  const toggle = (key: SortBy) =>
    setSort((prev) => nextSort(prev, key, key === "price" ? "asc" : "desc"));

  const tracking = shownHistory.data?.tracking ?? null;
  const today = utcDate(new Date(shownHistory.dataUpdatedAt));
  const { change, sparkline } = tabTrend(
    { shown, offered },
    shownHistory.data?.points ?? [],
    figures?.floorPrice ?? null,
    today,
  );
  // on All, one live floor can't stand beside records that counted both
  const countsBothVersions = !shownVersion && offered;

  const price = (usd: number | null | undefined) =>
    figures ? (usd == null ? "—" : formatUsd(usd)) : null;

  const tiles: Stat[] = [
    {
      label: m.objekt_market_floor(),
      value: floors ? (
        <span className="flex flex-col gap-0.5">
          {floors.map(({ version, floorPrice }) => (
            <span key={version} className="flex items-baseline gap-1.5">
              <LineVersion version={version} className="text-xs font-normal" />
              {price(floorPrice)}
            </span>
          ))}
        </span>
      ) : (
        price(figures?.floorPrice)
      ),
      detail: change === null ? undefined : <PriceDelta change={change} />,
    },
    {
      label: m.objekt_market_listings(),
      value: figures ? formatCount(figures.total) : null,
    },
    {
      label: m.objekt_market_sellers(),
      value: figures ? formatCount(figures.sellers) : null,
    },
  ];
  // one median or highest price over both versions would mix them
  if (!floors) {
    tiles.push(
      { label: m.objekt_market_median(), value: price(figures?.medianPrice) },
      { label: m.objekt_market_highest(), value: price(figures?.maxPrice) },
    );
  }

  const statsFailed = stats.isError && !stats.data;
  const listingsFailed = listings.isError && !listings.data;
  const retry = () => {
    if (statsFailed) void stats.refetch();
    if (listingsFailed) void listings.refetch();
    if (shownHistory.isLoadingError) void shownHistory.refetch();
  };

  const items = listings.data?.pages.flatMap((page) => page.items) ?? [];
  const stale = (offered || version !== "all") && listings.isPlaceholderData;
  const myListSlugs = new Set(useUserLists().map((list) => list.slug));
  const myAddresses = useUserProfiles().map((profile) => profile.address);

  return (
    <div className="flex flex-col gap-4">
      {(offered || (versionSettled && shownVersion)) && (
        <div className="flex">
          <SingleSelect<ObjektVersion | "all">
            label={m.filter_version()}
            options={versionOptions()}
            value={shown}
            defaultValue="all"
            onChange={onVersionChange}
            // clears the sticky tabs when focus scrolls this into view
            className="scroll-mt-12"
          />
        </div>
      )}
      {statsFailed ? (
        <LoadError bordered={false} onRetry={retry} />
      ) : (
        <StatRow stats={tiles} className="grid-cols-2 @md:grid-cols-3" />
      )}
      {versionSettled && (shownVersion || offered) && shownHistory.isPending && (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-9.5 rounded-lg" />
          {historyOpen && <Skeleton className="h-72 rounded-lg" />}
        </div>
      )}
      {versionSettled &&
        (shownVersion || offered) &&
        shownHistory.isLoadingError &&
        !statsFailed && <LoadError bordered={false} onRetry={() => void shownHistory.refetch()} />}
      {versionSettled && tracking && (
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
                <PriceHistoryChart
                  slug={slug}
                  version={shownVersion}
                  countsBothVersions={countsBothVersions}
                  since={tracking.since}
                  picked={historyRange}
                  onPick={setHistoryRange}
                  liveFloor={countsBothVersions ? null : (figures?.floorPrice ?? null)}
                />
              </Suspense>
            </WidgetBoundary>
          </CollapsiblePanel>
        </Collapsible>
      )}
      <OnTradeLine slug={slug} />

      {listings.isPending || (stale && items.length === 0) ? (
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
          hint={shown === "all" ? m.objekt_market_empty_hint() : undefined}
          bordered={false}
        />
      ) : (
        <div
          aria-busy={stale || undefined}
          className={cn("flex flex-col gap-1.5", stale && "opacity-60")}
        >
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
