import { useQuery } from "@tanstack/react-query";
import { useDeferredValue, useMemo } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { filterObjekts } from "@/features/filters/filter-utils";
import { useCanonicalFilters } from "@/features/filters/use-filters";

import { collectionOptions } from "./queries";
import { useCollectionRarity } from "./use-collection-rarity";

export function useCollectionObjekts() {
  const { selectedArtistIds } = useCosmoArtist();
  const filters = useCanonicalFilters();
  const deferredFilters = useDeferredValue(filters);
  const query = useQuery(collectionOptions({ artist: selectedArtistIds }));
  const { rarityMap, isLoading: rarityLoading } = useCollectionRarity();

  const filtered = useMemo(
    () => filterObjekts(deferredFilters, query.data ?? []),
    [deferredFilters, query.data],
  );

  return {
    objekts: query.data,
    filtered,
    filters: deferredFilters,
    rarityMap,
    isStale: filters !== deferredFilters,
    isPending: query.isPending || rarityLoading,
  };
}
