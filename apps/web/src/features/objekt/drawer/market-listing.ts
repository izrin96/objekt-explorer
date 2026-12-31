import type { CardInput, ChatTarget } from "@repo/api/schemas/chat";
import type {
  MarketListing,
  MarketStatsOutput,
  PriceHistoryOutput,
  ViewerMarketListing,
} from "@repo/api/schemas/market";
import { floorChange } from "@repo/api/schemas/price-history";
import { truncateAddress } from "@repo/lib/address";
import { OBJEKT_VERSIONS, type ObjektVersion } from "@repo/lib/reprint";
import { endOfDay, subYears } from "date-fns";

import { formatUtcDay } from "@/features/market/format-utc-day";
import { type HistoryPoint, toRows } from "@/features/market/price-history-rows";
import type { SalePrice } from "@/features/offers/buy-label";
import type { OfferStart } from "@/features/offers/offer-link";
import { isSameAddress } from "@/lib/address";
import { formatCount } from "@/lib/number";
import { m } from "@/paraglide/messages";

const TREND_MIN_RECORDS = 7;

/** Cosmo gives an unnamed profile its own address as the nickname. */
export function sellerOf(item: Pick<MarketListing, "list">) {
  const address = item.list.profile?.address ?? null;
  const rawNickname = item.list.profile?.nickname ?? null;
  const nickname = isSameAddress(rawNickname, address) ? null : rawNickname;
  const name = nickname ?? (address ? truncateAddress(address.toLowerCase()) : undefined);
  return { address, nickname, name };
}

export function offerStartOf(item: MarketListing, slug: string): Omit<OfferStart, "from"> | null {
  const profile = item.list.profile;
  if (!profile) return null;
  return {
    handle: profile.address.toLowerCase(),
    to: { list: item.list.slug },
    startList: item.list.slug,
    ask: { collectionSlug: slug, objektId: item.objektId, serial: item.serial },
  };
}

export const messageRequest = (item: MarketListing, slug: string): [ChatTarget, CardInput] => [
  { kind: "list", slug: item.list.slug },
  {
    kind: "objekt",
    collectionSlug: slug,
    objektId: item.objektId ?? undefined,
    listSlug: item.list.slug,
  },
];

export const isOwnListing = (
  item: Pick<MarketListing, "list">,
  listSlugs: ReadonlySet<string>,
  addresses: readonly string[],
) =>
  listSlugs.has(item.list.slug) ||
  addresses.some((address) => isSameAddress(address, item.list.profile?.address));

export const rowContact = (
  item: Pick<ViewerMarketListing, "messageable">,
  own: boolean,
): "open" | "closed" | "none" => (own ? "none" : item.messageable ? "open" : "closed");

export const listingSalePrice = ({
  isQyop,
  price,
  currency,
}: Pick<MarketListing, "isQyop" | "price" | "currency">): SalePrice =>
  !isQyop && price !== null && currency !== null ? { amount: price, currency } : null;

export function listingPrice(
  item: Pick<MarketListing, "isQyop" | "price" | "currency" | "usdPrice">,
  viewerCurrency: string,
  formatListed: (amount: number, code: string) => string,
  formatUsd: (usd: number) => string,
) {
  const sale = listingSalePrice(item);
  const label = item.isQyop
    ? m.objekt_qyop()
    : sale
      ? formatListed(sale.amount, sale.currency)
      : "—";
  const converted =
    sale && sale.currency !== viewerCurrency && item.usdPrice !== null
      ? formatUsd(item.usdPrice)
      : null;
  return { label, priced: sale !== null, converted };
}

export const isClearWithoutYear = (date: Date, now: number) => date > endOfDay(subYears(now, 1));

export const onTradeText = (counts: { have: number; want: number }) =>
  counts.have === 0 && counts.want === 0
    ? null
    : [
        m.objekt_market_on_trade(),
        counts.have > 0 ? m.objekt_market_on_trade_have({ count: formatCount(counts.have) }) : null,
        counts.want > 0 ? m.objekt_market_on_trade_want({ count: formatCount(counts.want) }) : null,
      ]
        .filter((part) => part !== null)
        .join(" · ");

export const trackingText = (
  tracking: Pick<NonNullable<PriceHistoryOutput["tracking"]>, "since" | "snapshots">,
  today: string,
) =>
  tracking.snapshots === 1 && tracking.since === today
    ? m.objekt_market_tracking_started({ date: formatUtcDay(tracking.since) })
    : m.objekt_market_tracking_since({ date: formatUtcDay(tracking.since) });

const UNLISTED = { total: 0, floorPrice: null, medianPrice: null, maxPrice: null, sellers: 0 };

/**
 * What the Market tab shows for the picked version. `hasReprint`, a day of the history counted an
 * RS, is undefined until the history is in.
 */
export function tabFigures(
  stats: MarketStatsOutput | undefined,
  picked: ObjektVersion | "all",
  hasReprint: boolean | undefined,
) {
  const versions = stats?.versions;
  const versioned = (versions?.reprint.total ?? 0) > 0;
  const offered = versioned || hasReprint === true;
  // until it is known, the pick stands, or the listings would be asked for twice
  const known = offered || (stats !== undefined && hasReprint !== undefined);
  const shown = offered || !known ? picked : "all";
  if (shown !== "all") {
    // without `versions` every listing is an original
    const own = versions?.[shown] ?? (shown === "original" ? stats : UNLISTED);
    return { versioned, offered, shown, figures: known ? own : undefined, floors: null };
  }

  const floors = versioned
    ? OBJEKT_VERSIONS.flatMap((version) => {
        const side = versions?.[version];
        return side && side.total > 0 ? [{ version, floorPrice: side.floorPrice }] : [];
      })
    : null;
  // a copy too new to be marked may be an RS, so it can't set a price beside a known original
  const figures =
    stats && !versioned && versions && versions.original.total > 0
      ? { ...versions.original, total: stats.total, sellers: stats.sellers }
      : stats;
  return { versioned, offered, shown, figures, floors };
}

export function floorTrend(points: HistoryPoint[], liveFloor: number | null, today: string) {
  const trending = points.length >= TREND_MIN_RECORDS;
  const change = trending && points[0] ? floorChange(points[0].floorUsd, liveFloor) : null;
  const sparkline = trending
    ? toRows(points, null, today, (usd) => usd).map((row) => row.floor)
    : null;
  return { change, sparkline };
}

/** The trend beside the History row. On All, a history that counted an RS shows none. */
export function tabTrend(
  { shown, offered }: { shown: ObjektVersion | "all"; offered: boolean },
  points: HistoryPoint[],
  liveFloor: number | null,
  today: string,
) {
  return shown === "all" && offered
    ? { change: null, sparkline: null }
    : floorTrend(points, liveFloor, today);
}
