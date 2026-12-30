import type { ValidObjekt } from "./types/objekt";

export const OBJEKT_VERSIONS = ["original", "reprint"] as const;
export type ObjektVersion = (typeof OBJEKT_VERSIONS)[number];

export const REPRINT_2026 = {
  opensAt: "2026-12-27T15:00:00Z",
  artists: ["triples", "artms"],
  // in the order of the sale's days, one season a day: the worker's sale times come from it
  seasons: ["Atom01", "Binary01", "Cream01", "Divine01", "Ever01"],
} as const;

const reprintArtists: readonly string[] = REPRINT_2026.artists;
const reprintSeasons: readonly string[] = REPRINT_2026.seasons;

export const hasReprints = (artist: ValidObjekt["artist"]) => reprintArtists.includes(artist);

/** Whether an artist and season can have a reprint at all; a null season is any season. */
export const seasonHasReprints = (artist: string, season: string | null) =>
  reprintArtists.includes(artist) && (season === null || reprintSeasons.includes(season));

export function canBeReprint(c: Pick<ValidObjekt, "artist" | "season" | "onOffline">): boolean {
  return c.onOffline === "online" && hasReprints(c.artist) && reprintSeasons.includes(c.season);
}

export function reprintField(isReprint: boolean | null | undefined): { reprint?: true } {
  return isReprint ? { reprint: true } : {};
}

/** How long after its mint a copy may still be waiting for the worker's reprint job to mark it. */
export const UNDECIDED_MS = 25 * 60_000;

/** Null is undecided: the copy is too new for a missing mark to mean Original. `undecidedSince` is in ms. */
export function copyVersion(
  { reprint, mintedAt }: { reprint: boolean; mintedAt: number | string },
  undecidedSince: number = Date.now() - UNDECIDED_MS,
): ObjektVersion | null {
  if (reprint) return "reprint";
  const minted = typeof mintedAt === "number" ? mintedAt : Date.parse(mintedAt);
  return minted < undecidedSince ? "original" : null;
}

/** What a want asks for: the slug alone is Any. It fits a copy whose `copyKeys` hold it. */
export function wantKey(slug: string, version: ObjektVersion | null | undefined): string {
  return version ? `${slug}#${version}` : slug;
}

export function copyKeys(slug: string, version: ObjektVersion | null | undefined): string[] {
  return version ? [slug, wantKey(slug, version)] : [slug];
}
