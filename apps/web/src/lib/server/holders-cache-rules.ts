import { crc32 } from "node:zlib";

import { sharedVary } from "./collection-list-cache-rules";

const REFRESH_EVERY_S = 90 * 60;

const HOLDERS_PATH = /^\/api\/v1\/collections\/([^/]+)\/holders$/;

/** The collection a public holders request names, or null for any other path. */
export function holdersSlug(pathname: string): string | null {
  return HOLDERS_PATH.exec(pathname)?.[1] ?? null;
}

/** The seconds until a collection's next refresh time. */
export function secondsToRefresh(slug: string, nowMs: number): number {
  const offset = crc32(slug);
  return REFRESH_EVERY_S - ((Math.floor(nowMs / 1000) + offset) % REFRESH_EVERY_S);
}

export type CacheHeaders = { cacheControl: string; vary: string | null };

/** The caching headers of a holders answer. */
export function holdersCacheHeaders(
  slug: string,
  {
    status,
    mayHaveSession,
    vary,
  }: { status: number; mayHaveSession: boolean; vary: string | null },
  nowMs: number,
): CacheHeaders {
  if (mayHaveSession) return { cacheControl: "private, no-store", vary };
  return {
    cacheControl:
      status === 200 ? `public, max-age=0, s-maxage=${secondsToRefresh(slug, nowMs)}` : "no-store",
    vary: sharedVary(status, vary),
  };
}
