import { coversLastModified, ifModifiedSinceMs } from "@repo/api/lib/not-modified";
import { collectionListInputSchema } from "@repo/api/schemas/collections";

export type Encoding = "br" | "gzip" | "identity";

const shapeSchema = collectionListInputSchema.pick({ originals: true, ids: true }).strict();

/** The cache key for a collection list request worth caching, or null. A conditional one shares its key. */
export function listCacheKey(url: URL): string | null {
  const names = [...url.searchParams.keys()];
  if (new Set(names).size !== names.length) return null;
  const shape = shapeSchema.safeParse(Object.fromEntries(url.searchParams));
  if (!shape.success) return null;
  return `originals=${String(shape.data.originals)}&ids=${String(shape.data.ids)}`;
}

/** Whether a conditional request is answered 304: the `/collections` handler's comparison. */
export function isNotModified(ifModifiedSince: string | null, lastModifiedMs: number): boolean {
  return coversLastModified(ifModifiedSinceMs(ifModifiedSince), lastModifiedMs);
}

export type Answer = "not-modified" | "serve" | "rebuild";

/**
 * What a cached copy does for a request once the freshness query says whether it is still the
 * current list. A 304 needs only that, whatever the copy's age; a 200 also needs a copy under
 * `maxAgeMs`, which bounds how long a stale body can be served if the freshness signal misses a change.
 */
export function chooseAnswer(
  ifModifiedSince: string | null,
  entry: { lastModifiedMs: number; ageMs: number },
  current: boolean,
  maxAgeMs: number,
): Answer {
  if (!current) return "rebuild";
  if (isNotModified(ifModifiedSince, entry.lastModifiedMs)) return "not-modified";
  return entry.ageMs < maxAgeMs ? "serve" : "rebuild";
}

/** The encoding a JSON response is compressed with. */
export function jsonEncoding(acceptEncoding: string | null, enabled: boolean): Encoding {
  if (!enabled || !acceptEncoding) return "identity";
  if (acceptEncoding.includes("br")) return "br";
  if (acceptEncoding.includes("gzip")) return "gzip";
  return "identity";
}
