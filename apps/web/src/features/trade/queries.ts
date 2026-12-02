import type { PeopleCursor } from "@repo/api/schemas/trade";
import { keepPreviousData } from "@tanstack/react-query";

import { LOADER_READ_STALE_MS, orpc } from "@/lib/orpc";
import { retryUnlessRefused } from "@/lib/orpc-error";

import type { BrowseInput } from "./browse-search";

/** "Mutual N" and the list header's count; the server keeps it for a minute. */
export const mutualCountOptions = (list: string | undefined) =>
  orpc.trade.mutualCount.queryOptions({ input: { list }, staleTime: 60_000 });

export const tabCountsOptions = (enabled: boolean) =>
  orpc.trade.tabCounts.queryOptions({ enabled, staleTime: 60_000 });

export const hiddenPartnersOptions = (enabled: boolean) =>
  orpc.trade.hiddenPartners.queryOptions({ staleTime: 0, enabled });

export const hiddenPostsOptions = (enabled: boolean) =>
  orpc.trade.hiddenPosts.queryOptions({ staleTime: 0, enabled });

/** a fresh document always refetches; this only spares the request right after hydration */
const BROWSE_STALE_MS = 30_000;

export const peopleOptions = (input: BrowseInput) =>
  orpc.trade.people.infiniteOptions({
    input: (cursor: PeopleCursor | undefined) => ({ ...input, cursor }),
    initialPageParam: undefined as PeopleCursor | undefined,
    getNextPageParam: (page) => page.nextCursor,
    staleTime: BROWSE_STALE_MS,
    // a refetch replays every loaded page, each counted by the feed's rate limit
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    placeholderData: keepPreviousData,
    retry: retryUnlessRefused,
  });

/**
 * Who a person page's handle, or an older link's user id, names, and their canonical handle.
 * A route reads it with this stale time, not `"static"`: an open tab must see a handle change,
 * or its redirect would aim at the old one.
 */
export const tradePersonOptions = (input: { handle: string } | { userId: string }) =>
  orpc.trade.person.queryOptions({ input, staleTime: 60_000, retry: retryUnlessRefused });

export const myPostsOptions = () =>
  orpc.trade.myPosts.queryOptions({
    staleTime: LOADER_READ_STALE_MS,
    // Bump's wait is the server's to judge: read again once it ends, so Bump turns on by itself
    refetchInterval: (query) => {
      const next = query.state.data?.[0]?.nextBumpAt;
      return next ? Math.max(new Date(next).getTime() - Date.now(), 1000) : false;
    },
  });

/** Drafts and posts taken off Trade, for Your posts; under `trade`, so every post and list write refetches it. */
export const myDraftsOptions = () =>
  orpc.trade.myDrafts.queryOptions({ staleTime: LOADER_READ_STALE_MS });

export const tradeBlockedOptions = () => orpc.trade.blocked.queryOptions({ staleTime: 0 });

/** Under `trade`, so every list write refetches it with the rest of Trade. */
export const unshownEntriesOptions = (slug: string, enabled: boolean) =>
  orpc.trade.unshownEntries.queryOptions({ input: { slug }, enabled, retry: retryUnlessRefused });

export const collectionPostCountsOptions = (slug: string) =>
  orpc.trade.collectionPostCounts.queryOptions({ input: { slug }, staleTime: 60_000 });

/** One post side's objekts, a page at a time, for its "+N" sheet; `compare` is For you's Compare with. */
export const sideItemsOptions = (
  listId: number,
  compare: { list?: string; mutual: boolean },
  enabled: boolean,
) =>
  orpc.trade.sideItems.infiniteOptions({
    input: (cursor: number) => ({
      listId,
      list: compare.list,
      mutual: compare.mutual || undefined,
      cursor,
    }),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextCursor,
    enabled,
    staleTime: BROWSE_STALE_MS,
    // a refetch replays every loaded page, each counted by the feed's rate limit, so nothing
    // refetches on its own and the pages go once the sheet stops showing them
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
    retry: retryUnlessRefused,
  });

/** A list page's Show my matches; asked only while the toggle is on. */
export const listMatchesOptions = (listId: number, enabled: boolean) =>
  orpc.trade.listMatches.queryOptions({
    input: { listId },
    enabled,
    staleTime: BROWSE_STALE_MS,
    retry: retryUnlessRefused,
  });

/** A profile's Show my matches; asked only while the toggle is on. */
export const profileMatchesOptions = (enabled: boolean) =>
  orpc.trade.profileMatches.queryOptions({
    enabled,
    staleTime: BROWSE_STALE_MS,
    retry: retryUnlessRefused,
  });

/** Market's Show my matches; asked only while the toggle is on. */
export const marketMatchesOptions = (enabled: boolean) =>
  orpc.trade.marketMatches.queryOptions({
    enabled,
    staleTime: BROWSE_STALE_MS,
    retry: retryUnlessRefused,
  });
