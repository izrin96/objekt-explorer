import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import type { ActiveCompare } from "@/features/compare/search-schema";
import { useCompareQuery } from "@/features/compare/use-compare";

import { listEntriesOptions } from "./queries";
import { hasCutSet, wholeSetsOnly } from "./set-entries";

export function useListEntries({
  slug,
  compare,
  isOwner,
  needsWhole,
}: {
  slug: string;
  compare: ActiveCompare | null;
  isOwner: boolean;
  needsWhole: boolean;
}) {
  const { selectedArtistIds } = useCosmoArtist();
  const entriesQuery = useQuery({
    ...listEntriesOptions(slug, selectedArtistIds),
    staleTime: 30_000,
    enabled: compare === null,
  });
  const compareQuery = useCompareQuery(slug, compare);
  const objekts = useMemo(() => {
    if (compare !== null) return compareQuery.data?.objekts ?? [];
    const entries = entriesQuery.data ?? [];
    return isOwner ? entries : wholeSetsOnly(entries);
  }, [compare, compareQuery.data, entriesQuery.data, isOwner]);

  const byArtist = selectedArtistIds.length > 0;
  const cutSet = useMemo(
    () => compare === null && byArtist && hasCutSet(objekts),
    [compare, byArtist, objekts],
  );
  const readsWhole = (needsWhole && byArtist) || cutSet;
  const wholeQuery = useQuery({
    ...listEntriesOptions(slug, []),
    staleTime: 30_000,
    enabled: readsWhole,
  });
  // a disabled query still hands back what an earlier read left in the cache
  const wholeRead = readsWhole ? wholeQuery.data : undefined;
  const wholeList = byArtist ? wholeRead : entriesQuery.data;
  const listQuery = cutSet && !wholeRead ? wholeQuery : entriesQuery;

  const setEntries = useMemo(() => {
    if (compare !== null || !objekts.some((objekt) => objekt.set)) return null;
    const entries = wholeList ?? objekts;
    return isOwner ? entries : wholeSetsOnly(entries);
  }, [compare, objekts, wholeList, isOwner]);

  return {
    query: compare !== null ? compareQuery : listQuery,
    /** the list's own entries, in Compare too once they were read */
    listed: entriesQuery.data ?? objekts,
    objekts,
    wholeList,
    setEntries,
  };
}
