import type { CosmoArtistWithMembersBFF } from "@repo/cosmo/types/artists";
import { useMemo } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";

import { useFilterData } from "./use-filter-data";

export type Facets = {
  artists: readonly string[];
  members: readonly string[];
  seasons: readonly string[];
  classes: readonly string[];
  collectionNos: readonly string[];
};

export type MemberGroup = { artist: CosmoArtistWithMembersBFF; members: string[] };

export const groupsOf = (groups: readonly MemberGroup[], artist: readonly string[]) =>
  artist.length > 0 ? groups.filter((group) => artist.includes(group.artist.id)) : groups;

export const ETC_CLASSES: readonly string[] = ["Welcome", "Zero"];

export const COLOR_SWATCHES: readonly string[] = [
  "#f7f7f7",
  "#75fb4c",
  "#ffdd00",
  "#ff7477",
  "#33ecfd",
  "#b400ff",
  "#000000",
  "#e6e3e8",
];

export function useScopedFacets(): { facets: Facets; groups: MemberGroup[] } {
  const { selectedArtists } = useCosmoArtist();
  const { collections, seasons, classes } = useFilterData();

  return useMemo(() => {
    const groups = selectedArtists.map((artist) => ({
      artist,
      members: artist.artistMembers.toSorted((a, b) => a.order - b.order).map((m) => m.name),
    }));

    return {
      facets: {
        artists: selectedArtists.map((artist) => artist.id),
        members: groups.flatMap((group) => group.members),
        seasons,
        classes,
        collectionNos: collections,
      },
      groups,
    };
  }, [selectedArtists, seasons, classes, collections]);
}
