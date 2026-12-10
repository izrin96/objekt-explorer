import type { PeopleCursor } from "@repo/api/schemas/trade";
import { keepPreviousData } from "@tanstack/react-query";

import { LOADER_READ_STALE_MS, orpc } from "@/lib/orpc";
import { retryUnlessRefused } from "@/lib/orpc-error";

import type { BrowseInput } from "./browse-search";

export const mutualCountOptions = (list: string | undefined) =>
  orpc.trade.mutualCount.queryOptions({ input: { list }, staleTime: 60_000 });

export const tabCountsOptions = (enabled: boolean) =>
  orpc.trade.tabCounts.queryOptions({ enabled, staleTime: 60_000 });

export const hiddenPartnersOptions = (enabled: boolean) =>
  orpc.trade.hiddenPartners.queryOptions({ staleTime: 0, enabled });

export const hiddenPostsOptions = (enabled: boolean) =>
  orpc.trade.hiddenPosts.queryOptions({ staleTime: 0, enabled });

const BROWSE_STALE_MS = 30_000;

export const peopleOptions = (input: BrowseInput) =>
  orpc.trade.people.infiniteOptions({
    input: (cursor: PeopleCursor | undefined) => ({ ...input, cursor }),
    initialPageParam: undefined as PeopleCursor | undefined,
    getNextPageParam: (page) => page.nextCursor,
    staleTime: BROWSE_STALE_MS,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    placeholderData: keepPreviousData,
    retry: retryUnlessRefused,
  });

export const tradePersonOptions = (input: { handle: string } | { userId: string }) =>
  orpc.trade.person.queryOptions({ input, staleTime: 60_000, retry: retryUnlessRefused });

export const myPostsOptions = () =>
  orpc.trade.myPosts.queryOptions({
    staleTime: LOADER_READ_STALE_MS,
    refetchInterval: (query) => {
      const next = query.state.data?.[0]?.nextBumpAt;
      return next ? Math.max(new Date(next).getTime() - Date.now(), 1000) : false;
    },
  });

export const myDraftsOptions = () =>
  orpc.trade.myDrafts.queryOptions({ staleTime: LOADER_READ_STALE_MS });

export const tradeBlockedOptions = () => orpc.trade.blocked.queryOptions({ staleTime: 0 });

export const unshownEntriesOptions = (slug: string, enabled: boolean) =>
  orpc.trade.unshownEntries.queryOptions({ input: { slug }, enabled, retry: retryUnlessRefused });

export const collectionPostCountsOptions = (slug: string) =>
  orpc.trade.collectionPostCounts.queryOptions({ input: { slug }, staleTime: 60_000 });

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
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
    retry: retryUnlessRefused,
  });

export const listMatchesOptions = (listId: number, enabled: boolean) =>
  orpc.trade.listMatches.queryOptions({
    input: { listId },
    enabled,
    staleTime: BROWSE_STALE_MS,
    retry: retryUnlessRefused,
  });

export const profileMatchesOptions = (enabled: boolean) =>
  orpc.trade.profileMatches.queryOptions({
    enabled,
    staleTime: BROWSE_STALE_MS,
    retry: retryUnlessRefused,
  });

export const marketMatchesOptions = (enabled: boolean) =>
  orpc.trade.marketMatches.queryOptions({
    enabled,
    staleTime: BROWSE_STALE_MS,
    retry: retryUnlessRefused,
  });
