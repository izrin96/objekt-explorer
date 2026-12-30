import { useMemo } from "react";

import { useCosmoArtist } from "@/features/artist/use-cosmo-artist";
import { useMemberColor } from "@/features/filters/member-colors";

import type { ProgressMember } from "./shape-progress";

export function useProgressMembers(): ProgressMember[] {
  const { selectedArtists } = useCosmoArtist();
  const memberColor = useMemberColor();

  return useMemo(
    () =>
      selectedArtists.flatMap((artist) =>
        artist.artistMembers.map((member) => ({
          name: member.name,
          color: memberColor(member.name),
        })),
      ),
    [selectedArtists, memberColor],
  );
}
