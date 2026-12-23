import { crc32 } from "node:zlib";

import { listVary } from "./collection-list-cache-rules";

export const REFRESH_EVERY_S = 90 * 60;

const HOLDERS_PATH = /^\/api\/v1\/collections\/([^/]+)\/holders$/;

/** The collection a public holders request names, or null for any other path. */
export function holdersSlug(pathname: string): string | null {
  return HOLDERS_PATH.exec(pathname)?.[1] ?? null;
}

/**
 * The seconds until a collection's next refresh time. All its pages end together, so a client that
 * pages through sees one ranking, and collections end apart, so they do not refresh in one burst.
 */
export function secondsToRefresh(slug: string, nowMs: number): number {
  return REFRESH_EVERY_S - ((Math.floor(nowMs / 1000) + crc32(slug)) % REFRESH_EVERY_S);
}

/** A session comes from a cookie, so an answer to a request with any cookie is never shared. */
export function holdersCacheHeaders(
  slug: string,
  { status, hasCookie, vary }: { status: number; hasCookie: boolean; vary: string | null },
  nowMs: number,
): { cacheControl: string; vary: string | null } {
  if (hasCookie) return { cacheControl: "private, no-store", vary };
  return {
    cacheControl:
      status === 200 ? `public, max-age=0, s-maxage=${secondsToRefresh(slug, nowMs)}` : "no-store",
    vary: listVary(status, vary),
  };
}
