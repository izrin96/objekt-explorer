# Design

## Context

Read at `cd5a5018` on 2026-12-17. No database was read. Production was read only through public `GET` requests to the list and a read-only pass over the proxy's access log. Cloudflare is the CDN in front of objekt.top. Each claim below is labelled measured, from code (file and line), from docs (with the page), inferred, or unverified.

### The path, end to end

- **Route.** `apps/web/src/routes/api/v1.collections.ts:6-11` is the exact path `/api/v1/collections`. It calls `cachedCollectionList(request, handleOpenApi)`. The `/api/v1/collections/{slug}/...` paths fall to `routes/api/v1.$.ts:5-9`, which calls `handleOpenApi` directly. They never pass the list's cache.
- **OpenAPI handler.** `apps/web/src/lib/server/open-api.ts:9-30` puts only the request headers in the context (`:27`). It has an error-log interceptor and the reference plugin. There is no auth, rate limit or CORS middleware.
- **Procedure.** `packages/api/src/routers/collections.ts:70-102` is `pub` (`orpc.ts:49`, the bare base). It is not `optionalAuthed`, which is where `getSession` and `Set-Cookie` live (`orpc.ts:31-47`). The handler reads one header, `if-modified-since` (`:82-84`), and its input (`artist`, `at`, `originals`, `ids`, `schemas/collections.ts:113-122`). It returns 304 with `last-modified` only (`:90-92`), or 200 with `last-modified` and `cache-control: private, max-age=0, must-revalidate` (`:94-101`).
- **Service.** `fetchCollectionList` (`services/objekt/collection.ts:116-156`) reads the Redis bump key and the newest row in scope, then serves the cached full rows, an artist subset of them (`shapeArtistRows`, `lib/collection-shape.ts:33-42`, a set filter, so artist order does not matter), or a fresh query for `at`. `overrideCollection` (`packages/lib/src/server/objekt.ts:36-60`) is a pure map of the row: processed images over source images, and the band image. Staff colour overrides and pins are stored on the indexed row itself (`web-admin` Colour overrides win over the source), so they arrive as plain columns. Nothing reads a user, a session, a locale or a flag.
- **Origin cache.** `apps/web/src/lib/server/collection-list-cache.ts` keeps the unfiltered list per shape (`listCacheKey`, `collection-list-cache-rules.ts:17-26`), serialised and compressed in br and gzip. It copies the procedure's 200 headers (`:44`), adds `Vary: Accept-Encoding` (`:53`), and builds its own 304 with `Last-Modified` only (`:58-63`).
- **Server entry.** `apps/web/src/server.ts:55-58` wraps every response in `paraglideMiddleware`, then adds four fixed security headers (`:35-53`). Paraglide's strategy includes `cookie` (`vite.config.ts:91`), so `withVary` adds `Cookie` to `Vary` on every response from 200 to 599 (`src/paraglide/server.js`, `getVaryFields` and `withVary`). It sets no cookie (from code: the middleware has no `Set-Cookie`). The Bun server (`apps/web/server.ts:112-137`) adds `Cache-Control` only to `text/html`. It compresses through `bun-server/compress.ts:38-74`, which skips a response that already has `Content-Encoding`. Its own error answer is a plain 500 with no headers (`:135`, `:142`).
- **Rate limits and client address.** No limiter runs on this path. `rateLimit` and `isIpRateLimited` (`services/redis.ts:134-144`) are called from `cosmo-link`, `live`, `list-rules` and `trade` routers only, so this path never answers 429. `clientIp` (`packages/lib/src/client-ip.ts`) is not read on this path.

### Measured on production (2026-12-17, public GETs)

| Request | Status | `Cache-Control` | `Vary` | `Set-Cookie` |
| --- | --- | --- | --- | --- |
| `?originals=false&ids=false`, `If-Modified-Since` in 2099 | 304 | none | `Cookie` | none |
| `?originals=maybe` | 400 | none | `Cookie, Accept-Encoding` | none |
| `?artist=idntt&originals=false&ids=false` with a `PARAGLIDE_LOCALE=ko` cookie | 200 | `private, max-age=0, must-revalidate` | `Cookie, Accept-Encoding` | none |
| `?at=2025-01-01T00:00:00Z&...`, conditional | 304 | none | | none |

All four said `cf-cache-status: DYNAMIC`. The 400 body is English JSON (`"Input validation failed"`). The idntt subset's body had the same SHA-1 with and without `Cookie: PARAGLIDE_LOCALE=ko; foo=bar` and `Accept-Language: ja`. The `at=2025-01-01` list's `Last-Modified` was the same as the unfiltered list's (03:04:00 GMT): a past `at` list moves with every change.

### Traffic (measured, proxy access log)

24 hours to 08:50 UTC 2026-12-17. GET, host objekt.top, path exactly `/api/v1/collections`. "Web" means `originals=false&ids=false`, the shape the web app sends (`features/objekt/collections-url.ts:7-14`).

| Shape | 200s | MB sent | 304s |
| --- | --- | --- | --- |
| Unfiltered, web | 4,353 | 2,108 | 1,504 |
| One artist, web | 579 | 183 | 631 |
| Two artists, web | 135 | 55 | 118 |
| Three artists, web | 357 | 173 | 507 |
| Any other shape (third-party clients) | 119 | 129 | 1 |
| `at=` | 4 | under 1 | 1 |

The whole site in the same window: 872,342 requests and 8,005 MB. `/rpc` had 249,066 requests and 1,176 MB. The list was 1% of requests and 33% of bytes. The proxy's CPU cost is mostly per request and per TLS handshake, so this change will cut its CPU by much less than a third (inferred). The bytes are what it saves.

### The web app

The list is fetched only in the browser. `collectionOptions` (`features/objekt/queries.ts:19-37`) uses `ofetch` on a relative URL with `staleTime: Infinity` and no in-memory key on `Last-Modified`. When a 304 arrives with no body, which Safari does, it refetches with `cache: "no-store"` (`:30-31`). During SSR the home page only emits a `<link rel="preload">` for the same URL (`routes/(container)/index.tsx:51-61`). Its loader fetches `collections.lead` over `/rpc`, not this path (`:41-43`). There is no service worker (`grep` for `serviceWorker` finds nothing). The selected artists come from a cookie (`config.getSelectedArtists`), and they change only which URL the browser asks for, never the response to a URL. The app relies on the browser revalidating each load (`max-age=0, must-revalidate`), which this change keeps.

### What a user sees after a change today (from code)

`Last-Modified` is the latest of the bump key, the newest row's `created_at` and its UUIDv7 time (`lib/collection-bump.ts:29-37`), read on every request (`collection.ts:128-141`). So a new collection, or a bump from a colour save, a reset or Refresh collection list (`services/admin/collections.ts:282`, `:385`), or from a media run or image processing (`apps/worker/src/job/collection-media/apply.ts:106-107`, `process-collection-images.ts:115-117`), shows on the next load. An edit that sets no bump, such as the indexer saving changed metadata of an existing collection (`apps/indexer/src/main.ts:401-418`), reaches a new visitor within about 10 minutes: 5 minutes of the service's rows (`FULL_LIST_TTL_MS`, `collection.ts:47`) plus 5 of the serialised copy (`collection-list-cache.ts:16`). A browser that already holds the list keeps its copy until the next bump, because the origin answers its conditional request with 304.

### Verdict on viewer dependence

No viewer dependence was found. The content depends only on the URL, on `If-Modified-Since` and, for `Content-Encoding` and `Content-Length`, on `Accept-Encoding`. `Vary: Cookie` is inherited from the locale middleware, not chosen for this path. No response on this path sets a cookie.

## Goals / Non-Goals

**Goals:** the CDN stores the list and the origin stops sending its body when nothing changed. Every promise that a change shows on the next load still holds. No response ever differs by viewer. No error is stored. One switch turns it off.

**Non-Goals:** a purge signal, a positive edge lifetime, any other route, and closing the existing gap for unsignalled edits.

## Decisions

### 1. Let a shared cache store the list; revalidate before each use

A 200 and a 304 say `Cache-Control: public, max-age=0, must-revalidate`. Today's value differs only in `private` becoming `public`. With Origin Cache Control on, which Free, Pro and Business plans cannot turn off, Cloudflare "prefers to cache and revalidate" a `max-age=0` response. Its `must-revalidate` "Does not serve stale. Must revalidate for CDN and for browser" (from docs, https://developers.cloudflare.com/cache/concepts/cache-control/). On revalidation Cloudflare sends `If-Modified-Since` with its copy's `Last-Modified` and keeps its copy on a 304 (from docs, https://developers.cloudflare.com/cache/concepts/revalidation/). The origin already answers that in about 6 ms with no body.

Browsers already get `max-age=0, must-revalidate`, so they keep revalidating every load.

### 2. Edge lifetime: 0 seconds

N is the number of seconds the CDN may serve its copy without asking the origin. This change sets N = 0. Raising it later means adding `s-maxage=N`.

Why 0:

- **The saving is in bytes, not requests.** The list is 1% of requests and 33% of bytes. At N = 0 every request still reaches the origin, but as a conditional that is answered 304 with no body unless the list changed. A body leaves the origin once per change per CDN location, or per upper tier with tiered caching.
- **Freshness stays exactly as today.** Every "on the next load" promise in `web-admin` (A colour change reaches browsers on their next load, Refresh collection list, the Reset scenarios) and `worker-collection-media` (Browsers see filled media on their next load) holds unchanged. No delta is needed there.
- **Traffic per location is thin.** About 8,500 list requests a day is 6 a minute worldwide, spread over many locations. A 60-second lifetime would turn few of them into pure hits beyond what revalidation already saves (inferred).
- **No plan minimum is in play.** Cloudflare's minimum Edge TTL is 2 hours on Free and 1 hour on Pro (from docs, https://developers.cloudflare.com/cache/how-to/edge-browser-cache-ttl/). No page says whether it also clamps an origin `s-maxage`, so that is unverified. `max-age=0` is described as cache-and-revalidate, so it does not depend on that answer.

Worst-case lateness, adding the CDN to the origin's own bounds:

| Change | Today | N = 0 (chosen) | N = 60 |
| --- | --- | --- | --- |
| (a) New collection | next load | next load | 60 s; 120 s if a lower tier ignores its upper tier's age (unverified) |
| (b) Bump: colour save or reset, Refresh collection list, media run | next load | next load | 60 s, or 120 s as above |
| (c) Unsignalled row edit | new visitor: about 10 min; browser holding the list: next bump | everyone served by a location holding a copy: next bump | same as N = 0 |

Row (c) is the one regression, and N does not change it. A stored CDN copy behaves like a browser that holds the list: its conditional request is answered 304 until `Last-Modified` moves. See Risks.

If the owner later raises N to 60, these need MODIFIED deltas to say "within 60 seconds": `web-admin` A colour change reaches browsers on their next load, Refresh collection list, Reset to the source colour (two scenarios), Differs from Cosmo groups (Use Cosmo), `worker-collection-media` Browsers see filled media on their next load and Cosmo's text colour under staff overrides (After a Reset), and this change's own A marked change shows through a shared cache.

### 3. Every 200 shape is in scope: unfiltered, artist subsets and `at`

One rule matches the path, and the router sets one header for every 200. In the 24 hours measured, artist subsets were 1,071 full downloads and 411 MB (16% of the list's bytes). Third-party shapes were 129 MB. Unfiltered was 2,108 MB.

- **The risk is the same as for the unfiltered list.** Every shape is built by the same viewer-free code, and each URL is its own cache entry.
- **The cost is fragmentation only.** Artist order comes from each user's saved selection, so `artist=a&artist=b` and `artist=b&artist=a` would be two entries. The body does not depend on order (`shapeArtistRows` filters by set). "Sort query string" is on every plan (from docs, https://developers.cloudflare.com/cache/how-to/cache-keys/), so the rule turns it on.
- **Excluding subsets would cost code.** The router would need a second header branch to keep 16% of the bytes off the CDN, for no lower risk.

`at=` gets the same header. It is not immutable history. Its `Last-Modified` is the global one (measured), and its rows pass `overrideCollection` and carry current colours and media at read time. With N = 0 it revalidates like every other shape, and it is 5 requests a day.

### 4. `Vary` drops `Cookie` on this path

The list's 200 says `Vary: Accept-Encoding`. Its 304 says the same, since HTTP asks a 304 to repeat the 200's `Cache-Control` and `Vary` (RFC 9110 section 15.4.5).

This is safe because nothing on the path reads a cookie (Context), and the body was byte-identical with and without a locale cookie and `Accept-Language` (measured). By default Cloudflare "does not consider vary values in caching decisions" except `Accept-Encoding` (from docs, https://developers.cloudflare.com/cache/concepts/cache-control/). So `Vary: Cookie` would not block the CDN. It is removed anyway, for three reasons:

- It is untrue for this path.
- A browser keyed on `Cookie` throws its copy away whenever any cookie changes, such as a session refresh or a locale switch, and downloads the full list again.
- A later Vary setting on the CDN could start honouring it.

It is removed in `apps/web/src/server.ts`, after `paraglideMiddleware`, for this exact path only. Paraglide's own `routeStrategies: [{ match, exclude: true }]` would also do it. Rejected: route strategies pull Paraglide's URLPattern polyfill into its runtime (the `lazyUrlPatternPolyfill` docs in `@inlang/paraglide-js` 3.5.1 `compiler-options.d.ts`), and that runtime is shared with the client bundle (inferred).

### 5. Errors say `no-store`

The server wrapper (`apps/web/src/server.ts`, after the language middleware, so it sees the final response of a thrown error too) sets `Cache-Control: no-store` on any status other than 200 and 304. The route does not. Today a 400 carries no `Cache-Control` (measured). Under the rule's Edge TTL mode ("Use cache-control header if present, bypass cache if not") an error without the header is already bypassed. Cloudflare also caches no status other than 200, 206, 301, 302, 303, 404 and 410 by default (from docs, https://developers.cloudflare.com/cache/how-to/configure-cache-status-code/). `no-store` keeps that true if the rule's mode is ever changed. A 400 or 500 from oRPC passes through the wrapper. The Bun server's own two plain 500s (`apps/web/server.ts`) say `no-store` themselves. The proxy's 502 and 504 are not the app's responses and carry no `Cache-Control`, so the rule bypasses them and Cloudflare does not cache them by default.

### 6. Headers per response class

| Response | `Cache-Control` | `Vary` | `Last-Modified` | At the CDN |
| --- | --- | --- | --- | --- |
| 200 unfiltered (any `originals`, `ids`) | `public, max-age=0, must-revalidate` | `Accept-Encoding` | yes | stored, revalidated before each use |
| 200 artist subset | same | same | yes | same, one entry per sorted query |
| 200 with `at=` | same | same | yes | same |
| 304 | same | `Accept-Encoding` | yes | refreshes the stored copy |
| 400 invalid input | `no-store` | none, or `Accept-Encoding` when the body is large enough to be compressed | none | not stored |
| 404 for HEAD, POST and other methods | `no-store` | none | none | not stored |
| 429 | never sent by the origin on this path; one from the CDN's own rate limiting is not an origin response | | | not stored |
| 500 from oRPC | `no-store` | none, or `Accept-Encoding` when compressed | none | not stored |
| 500 from the Bun server | `no-store` | none | none | not stored |
| 502 or 504 from the proxy | none (not the app's) | none | none | not stored (bypass mode; not cached by default) |

The headers are set for the path with or without one trailing slash. oRPC routes `/api/v1/collections/` to the same procedure, and TanStack Start passes it to the same route and `cachedCollectionList` (measured on `vite dev`). `isCollectionListPath` matches that one form and nothing else: `/api/v1/collections/rarity`, a slug path, another case, a doubled slash, an encoded form and a locale-prefixed path are other routes. The CDN rule in Decision 7 matches the exact path only, so the trailing-slash form is not stored there, but its headers are the same.

The four security headers stay on every response. They are the same for everyone.

### 7. The CDN rule (owner's runbook)

The code ships first (tasks 1 and 2). Until the rule exists the CDN does not store JSON at an extension-less path (from docs, https://developers.cloudflare.com/cache/concepts/default-cache-behavior/), so the code alone changes nothing at the CDN.

1. Dashboard, zone objekt.top, Caching, Cache Rules, Create rule. Name: `Collection list: store and revalidate`.
2. Custom filter expression: `(http.host eq "objekt.top" and http.request.method eq "GET" and http.request.uri.path eq "/api/v1/collections")`. `uri.path` excludes the query string, and `eq` matches only this path. `/api/v1/collections/`, `/api/v1/collections/rarity` and `/api/v1/collections/<slug>/holders` do not match.
3. Cache eligibility: Eligible for cache.
4. Edge TTL: "Use cache-control header if present, bypass cache if not".
5. Browser TTL: "Respect origin". This step matters. Without it, the zone's Browser Cache TTL (default 4 hours) can replace a shorter origin value (from docs, https://developers.cloudflare.com/cache/how-to/edge-browser-cache-ttl/), and browsers would keep the list for hours without asking.
6. Cache key: turn on Sort query string. Leave Ignore query string off.
7. Status code TTL (optional, a second guard): 400 to 599, `no-store`.
8. Leave Serve stale content while revalidating at its default. `must-revalidate` already disables serving stale (from docs, cache-control page).
9. Check that no other Cache Rule matches `/api/*`, then deploy the rule.
10. Caching, Tiered Cache: turn on Smart Tiered Caching Topology, available on every plan (from docs, https://developers.cloudflare.com/cache/how-to/tiered-cache/). Only an upper tier then fetches a changed body from the origin.

To turn it off fast, disable the rule in Cache Rules. With N = 0 no copy is served without the origin's say, so nothing stale lingers. Development Mode also suspends caching for 3 hours without purging (from docs, https://developers.cloudflare.com/cache/reference/development-mode/). If the dashboard is out of reach, an origin deploy that puts `private` back works too: `private` makes the CDN bypass even under an eligible rule (from docs, https://developers.cloudflare.com/cache/troubleshooting/investigating-uncached-responses/).

### 8. A date in the future is not a current copy

`ifModifiedSinceMs` takes the current time and returns 0 for a date more than 60 seconds after it, so the answer is a full 200. A shared cache must never be handed a bodiless 304 marked `public` for a list it does not hold. The 60 seconds covers clock difference between the web host, the worker and the indexer that write the times behind `Last-Modified`, which a browser or the CDN sends back unchanged. `Last-Modified` is never later than that unless a row carries a future time, and then conditionals simply get the full list. A date up to the margin ahead still gets a 304. This does not hide the list: anyone can send a past `Last-Modified` read from any 200, so the rule narrows the odd case and is not a defence by itself.

## Alternatives

- **Purge on change with a long lifetime.** The site would call the purge API after every change. Bumps have one writer path to hook (`bumpCollectionList`, plus the two worker writers), but a new collection is not a bump. It is the indexer inserting a row, which today is noticed only because every request reads the newest row. Purging on it would need a hook in the indexer, which has no Redis and no CDN credentials, or a poller. Every subset and shape URL would also need a purge, by prefix or by tag. Both are on every plan (from docs, https://developers.cloudflare.com/cache/how-to/purge-cache/), but a missed purge is staleness with no bound. Rejected for this step: revalidation gets the same bytes saving with no new signal.
- **A versioned URL** (`/api/v1/collections?v=<modified-at>`, stored for a year). The web would first need the version from somewhere, which is another request or an SSR value, and third-party clients would not benefit. Rejected.
- **A positive lifetime now** (`s-maxage=60`). It saves few extra requests at this traffic and needs seven spec deltas (Decision 2). The Free plan's minimum Edge TTL question is also unverified there. Rejected for now. Open Question 2 keeps it.
- **`stale-while-revalidate` or `stale-if-error`.** `s-maxage` and `must-revalidate` disable the first on Cloudflare (from docs, revalidation page). The second helps only if the origin is down, when the page that uses the list is down too. Not added.

## Risks

- **A wrong body cached for everyone.** This needs a response that depends on the viewer. The trace found none. If a later change put `Set-Cookie` on this path, Cloudflare would not store that response under this rule, because the rule sets no explicit Edge TTL (from docs, https://developers.cloudflare.com/cache/concepts/cache-behavior/). A later change that makes the list depend on the viewer, such as moving `list` from `pub` to `optionalAuthed`, must put `private` back in the same commit. The `api-openapi` requirement Collection list in a shared cache states that rule.
- **A cached error.** Covered by `no-store`, bypass mode and the optional status rule (Decision 5).
- **Staleness after a drop.** None at N = 0 (Decision 2, rows a and b). The verification checks it after a real change.
- **Unsignalled edits** (Decision 2, row c). A location holding a copy keeps serving it, after a 304, until the next marked change, which is a new collection or a bump. New visitors there no longer get the origin's 10-minute bound. Browsers that hold the list already live with this today. The writer known to do this is the indexer saving changed metadata of an existing collection. Open Question 5 has the root fix. The owner can force it at once with Refresh collection list.
- **Third-party clients.** Same body, same `Last-Modified`, same 304s. Their own shared caches may now store the list, and they also revalidate each use. Origin logs will show fewer full downloads from them, and nothing on this path rate-limits or counts them.
- **Browser TTL override.** If runbook step 5 is skipped, browsers may hold the list for hours. The verification checks the header browsers receive.
- **Plan limits.** Cached objects are limited to 512 MB on Free, Pro and Business (from docs, default-cache-behavior page). The largest body is 15.8 MB uncompressed (measured by the owner). Cloudflare asks the origin for br or gzip and converts between encodings for clients (from docs, https://developers.cloudflare.com/speed/optimization/content/compression/). Whether it stores one copy per encoding is unverified, and no plan limit depends on it.

## Verification after the switch

Run from any machine. `U='https://objekt.top/api/v1/collections?originals=false&ids=false'`.

0. Before the rule (check 0, run again after it), the same request bare and with `Cookie: PARAGLIDE_LOCALE=ko`, `Origin: https://example.com` and `Accept-Language: ja` must give identical headers apart from the date, and no `access-control-*` header.
1. On a URL nobody else requests (the schema drops unknown keys, so `&probe=<random>` gives a fresh cache key), send `If-Modified-Since: Thu, 01 Jan 2099 00:00:00 GMT` and record the status and `cf-cache-status`. Then a plain GET of the same URL must be 200 with a full body. If it is 304 or empty, disable the rule.
2. `curl -sS -o /dev/null -D - --compressed "$U"` twice. The first says `cf-cache-status: MISS`. The second says `REVALIDATED`, or `HIT` if Cloudflare serves within the same second. Both carry `cache-control: public, max-age=0, must-revalidate` exactly (the Browser TTL check), `vary: Accept-Encoding` and no `set-cookie`.
3. `curl -sS -o /dev/null -D - -H "If-Modified-Since: <the Last-Modified from step 2>" "$U"` gives 304. Whether the CDN answers that itself from a stored 200 is unverified, so record the `cf-cache-status` it shows. Either way the proxy log must show a 304 with 0 bytes, or no line at all.
4. The same as step 2 with `-H 'Cookie: PARAGLIDE_LOCALE=ko'` and a body hash: the hash equals step 2's.
5. `curl -sS -D - 'https://objekt.top/api/v1/collections?originals=maybe'` twice: 400, `cache-control: no-store`, and never `HIT` or `REVALIDATED`.
6. `https://objekt.top/api/v1/collections/<slug>/holders` still says `DYNAMIC`.
7. After the next real change (a new collection, or the owner's Refresh collection list), step 2 shows the new `Last-Modified` and `cf-cache-status: EXPIRED` on its first request.
8. Read-only on the host, 24 hours after the switch: run the counting query from Context over the same hours of the day. Pass: 200s on the path fall by at least 80% and their bytes with them. 304s rise. The proxy's total bytes for the site fall by about the list's share.

## As built

All of this is measured on production on 2026-12-17 with public `GET` requests and a read-only pass over the proxy log.

### Before the rule (task 2.1)

The web image built at 09:35 UTC was running from 09:41 UTC. Every response below said `cf-cache-status: DYNAMIC`.

| Request | Status | `cache-control` | `vary` |
|---|---|---|---|
| Unfiltered, with br, gzip and identity | 200 | `public, max-age=0, must-revalidate` | `Accept-Encoding` |
| `artist=artms` | 200 | same | same |
| `artist=artms&at=2026-06-01T00:00:00Z` | 200 | same | same |
| The path with a trailing slash | 200 | same | same |
| Conditional with the list's own `Last-Modified`, unfiltered and `artist=artms` | 304 | same | same |
| Conditional dated 2099 | 200, full body | same | same |
| `?originals=maybe` | 400 | `no-store` | `Accept-Encoding` |
| `HEAD` and `POST` on the path | 404 | `no-store` | none |
| `/api/v1/collections/rarity` and `/<slug>/holders` | 200 | none | `Cookie, Accept-Encoding` |

Check 0: `artist=idntt` sent bare and sent with `Cookie: PARAGLIDE_LOCALE=ko; foo=bar`, `Origin: https://example.com` and `Accept-Language: ja` gave identical headers apart from the date and the ray id, and the same body hash. No response carried `set-cookie` or an `access-control-*` header.

### After the rule (tasks 3.1 and 4.1)

The owner turned the rule on at about 09:48 UTC. The zone's plan is not recorded yet.

- **Step 1, the future-date probe.** On a fresh `probe=` URL, a conditional dated 2099 got a 304 with `cf-cache-status: MISS`. The CDN fetched the full list from the origin without the client's condition, stored it, and answered the condition from its own copy. The plain `GET` that followed got 200 with `REVALIDATED` and the full body (17,498 collections). So a bodiless answer is not what gets stored, and the CDN answers a client's `If-Modified-Since` itself. Both were unverified before.
- **Step 2.** The web's shape (`originals=true&ids=true`) said `MISS` on the first request and `REVALIDATED` on each later one, for br, gzip and identity. Every response carried `cache-control: public, max-age=0, must-revalidate` exactly, so Browser TTL respects the origin, and `vary: Accept-Encoding` with no `set-cookie`.
- **Step 3.** A conditional with the list's `Last-Modified` got 304 with `REVALIDATED`.
- **Step 4.** `artist=idntt` with `Cookie`, `Accept-Language` and `Origin` headers gave the same body hash as the bare request.
- **Sort query string.** `artist=artms&artist=idntt` said `MISS`, and `artist=idntt&artist=artms` right after it said `REVALIDATED`: one entry for both orders.
- **Step 5.** `?originals=maybe` twice: 400, `no-store`, `cf-cache-status: BYPASS` both times.
- **Step 6.** `/<slug>/holders`, `/rarity`, the trailing-slash form, `HEAD` and `POST` all said `DYNAMIC`. `HEAD` still gets the origin's 404, since the rule matches `GET` only.

At the origin, in the 20 minutes before the deploy the path answered 200 two hundred times (95.6 MB) and 304 ninety times. In the first minute after the rule, which is mostly these checks, it answered 200 six times (3.6 MB) and 304 eighteen times. That window is too short to state a saving; task 4.3 measures it over 24 hours.

Still open: step 7 after the next real change to the list (task 4.2), the 24-hour count (task 4.3) and the rollback timing (task 5.1).

## Rollback

Disable the rule (runbook, last paragraph), and the path answers `DYNAMIC` on the next request (rule propagation time unverified; measure it in task 5). Leave the code in place: it is correct without the CDN. Revert the code only if a header itself is wrong.

## Open Questions

1. **Which Cloudflare plan is the zone on?** Recommended answer: any plan works for N = 0. Rule eligibility, Sort query string, Smart Tiered Cache and purge are on every plan (from docs). The plan matters only for a later `s-maxage` (Question 2).
2. **N = 0 or a positive lifetime?** Recommended: 0 now. Revisit only if origin 304s or added latency show up after task 4. Before raising N on Free or Pro, measure whether `s-maxage=60` is honoured or raised to the plan minimum.
3. **Artist subsets and `at` in or out?** Recommended: in, with Sort query string on (Decision 3).
4. **Is Tiered Cache on today?** Recommended: turn on Smart Tiered Caching Topology (runbook step 10).
5. **Should unsignalled edits bound themselves?** Recommended: yes, in a follow-up change rather than this one. When the origin rebuilds its rows (every 5 minutes) and their content differs from the previous build while `Last-Modified` did not move, it bumps the list. That closes the gap for the CDN and for browsers that hold the list today. Until then, Refresh collection list forces it.
