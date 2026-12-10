export const COSMO_ENDPOINT = "https://api.cosmo.fans";

export const validArtists = ["tripleS", "artms", "idntt"] as const;
export type ValidArtist = (typeof validArtists)[number];
export type IndexedArtist = Lowercase<ValidArtist>;

export function toIndexedArtist(artist: ValidArtist): IndexedArtist {
  return artist.toLowerCase() as IndexedArtist;
}

export const validSorts = [
  "newest",
  "oldest",
  "noAscending",
  "noDescending",
  "serialAsc",
  "serialDesc",
] as const;
export type ValidSort = (typeof validSorts)[number];

export const validOnlineTypes = ["online", "offline"] as const;
export type ValidOnlineType = (typeof validOnlineTypes)[number];

export const validCustomSorts = [
  "date",
  "season",
  "collectionNo",
  "member",
  "serial",
  "duplicate",
  "rare",
  "price",
  "floor",
  "listedAt",
  "supply",
] as const;
export type ValidCustomSort = (typeof validCustomSorts)[number];

export const validSortDirection = ["desc", "asc"] as const;
export type ValidSortDirection = (typeof validSortDirection)[number];

export const validFourSeason = ["Winter", "Spring", "Summer", "Autumn"] as const;
export type ValidFourSeason = (typeof validFourSeason)[number];

export const validEdition = [1, 2, 3] as const;
export type ValidEdition = (typeof validEdition)[number];

export const validGroupBy = [
  "artist",
  "member",
  "season",
  "class",
  "collectionNo",
  "seasonCollectionNo",
] as const;
export type ValidGroupBy = (typeof validGroupBy)[number];
