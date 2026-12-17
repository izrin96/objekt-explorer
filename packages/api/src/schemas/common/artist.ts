import { validArtists } from "@repo/cosmo/types/common";
import * as z from "zod";

import { queryArray } from "./query";

export function toCanonicalArtist(value: string) {
  const lower = value.toLowerCase();
  return Object.values(validArtists).find((v) => v.toLowerCase() === lower) ?? lower;
}

export const artistIdSchema = z.enum(validArtists);

/** Case-insensitive single artist enum. */
export const artistSchema = z.string().transform(toCanonicalArtist).pipe(artistIdSchema);

export const MAX_ARTISTS = 10;

/** Case-insensitive artist array enum. */
export const artistsArraySchema = queryArray(z.string())
  .pipe(z.array(z.string()).max(MAX_ARTISTS))
  .transform((arr) => arr.map(toCanonicalArtist))
  .pipe(z.array(artistIdSchema));

export const artistDescription =
  "Artist ids, such as `artms` or `tripleS`, any case; repeat the key for more. None means every artist";
