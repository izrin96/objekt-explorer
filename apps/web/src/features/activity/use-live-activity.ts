import type { ActivityMessage, ActivityType } from "@repo/api/schemas/activity";
import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo, useRef, useState } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import type { useCanonicalFilters } from "@/features/filters/use-filters";

import {
  addToFeed,
  advanceClock,
  emptyFeed,
  exceedsCap,
  type LiveFeed,
  matchesFilters,
  mergeRows,
  releaseQueued,
  restartFeed,
} from "./live-feed";
import { pairLiveRewards, withPendingSpin } from "./live-spins";
import { activityInfiniteOptions } from "./queries";
import { useActivitySocket } from "./use-activity-socket";

type Filters = ReturnType<typeof useCanonicalFilters>;

export function useLiveActivity(type: ActivityType, filters: Filters) {
  const { getSelectedArtistIds } = useCosmoArtist();
  const [hovering, setHovering] = useState(false);
  const hoveringRef = useRef(false);

  const artist = useMemo(
    () => getSelectedArtistIds(filters.artist ?? null) ?? [],
    [getSelectedArtistIds, filters.artist],
  );

  const params = useMemo(
    () => ({
      type: type === "all" ? undefined : type,
      artist,
      member: filters.member ?? [],
      season: filters.season ?? [],
      class: filters.class ?? [],
      on_offline: filters.on_offline ?? [],
      collection: filters.collection ?? [],
    }),
    [
      type,
      artist,
      filters.member,
      filters.season,
      filters.class,
      filters.on_offline,
      filters.collection,
    ],
  );

  const queryClient = useQueryClient();
  const options = activityInfiniteOptions(params);
  const query = useInfiniteQuery(options);
  const pages = query.data?.pages;
  const loaded = query.isSuccess;

  const [connected, setConnected] = useState(false);
  if (loaded && !connected) setConnected(true);

  const [feed, setFeed] = useState<LiveFeed>(() => emptyFeed(params));
  if (feed.key !== params) setFeed(emptyFeed(params));
  const live = feed.key === params ? feed : emptyFeed(params);

  const onMessage = useCallback(
    (message: ActivityMessage) => {
      if (!loaded) return;

      const loadedRows = pages?.flatMap((page) => page.items) ?? [];
      setFeed((prev) =>
        pairLiveRewards(advanceClock(prev, params, message.data), params, message.data, loadedRows),
      );

      const fresh = message.data
        .filter((item) => matchesFilters(item, type, artist, filters))
        .map(withPendingSpin);
      if (fresh.length === 0) return;

      const held = hoveringRef.current;

      if (exceedsCap(live, fresh.length)) {
        const kept = pages?.[0]?.items ?? [];
        setFeed((prev) => restartFeed(prev, params, kept));
        queryClient.setQueryData(options.queryKey, (data) =>
          data ? { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) } : data,
        );
        void queryClient.invalidateQueries({ queryKey: options.queryKey, exact: true });
        return;
      }

      const firstPage = pages?.[0]?.items ?? [];

      setFeed((prev) => addToFeed(prev, params, fresh, firstPage, held));
    },
    [loaded, type, artist, filters, live, pages, params, queryClient, options.queryKey],
  );

  useActivitySocket({ enabled: connected, onMessage });

  const onPointerLeave = useCallback(() => {
    setHovering(false);
    hoveringRef.current = false;
    setFeed(releaseQueued);
  }, []);

  const onPointerEnter = useCallback(() => {
    setHovering(true);
    hoveringRef.current = true;
  }, []);

  const rows = useMemo(
    () =>
      mergeRows(
        live.rows,
        (pages ?? []).flatMap((page) => page.items),
      ),
    [live.rows, pages],
  );

  return {
    query,
    rows,
    newIds: live.newIds,
    rewards: live.rewards,
    clock: live.clock,
    paused: hovering && live.queued.length > 0,
    onPointerEnter,
    onPointerLeave,
  };
}
