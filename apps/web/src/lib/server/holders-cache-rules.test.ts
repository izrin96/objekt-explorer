import { describe, expect, test } from "bun:test";

import {
  holdersCacheHeaders,
  holdersSlug,
  REFRESH_EVERY_S,
  secondsToRefresh,
} from "./holders-cache-rules";

const start = Date.UTC(2026, 11, 23, 4);
const at = (seconds: number) => start + seconds * 1000;
const slug = "divine02-nien-101z";

describe("holdersSlug", () => {
  test("names the collection of a public holders path", () => {
    expect(holdersSlug(`/api/v1/collections/${slug}/holders`)).toBe(slug);
  });

  test("names none for any other path", () => {
    for (const path of [
      `/api/v1/collections/${slug}/holders/`,
      `/api/v1/collections/${slug}/holders/x`,
      `/api/v1/collections/${slug}/serials`,
      "/api/v1/collections/a/b/holders",
      "/api/v1/collections//holders",
      "/api/v1/collections/holders",
      "/api/v1/collections",
      `/ko/api/v1/collections/${slug}/holders`,
      "/rpc/collections/holders",
      "",
    ]) {
      expect(holdersSlug(path)).toBeNull();
    }
  });
});

describe("secondsToRefresh", () => {
  test("two pages asked for at different times end at the same moment", () => {
    const first = secondsToRefresh(slug, start);
    const next = at(first);
    const page1 = next + 60_000;
    const page2 = next + 41 * 60_000;
    expect(page2 / 1000 + secondsToRefresh(slug, page2)).toBe(
      page1 / 1000 + secondsToRefresh(slug, page1),
    );
  });

  test("is never 0 and never more than the 90 minutes, also at the refresh time itself", () => {
    const left = Array.from({ length: REFRESH_EVERY_S * 2 }, (_, s) =>
      secondsToRefresh(slug, at(s)),
    );
    expect([Math.min(...left), Math.max(...left)]).toEqual([1, 5400]);
    expect(secondsToRefresh(slug, at(secondsToRefresh(slug, start)))).toBe(5400);
  });

  test("collections end at different moments", () => {
    const minutes = Array.from({ length: 192 }, (_, i) =>
      Math.floor(secondsToRefresh(`divine02-member${i % 24}-${101 + i}z`, start) / 60),
    );
    expect(new Set(minutes).size).toBeGreaterThanOrEqual(60);
  });
});

describe("holdersCacheHeaders", () => {
  const headers = (status: number, hasCookie: boolean, vary: string | null = "Cookie") =>
    holdersCacheHeaders(slug, { status, hasCookie, vary }, start);

  test("lets a shared cache keep a signed-out answer until the refresh time", () => {
    expect(headers(200, false)).toEqual({
      cacheControl: `public, max-age=0, s-maxage=${secondsToRefresh(slug, start)}`,
      vary: "Accept-Encoding",
    });
  });

  test("keeps every answer to a request with a cookie out of every cache", () => {
    for (const status of [200, 400, 500]) {
      expect(headers(status, true)).toEqual({ cacheControl: "private, no-store", vary: "Cookie" });
    }
  });

  test("keeps errors out of every cache", () => {
    for (const status of [400, 404, 500]) {
      expect(headers(status, false)).toEqual({ cacheControl: "no-store", vary: null });
    }
  });
});
