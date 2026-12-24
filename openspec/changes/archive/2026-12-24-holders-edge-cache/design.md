# Design

## Context

Read at `986a9498` on 2026-12-23. No database was read. Production was read only through the proxy's access log and two public `GET` requests.

**The client.** From 23:57 UTC on 2026-12-22 to 04:42 UTC the next day it sent 194,726 holders requests for 3,422 addresses in 192 collections, always `limit=50`. It starts a round every 5 minutes, the same page comes back after 300 seconds (median), and the pages of one collection are read within 15 seconds (median). It used 70 addresses in 10 minutes, on cloud hosts, so a limit per address would not hold it.

**What a request costs today.**

| Step | Cost |
| --- | --- |
| Proxy | TLS and one JSON log line |
| Web, `fetchHolders` (`packages/api/src/services/objekt/holders.ts`) | reads and parses the collection's whole ranking from Redis to return 50 rows of it |
| Indexer database | one ranking query per collection and minute; 94% of the client's requests find it in Redis |
| Main database | one nickname read for the rows returned |

The web part took 594 ms at the median and 4.5 s at the 90th percentile that morning, with the host overloaded.

**The two callers.** The site's tab calls `collections.holders` over `/rpc` (`apps/web/src/lib/orpc.ts`). The public API serves the same procedure at `/api/v1` through `apps/web/src/routes/api/v1.$.ts`. The other 3,987 requests on the public address that day named no browser.

**Who sees what.** The procedure is `optionalAuthed`: with a session, rows of the caller's own addresses are marked and pinned, and the session read can set a cookie. A session comes from a cookie only; no bearer or API key plugin is on.

**What the CDN does today.** The answer has no `Cache-Control`, says `Vary: Cookie, Accept-Encoding`, and is `cf-cache-status: DYNAMIC`. The collection list already goes through a CDN cache rule and tiered caching (`collection-list-edge-cache`), and answers `REVALIDATED`.

## Goals / Non-Goals

**Goals:**
- The CDN answers a repeated signed-out request itself.
- Nothing about a signed-in caller can reach a shared copy, even if the CDN rule is wrong.
- The refreshes do not all fall into one burst.

**Non-Goals:**
- Making one request cheaper once it reaches the host.

## Decisions

### 1. The CDN answers, not a longer cache on the host

A longer ranking cache saves few queries (94% hits at 60 seconds, 98% at 14 minutes) and leaves the proxy, the parsing and the nickname read in place. The 14-minute ranking cache of 2026-11-22 was removed on 2026-12-11, and the 60 seconds of today keep the site's tab fresh.

Unlike the collection list, the CDN may answer without asking the site. For the list the saving is in bytes, so confirming each use is fine. Here the request itself is the cost.

### 2. One refresh time per collection, every 90 minutes

`s-maxage` is the number of seconds until the collection's next refresh time: `P - ((now + hash(slug)) mod P)`, with `P` = 5,400 seconds and `hash` = `crc32` from `node:zlib`. Every page of the collection gets the same moment, whenever it is asked for.

Replayed over the client's requests of that morning, after the first two hours:

| Lifetime | Kept away from the host | An hour, of 41,163 | Busiest minute | Age gap between pages of one collection, median and 90th percentile |
| --- | --- | --- | --- | --- |
| 60 to 90 minutes, by page | 93.3% | 2,738 | 462 | 3,854 s and 4,823 s |
| 60 to 90 minutes, by collection | 93.1% | 2,843 | 728 | 17 s and 301 s |
| **Refresh time per collection, every 90 minutes** | **94.3%** | **2,336** | **307** | **16 s and 31 s** |
| Refresh time per collection, every 60 minutes | 91.6% | 3,471 | 370 | 17 s and 32 s |

The owner asked for 60 to 90 minutes, varied by page. Varying by page would leave pages of one collection more than an hour apart, so a holder who moves up could show on two pages or on none. A refresh time per collection keeps the 90-minute limit, spreads the load better and keeps the pages together.

The table assumes that one copy serves every location (Decision 5).

### 3. Signed out means no cookie

The headers are chosen from the request and the status:

| Request | Status | `Cache-Control` | `Vary` |
| --- | --- | --- | --- |
| no `Cookie` header | 200 | `public, max-age=0, s-maxage=<seconds>` | `Accept-Encoding` |
| any `Cookie` header | any | `private, no-store` | as today |
| no `Cookie` header | not 200 | `no-store` | as today, without `Cookie` |

A cookie that is not a session also counts as signed in. That is stricter than needed and costs nothing, since API clients send none. It needs no session read outside the procedure, and it is the same test that the CDN rule makes, so the two cannot disagree.

`max-age=0` keeps browsers from holding a copy that nobody can clear. `s-maxage` rules out serving an old copy when the site is down; accepted.

**Alternative, dropping the session on this address:** one answer for everyone, but it changes the public API for signed-in callers.

### 4. The headers are set where the list's are

`apps/web/src/server.ts` already sets the list's headers on the final response, after the language middleware that adds `Vary: Cookie`. The holders headers go in the same place, from a pure module `apps/web/src/lib/server/holders-cache-rules.ts` that takes the path, the status, whether there is a cookie and the time. It reuses `listVary` from `collection-list-cache-rules.ts`, renamed `sharedVary`. The time is read before the request runs: an answer that crosses the refresh time would otherwise be kept for a whole new period with figures from before it. Only the exact path, without a trailing slash, takes part, as in the CDN rule. Any other form is answered as today.

### 5. The CDN rule (owner, by hand)

After the web is deployed. Dashboard, zone objekt.top, Caching, Cache Rules, Create rule:

1. Name: `Holders: keep signed-out answers`.
2. Expression: `(http.host eq "objekt.top" and http.request.method eq "GET" and starts_with(http.request.uri.path, "/api/v1/collections/") and ends_with(http.request.uri.path, "/holders") and http.cookie eq "")`
3. Cache eligibility: Eligible for cache.
4. Edge TTL: "Use cache-control header if present, bypass cache if not".
5. Browser TTL: "Respect origin".
6. Cache key: turn on Sort query string.
7. Leave tiered caching on, as `collection-list-edge-cache` set it. Without it every location keeps its own copy, and the client reaches the CDN through at least 72 of its servers.

### 6. The API reference says so

The route gets a description in `packages/api/src/routers/collections.ts`: a signed-out answer may be up to about 90 minutes old. The minute on top of 90 is the ranking cache on the server.

## Risks / Trade-offs

- **The CDN may not keep the short times.** Its docs give a smallest Edge Cache TTL of 2 hours on Free and 1 hour on Pro (https://developers.cloudflare.com/cache/how-to/edge-browser-cache-ttl/) and do not say whether that also applies to an `s-maxage` from the site. The zone's plan is not recorded. → Task 3.2 measures it. If copies live longer than told, turn the rule off and ask the owner.
- **A location could start the time again** for a copy it got from the upper tier. → Task 3.2 works out when a copy was made: the refresh time less its `s-maxage`.
- **Another client pages slowly**, and the refresh time falls between two of its pages. → It can see a holder twice or miss one, as today when the ranking is recomputed.
- **A new collection asked for before its first copy** shows no holders for up to 90 minutes in the API. → Accepted; the site's tab shows them within a minute or two.
- **Someone adds caller-specific data without a cookie** (an API key, a language). → A line in `packages/api/AGENTS.md` names the trap, since that data would be added there.
- **An escaped letter in the slug** (`%2D` for `-`) gives the same collection another refresh time. → Accepted: the 90-minute limit holds, and no client writes it so.
- **An unknown query parameter makes a new address** at the CDN, so such a request reaches the site. → No worse than today.

## Migration Plan

1. Deploy the web. Without the rule the CDN stores nothing, so only headers change.
2. Check the headers (task 3.1).
3. The owner adds the rule, then 3.2 and 3.3.

**Rollback:** disable the rule. Requests reach the site again at once, and no old copy is used. Deploying the previous web instead leaves stored copies in use for up to 90 minutes.

This needs no worker deploy, so it does not touch the one-day check of `want-alert-rechecks`. It takes load off the host during that check, so note the time the rule went on beside its numbers.
