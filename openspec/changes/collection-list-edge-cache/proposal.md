# Proposal

## Why

The collection list, `GET /api/v1/collections`, is the heaviest response the site sends. In the 24 hours to 2026-12-17 08:50 UTC it was 8,466 of 872,342 requests to the site (1%), but 2,673 MB of the 8,005 MB the proxy sent (33%). That was 5,544 full downloads of 0.3 MB to 1.5 MB each, compressed. The origin is a 2-vCPU host that is short of CPU, and every one of those bytes passes the proxy.

Every requester gets the same list for the same address. The response still says `private`, so the CDN in front of the site passes every request through to the origin. If the CDN may store the list and checks it with the origin before each use, the origin answers with a small 304 instead of the body. The CDN fetches the body again only when the list has changed.

## What Changes

- A 200 or 304 from the collection list says `Cache-Control: public, max-age=0, must-revalidate` instead of `private, max-age=0, must-revalidate`. A shared cache may store it, and every cache, the browser's included, revalidates before each use. Browsers behave as they do today.
- The list no longer sends `Vary: Cookie`. The site's locale middleware adds it to every response, but the list never depends on a cookie.
- Every other status on that path (400, 5xx) says `Cache-Control: no-store`.
- A 304 carries the same `Cache-Control` as the 200, as HTTP requires.
- The owner adds one CDN cache rule for exactly this path and method, and turns on tiered caching. Turning the rule off returns everything to today's behaviour.

## What does not change

- No purge call, no new signal, no indexer hook. A change that marks the list as changed today still shows on the next load.
- The API shape, the parameters, the body and `Last-Modified` stay the same. One conditional case changes: a date in the future now gets the full list instead of a 304 (design Decision 8). Third-party clients need no change.
- The web app's fetch, its query cache and its Safari 304 fallback stay the same.
- Other `/api/v1` paths, `/rpc` and pages are untouched, with one caveat: the compression layer now adds `Accept-Encoding` to `Vary` only when the response does not already name it. Every response the app sends today comes out the same as before.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `api-openapi`: adds "Collection list in a shared cache", "A marked change shows through a shared cache" and "Collection list errors are not stored".

`web-admin` and `worker-collection-media` promise that a colour save, a refresh or a media run shows on the next load. Revalidation before every use keeps that promise, so neither changes (design Decision 2).

## Routes

`GET /api/v1/collections` only: response headers change, the body does not. `/api/v1/collections/{collectionSlug}/...` and every other route are unchanged.

## Non-goals

- A positive edge lifetime (`s-maxage`), `stale-while-revalidate` or `stale-if-error` (design Decision 2 and Open Question 2).
- Making an unsignalled collection edit mark the list as changed (design Risks, Open Question 5).
- Purge on change, cache tags or a versioned URL (design Alternatives).
- Caching any other API route at the CDN.

## Impact

- `packages/api`: `routers/collections.ts`, and `lib/not-modified.ts`, which gets one constant and stops counting a date in the future as a current copy.
- `apps/web`: `src/server.ts` (the headers are set there, not in `routes/api/v1.collections.ts`, which is unchanged), `lib/server/collection-list-cache-rules.ts` with its test, `bun-server/compress.ts` with a small `bun-server/vary.ts`, and `server.ts` (the Bun server's own 500s say `no-store`).
- The CDN: one cache rule and tiered caching, both set by the owner by hand. The code ships first and is safe on its own, since the CDN does not store JSON without the rule.
