import type { ChatTarget } from "@repo/api/schemas/chat";
import type { CollectionFilters } from "@repo/api/schemas/common/filters";
import type {
  CandidateCursor,
  HistoryCursor,
  MineHistory,
  PickerNarrowing,
} from "@repo/api/schemas/offer";
import { type QueryClient, keepPreviousData } from "@tanstack/react-query";

import { type GiveMatch, matchInput } from "@/features/offers/builder/post-choice";
import type { OfferMatches } from "@/features/offers/builder/types";
import { LOADER_READ_STALE_MS, orpc } from "@/lib/orpc";
import { retryUnlessRefused } from "@/lib/orpc-error";
import { pollUnlessLive } from "@/stores/user-socket";

import { type PickerView, viewInput } from "./picker-view";

export type OfferAddress = { conversationId: number } | { target: ChatTarget };

export type PickerFilters = Pick<
  CollectionFilters,
  "artist" | "member" | "season" | "class" | "on_offline" | "collection"
> &
  Required<Pick<PickerNarrowing, "matchOnly">>;

const toInput = (filters: PickerFilters): PickerNarrowing => ({
  filters: {
    artist: filters.artist,
    member: filters.member,
    season: filters.season,
    class: filters.class,
    on_offline: filters.on_offline,
    collection: filters.collection,
  },
  matchOnly: filters.matchOnly,
});

export const suggestOptions = (matches: OfferMatches) =>
  orpc.offer.suggest.queryOptions({
    input: matches,
    staleTime: "static",
    gcTime: 0,
    retry: retryUnlessRefused,
  });

export const theirCandidatesOptions = (to: OfferAddress) =>
  orpc.offer.candidates.queryOptions({
    input: { ...to, side: "theirs" },
    staleTime: 30_000,
    retry: retryUnlessRefused,
  });

export const theirPickerOptions = (
  to: OfferAddress,
  filters: PickerFilters,
  view: PickerView,
  fromList?: string,
) =>
  orpc.offer.candidates.infiniteOptions({
    input: (offset: number) => ({
      ...to,
      side: "theirs" as const,
      offset,
      fromList,
      ...toInput(filters),
      ...viewInput(view),
    }),
    initialPageParam: 0,
    getNextPageParam: (page) => page.nextOffset ?? undefined,
    staleTime: 30_000,
    retry: retryUnlessRefused,
  });

export const myCandidatesOptions = (
  to: OfferAddress,
  filters: PickerFilters,
  view: PickerView,
  fromList: string | undefined,
  give: GiveMatch,
) =>
  orpc.offer.candidates.infiniteOptions({
    input: (cursor: CandidateCursor | undefined) => ({
      ...to,
      side: "mine" as const,
      cursor,
      fromList,
      ...toInput(filters),
      ...matchInput(give, filters.matchOnly),
      ...viewInput(view),
    }),
    initialPageParam: undefined as CandidateCursor | undefined,
    getNextPageParam: (page) => page.nextCursor ?? undefined,
    staleTime: 30_000,
    retry: retryUnlessRefused,
  });

export const myAskCopiesOptions = (to: OfferAddress, slugs: string[]) =>
  orpc.offer.candidates.queryOptions({
    input: { ...to, side: "mine", copiesOf: slugs.length > 0 ? slugs : undefined },
    enabled: slugs.length > 0,
    staleTime: 30_000,
    retry: retryUnlessRefused,
    placeholderData: keepPreviousData,
  });

export const myObjektsOptions = (to: OfferAddress, objektIds: string[]) =>
  orpc.offer.candidates.queryOptions({
    input: { ...to, side: "mine", objektIds: objektIds.length > 0 ? objektIds : undefined },
    enabled: objektIds.length > 0,
    staleTime: 30_000,
    retry: retryUnlessRefused,
  });

export const giveWantedOptions = (
  to: OfferAddress,
  objektIds: string[],
  on: { wantList: string } | "closed" | null,
) =>
  orpc.offer.candidates.queryOptions({
    input: {
      ...to,
      side: "mine",
      objektIds,
      ...(on === "closed" ? { matchOnly: true, wantedOnly: true } : on),
    },
    enabled: on !== null && objektIds.length > 0,
    staleTime: 30_000,
    retry: retryUnlessRefused,
    select: (page) => ({
      ids: new Set(page.items.flatMap((item) => item.objektId ?? [])),
      wantCounts: page.wantCounts,
      wantRatios: page.wantRatios,
    }),
  });

export const mineOptions = (history: MineHistory) =>
  orpc.offer.mine.infiniteOptions({
    input: (cursor: HistoryCursor | undefined) => ({ cursor, history }),
    initialPageParam: undefined as HistoryCursor | undefined,
    getNextPageParam: (page) => page.history.nextCursor ?? undefined,
    staleTime: LOADER_READ_STALE_MS,
  });

export const tradeOptions = (tradeId: number, live = true) =>
  orpc.offer.trade.queryOptions({
    input: { tradeId },
    staleTime: LOADER_READ_STALE_MS,
    refetchOnWindowFocus: true,
    refetchInterval: (query) =>
      query.state.data?.trade.status === "in_progress" ? 60_000 : pollUnlessLive(live),
    retry: retryUnlessRefused,
  });

export const acceptEndsOptions = (offerId: number, enabled: boolean) =>
  orpc.offer.acceptEnds.queryOptions({ input: { offerId }, enabled, staleTime: 0 });

const offerListKeys = [
  orpc.offer.mine.key(),
  orpc.offer.trade.key(),
  orpc.trade.tabCounts.key(),
  orpc.offer.openLegs.key(),
] as const;

export function invalidateOfferLists(queryClient: QueryClient) {
  // not awaited: an accept waits for this function, and must not wait for this read
  void queryClient.invalidateQueries({ queryKey: orpc.offer.acceptEnds.key() });
  return Promise.all([
    ...offerListKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    // the builder names the open offer: read again when it next opens, never under a draft
    queryClient.invalidateQueries({
      queryKey: orpc.offer.candidates.key({ input: { side: "theirs" } }),
      refetchType: "none",
    }),
  ]);
}
