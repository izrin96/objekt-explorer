import { toIndexedArtist, type ValidArtist } from "@repo/cosmo/types/common";
import { hasReprints, type ObjektVersion } from "@repo/lib/reprint";

/**
 * Whether the Version filter can do anything. It reads the app's selection, not the `artist`
 * parameter, so it does not come and go while the Artist filter is used. An empty selection is
 * every artist, and a version already chosen keeps the filter that removes it.
 */
export function offersVersion(
  selectedArtistIds: readonly ValidArtist[],
  version: ObjektVersion | undefined,
) {
  return (
    version !== undefined ||
    selectedArtistIds.length === 0 ||
    selectedArtistIds.some((id) => hasReprints(toIndexedArtist(id)))
  );
}
