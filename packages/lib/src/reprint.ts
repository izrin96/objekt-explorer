import type { ValidObjekt } from "./types/objekt";

export const OBJEKT_VERSIONS = ["original", "reprint"] as const;
export type ObjektVersion = (typeof OBJEKT_VERSIONS)[number];

export const REPRINT_2026 = {
  artists: ["triples", "artms"],
  // in the order of the sale's days, one season a day: the worker's sale times come from it
  seasons: ["Atom01", "Binary01", "Cream01", "Divine01", "Ever01"],
} as const;

const reprintArtists: readonly string[] = REPRINT_2026.artists;
const reprintSeasons: readonly string[] = REPRINT_2026.seasons;

export function canBeReprint(c: Pick<ValidObjekt, "artist" | "season" | "onOffline">): boolean {
  return (
    c.onOffline === "online" &&
    reprintArtists.includes(c.artist) &&
    reprintSeasons.includes(c.season)
  );
}

export function reprintField(isReprint: boolean | null | undefined): { reprint?: true } {
  return isReprint ? { reprint: true } : {};
}
