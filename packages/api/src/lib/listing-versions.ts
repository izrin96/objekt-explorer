import type { ObjektVersion } from "@repo/lib/reprint";

/** A listing's mark when it is not Original: `unknown` counts in neither version. */
export type ListingMark = "reprint" | "unknown";

/**
 * The listed copies that are not Original, as two arrays to join on. Each token once, or the join
 * would count its listing twice. `found` is `versionsOfCopies`: a token it lacks is too new.
 */
export function listingMarks(
  tokenIds: readonly string[],
  found: ReadonlyMap<string, ObjektVersion | null>,
) {
  const tokens: string[] = [];
  const versions: ListingMark[] = [];
  for (const tokenId of new Set(tokenIds)) {
    const version = found.get(tokenId);
    if (version === "original") continue;
    tokens.push(tokenId);
    versions.push(version ?? "unknown");
  }
  return { tokens, versions };
}
