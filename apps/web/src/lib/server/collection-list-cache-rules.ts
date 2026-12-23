import {
  COLLECTION_LIST_CACHE_CONTROL,
  coversLastModified,
  ifModifiedSinceMs,
} from "@repo/api/lib/not-modified";
import { collectionListInputSchema } from "@repo/api/schemas/collections";
import { MAX_ARTISTS, toCanonicalArtist } from "@repo/api/schemas/common/artist";
import { validArtists } from "@repo/cosmo/types/common";

export type Encoding = "br" | "gzip" | "identity";

const shapeSchema = collectionListInputSchema.pick({ originals: true, ids: true }).strict();

function namesEveryArtist(values: string[]): boolean {
  if (values.length === 0 || values.length > MAX_ARTISTS) return false;
  const named = new Set<string>(values.map(toCanonicalArtist));
  return named.size === validArtists.length && validArtists.every((artist) => named.has(artist));
}

/** The cache key for a collection list request worth caching, or null. */
export function listCacheKey(url: URL): string | null {
  const artists = url.searchParams.getAll("artist");
  if (artists.length > 0 && !namesEveryArtist(artists)) return null;
  const names = [...url.searchParams.keys()].filter((name) => name !== "artist");
  if (new Set(names).size !== names.length) return null;
  const params = Object.fromEntries([...url.searchParams].filter(([name]) => name !== "artist"));
  const shape = shapeSchema.safeParse(params);
  if (!shape.success) return null;
  return `originals=${String(shape.data.originals)}&ids=${String(shape.data.ids)}`;
}

export function unfilteredListUrl(url: URL): URL {
  const unfiltered = new URL(url);
  // delete re-serialises the whole query, so an untouched URL stays byte-identical
  if (unfiltered.searchParams.has("artist")) unfiltered.searchParams.delete("artist");
  return unfiltered;
}

export function isNotModified(
  ifModifiedSince: string | null,
  lastModifiedMs: number,
  nowMs: number,
): boolean {
  return coversLastModified(ifModifiedSinceMs(ifModifiedSince, nowMs), lastModifiedMs);
}

export type Answer = "not-modified" | "serve" | "rebuild";

/** `maxAgeMs` bounds how long a stale body can be served if the freshness signal misses a change. */
export function chooseAnswer(
  ifModifiedSince: string | null,
  entry: { lastModifiedMs: number; ageMs: number },
  current: boolean,
  maxAgeMs: number,
  nowMs: number,
): Answer {
  if (!current) return "rebuild";
  if (isNotModified(ifModifiedSince, entry.lastModifiedMs, nowMs)) return "not-modified";
  return entry.ageMs < maxAgeMs ? "serve" : "rebuild";
}

/** The encoding a JSON response is compressed with. */
export function jsonEncoding(acceptEncoding: string | null, enabled: boolean): Encoding {
  if (!enabled || !acceptEncoding) return "identity";
  if (acceptEncoding.includes("br")) return "br";
  if (acceptEncoding.includes("gzip")) return "gzip";
  return "identity";
}

const COLLECTION_LIST_PATH = "/api/v1/collections";

/** The list's path, with or without one trailing slash, as the API routes it. Nothing else. */
export function isCollectionListPath(pathname: string): boolean {
  return pathname === COLLECTION_LIST_PATH || pathname === `${COLLECTION_LIST_PATH}/`;
}

/** 200 and 304 may be stored and are always revalidated; any other answer is never stored. */
export function listCacheControl(status: number): string {
  return status === 200 || status === 304 ? COLLECTION_LIST_CACHE_CONTROL : "no-store";
}

/** `null` when no field is left, so the caller deletes the header. */
export function withoutCookieVary(vary: string | null): string | null {
  const kept = (vary ?? "")
    .split(",")
    .map((field) => field.trim())
    .filter((field) => field !== "" && field.toLowerCase() !== "cookie");
  return kept.length > 0 ? kept.join(", ") : null;
}

/** The `Vary` of an answer a shared cache may store: never `Cookie`, and `Accept-Encoding` on every 200 and 304. */
export function sharedVary(status: number, vary: string | null): string | null {
  const kept = withoutCookieVary(vary);
  if (status !== 200 && status !== 304) return kept;
  const fields = kept?.split(", ") ?? [];
  if (!fields.some((field) => field.toLowerCase() === "accept-encoding")) {
    fields.push("Accept-Encoding");
  }
  return fields.join(", ");
}
