import { useSuspenseQuery } from "@tanstack/react-query";
import { type PropsWithChildren, useCallback, useMemo } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { orpc } from "@/lib/orpc";

import { newestSeasonsFirst } from "./season-order";
import { FilterDataContext } from "./use-filter-data";

export function FilterDataProvider({ children }: PropsWithChildren) {
  const { data } = useSuspenseQuery(orpc.config.getFilterData.queryOptions());
  const { selectedArtistIds, selectedArtistIdSet } = useCosmoArtist();

  const { seasons, newestSeasonMap } = useMemo(() => {
    const scoped =
      selectedArtistIds.length > 0
        ? data.seasonsMap.filter((a) => selectedArtistIdSet.has(a.artistId))
        : data.seasonsMap;
    const byArtist = scoped.map((a) => a.seasons);
    return {
      seasons: Array.from(new Set(byArtist.flat())),
      newestSeasonMap: new Map(
        newestSeasonsFirst(byArtist).map((season, index) => [season, index]),
      ),
    };
  }, [data.seasonsMap, selectedArtistIds, selectedArtistIdSet]);

  const classes = useMemo(() => {
    const scoped =
      selectedArtistIds.length > 0
        ? data.classesMap.filter((a) => selectedArtistIdSet.has(a.artistId))
        : data.classesMap;
    return Array.from(new Set(scoped.flatMap((a) => a.classes)));
  }, [data.classesMap, selectedArtistIds, selectedArtistIdSet]);

  const seasonMap = useMemo(
    () => new Map(seasons.map((season, index) => [season, index])),
    [seasons],
  );
  const classMap = useMemo(() => new Map(classes.map((cls, index) => [cls, index])), [classes]);

  const compareBy = useCallback(
    (order: Map<string, number>) => (a: string, b: string) => {
      const posA = order.get(a) ?? -1;
      const posB = order.get(b) ?? -1;
      if (posA === -1 && posB === -1) return 0;
      if (posA === -1) return 1;
      if (posB === -1) return -1;
      return posA - posB;
    },
    [],
  );

  const compareSeason = useMemo(() => compareBy(seasonMap), [compareBy, seasonMap]);
  const compareNewestSeason = useMemo(
    () => compareBy(newestSeasonMap),
    [compareBy, newestSeasonMap],
  );
  const compareClass = useMemo(() => compareBy(classMap), [compareBy, classMap]);

  const value = useMemo(
    () => ({
      collections: data.collections,
      seasons,
      classes,
      compareSeason,
      compareNewestSeason,
      compareClass,
    }),
    [data.collections, seasons, classes, compareSeason, compareNewestSeason, compareClass],
  );

  return <FilterDataContext value={value}>{children}</FilterDataContext>;
}
