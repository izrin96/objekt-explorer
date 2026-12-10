import type { ActivityItem, ActivityParams, ActivityType } from "@repo/api/schemas/activity";
import { Addresses } from "@repo/lib";

import type { useCanonicalFilters } from "@/features/filters/use-filters";
import type { EventKind } from "@/features/objekt/drawer/timeline-events";

type Filters = ReturnType<typeof useCanonicalFilters>;

export type LiveFeed = {
  key: ActivityParams;
  rows: ActivityItem[];
  queued: ActivityItem[];
  newIds: ReadonlySet<string>;
  rewards: ReadonlyMap<string, LiveReward>;
  clock: number;
};

type LiveReward = Pick<ActivityItem, "transfer" | "objekt">;

export function emptyFeed(key: ActivityParams): LiveFeed {
  return { key, rows: [], queued: [], newIds: new Set(), rewards: new Map(), clock: 0 };
}

export const LIVE_CAP = 500;

export function exceedsCap(feed: LiveFeed, incoming: number): boolean {
  return feed.rows.length + feed.queued.length + incoming > LIVE_CAP;
}

export function getEventKind(from: string, to: string): EventKind {
  if (from === Addresses.NULL) return "mint";
  if (to === Addresses.SPIN) return "spin";
  return "transfer";
}

export function matchesFilters(
  item: ActivityItem,
  type: ActivityType,
  artist: string[],
  filters: Filters,
): boolean {
  if (type !== "all" && getEventKind(item.transfer.from, item.transfer.to) !== type) return false;
  if (
    artist.length > 0 &&
    !artist.some((a) => a.toLowerCase() === item.objekt.artist.toLowerCase())
  )
    return false;
  if (
    filters.member !== undefined &&
    !filters.member.some((name) => item.objekt.members.includes(name))
  )
    return false;
  if (filters.season !== undefined && !filters.season.includes(item.objekt.season)) return false;
  if (filters.class !== undefined && !filters.class.includes(item.objekt.class)) return false;
  if (filters.on_offline !== undefined && !filters.on_offline.includes(item.objekt.onOffline))
    return false;
  if (filters.collection !== undefined && !filters.collection.includes(item.objekt.collectionNo))
    return false;
  return true;
}

export function addToFeed(
  prev: LiveFeed,
  key: ActivityParams,
  fresh: ActivityItem[],
  firstPage: ActivityItem[],
  held: boolean,
): LiveFeed {
  if (prev.key !== key) return prev;

  const seen = new Set(
    [...prev.rows, ...prev.queued, ...firstPage].map((item) => item.transfer.id),
  );
  const added = fresh.filter((item) => !seen.has(item.transfer.id));
  if (added.length === 0) return prev;

  return {
    ...prev,
    rows: held ? prev.rows : [...added, ...prev.rows],
    queued: held ? [...added, ...prev.queued] : prev.queued,
    newIds: held ? prev.newIds : new Set(added.map((item) => item.transfer.id)),
  };
}

export function releaseQueued(prev: LiveFeed): LiveFeed {
  return prev.queued.length === 0
    ? prev
    : {
        ...prev,
        rows: [...prev.queued, ...prev.rows],
        queued: [],
        newIds: new Set(prev.queued.map((item) => item.transfer.id)),
      };
}

export function mergeRows(live: ActivityItem[], paged: ActivityItem[]): ActivityItem[] {
  const pagedIds = new Set(paged.map((item) => item.transfer.id));
  return [...live.filter((item) => !pagedIds.has(item.transfer.id)), ...paged];
}

export function restartFeed(
  prev: LiveFeed,
  key: ActivityParams,
  firstPage: ActivityItem[],
): LiveFeed {
  const rewards = new Map<string, LiveReward>();
  for (const item of firstPage) {
    const reward = prev.rewards.get(item.transfer.id);
    if (reward) rewards.set(item.transfer.id, reward);
  }
  return { ...emptyFeed(key), rewards, clock: prev.clock };
}

const CLOCK_STEP_MS = 30_000;

export function advanceClock(prev: LiveFeed, key: ActivityParams, batch: ActivityItem[]): LiveFeed {
  if (prev.key !== key) return prev;
  let newest = prev.clock;
  for (const item of batch) newest = Math.max(newest, Date.parse(item.transfer.timestamp));
  const clock = newest - (newest % CLOCK_STEP_MS);
  return clock <= prev.clock ? prev : { ...prev, clock };
}
