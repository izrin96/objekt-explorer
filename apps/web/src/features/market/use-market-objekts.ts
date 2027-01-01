import type { MarketObjekt, ObjektTags } from "@repo/lib/types/objekt";
import { useQuery } from "@tanstack/react-query";
import { useDeferredValue, useMemo } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { filterObjekts } from "@/features/filters/filter-utils";
import type { FilterSearch } from "@/features/filters/search-schema";
import { useCanonicalFilters } from "@/features/filters/use-filters";
import { collectionOptions } from "@/features/objekt/queries";
import { useCollectionRarity } from "@/features/objekt/use-collection-rarity";
import { orpc } from "@/lib/orpc";

import { marketFigures } from "./market-figures";
import { marketListIds } from "./market-list-ids";

const SUMMARY_STALE_TIME = 1000 * 60;

const DEFAULT_MARKET_SORT = "listedAt";

export function useMarketObjekts(
  ownedSlugs?: ReadonlySet<string>,
  wanted?: Readonly<Record<string, readonly number[]>>,
  only?: ReadonlySet<string>,
) {
  const { selectedArtistIds } = useCosmoArtist();
  const filters = useCanonicalFilters();
  const deferredFilters = useDeferredValue(filters);

  const { rarityMap, isLoading: rarityLoading } = useCollectionRarity();
  const collectionQuery = useQuery(collectionOptions({ artist: selectedArtistIds }));
  const summaryQuery = useQuery(
    orpc.market.summary.queryOptions({
      staleTime: SUMMARY_STALE_TIME,
      refetchOnWindowFocus: false,
      throwOnError: true,
    }),
  );

  const narrowed = useMemo(() => {
    const collections = collectionQuery.data;
    const summary = summaryQuery.data;
    if (!collections || !summary) return [];

    const bySlug = new Map(summary.map((entry) => [entry.slug, entry]));

    return collections.flatMap((collection) => {
      const entry = bySlug.get(collection.slug);
      if (!entry || ownedSlugs?.has(collection.slug)) return [];
      if (wanted && marketListIds(wanted, collection.slug).length === 0) return [];
      if (only && !only.has(collection.slug)) return [];
      return [{ collection, entry }];
    });
  }, [collectionQuery.data, summaryQuery.data, ownedSlugs, wanted, only]);

  // apart from the other filters, so a row stays the same object while they change
  const { version } = deferredFilters;
  const listed = useMemo(
    () =>
      narrowed.flatMap(({ collection, entry }): (MarketObjekt & ObjektTags)[] => {
        if (wanted && marketListIds(wanted, collection.slug, version).length === 0) return [];
        const figures = marketFigures(entry, version);
        return figures ? [{ ...collection, ...figures }] : [];
      }),
    [narrowed, wanted, version],
  );

  // a tile has no version of its own, so filterObjekts would drop every one
  const rowFilters = useMemo(() => ({ ...deferredFilters, version: undefined }), [deferredFilters]);

  const filtered = useMemo(() => filterObjekts(rowFilters, listed), [rowFilters, listed]);

  const matchedListIds = useMemo(
    () =>
      wanted
        ? [...new Set(narrowed.flatMap(({ collection }) => marketListIds(wanted, collection.slug)))]
        : [],
    [narrowed, wanted],
  );

  const marketFilters: FilterSearch = useMemo(
    () => ({ ...rowFilters, sort: rowFilters.sort ?? DEFAULT_MARKET_SORT }),
    [rowFilters],
  );

  return {
    filtered,
    listedCount: narrowed.length,
    matchedListIds,
    filters: marketFilters,
    rarityMap,
    totalListings: filtered.reduce((total, objekt) => total + objekt.listingCount, 0),
    isStale: filters !== deferredFilters,
    isPending: collectionQuery.isPending || summaryQuery.isPending || rarityLoading,
  };
}
