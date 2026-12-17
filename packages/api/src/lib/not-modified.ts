/** A shared cache may store the list, and every cache confirms it before each use. */
export const COLLECTION_LIST_CACHE_CONTROL = "public, max-age=0, must-revalidate";

/**
 * A caller gets back the `Last-Modified` it was sent, and that is floored to the second and made on
 * this side or on the indexer's and worker's clocks. 60 s of skew between those is allowed; a date
 * further ahead was not sent by us and counts as no header, so the answer is a full 200.
 */
export const IF_MODIFIED_SINCE_SKEW_MS = 60_000;

export function ifModifiedSinceMs(header: string | null, nowMs: number): number {
  const ms = header ? new Date(header).getTime() : 0;
  if (Number.isNaN(ms) || ms > nowMs + IF_MODIFIED_SINCE_SKEW_MS) return 0;
  return ms;
}

/** Both are whole seconds, as Last-Modified is. */
export function coversLastModified(sinceMs: number, lastModifiedMs: number): boolean {
  return sinceMs > 0 && sinceMs >= lastModifiedMs;
}
