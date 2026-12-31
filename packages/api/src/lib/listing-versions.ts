import type { ObjektVersion } from "@repo/lib/reprint";

/** `unknown` counts in neither version. */
export type ListingMark = ObjektVersion | "unknown";

/** Two arrays to join on. */
export type ListingVersions = { tokens: string[]; versions: ListingMark[] };

/** Without `versions` every listing is an original, so an unknown one alone calls for it too. */
export function versionsField<T>(
  allOriginal: boolean,
  original: T,
  reprint: T,
): { versions?: { original: T; reprint: T } } {
  return allOriginal ? {} : { versions: { original, reprint } };
}

/** Each token once, or the join counts its listing twice. A missing token or a null is unknown. */
export function listingMarks(
  tokenIds: readonly string[],
  found: ReadonlyMap<string, ObjektVersion | null>,
): ListingVersions {
  const tokens = [...new Set(tokenIds)];
  return { tokens, versions: tokens.map((tokenId) => found.get(tokenId) ?? "unknown") };
}
