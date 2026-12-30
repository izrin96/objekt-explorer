# Proposal

## Why

Automated clients put much of the load on the site's 2-core host through two reads. Measured on 2026-12-29:

- **`GET /api/v1/activity`:** every hour one client reads all the mints of one season again, 2,000 to 2,900 calls in about 10 minutes, at most 497 a minute. In one such burst the server load went from 3 to between 18 and 23, and the alert job took 174 seconds instead of 12.
- **Holders over `/rpc`:** one address made 44,437 calls in 2 hours, 27% of all site requests. A family of ranking bots made 12,385 more. `/rpc` is the site's own address, so these calls miss the CDN cache built for the public holders path.

Read again on 2026-12-30, 15:31 to 16:03 UTC, 47,827 requests: these callers made 34% of the requests and held 24% of the server's time.

- **Holders over `/rpc`:** the same address made 9,918 calls, up to 474 a minute.
- **Holders over the public path:** one network read 3,375 pages, up to 706 a minute. Each page was a different one, so the CDN held none of them and the site answered every call. The load went from 5 to 33, though a deploy fell in the same minutes.

The first form of this plan left the public path without a limit, on the grounds that the CDN answers it. That holds for a page someone asked for before, not for a client that reads every page once.

The owner does not want to block anyone. A budget per client keeps the reads open and takes away the bursts.

## What Changes

- **BREAKING** for API clients: `GET /api/v1/activity` answers 429 to a client over 60 calls a minute. Its documentation names the limit and the 429.
- **BREAKING** for scripts that read holders: `GET /api/v1/collections/{slug}/holders` and the site's own `/rpc` holders call share one limit, 60 calls a minute. A page the CDN holds never reaches the site and does not count. The 429 says so and names the public path.
- A client is a network (a /48 for IPv6, a /24 for IPv4) and a user agent together. All clients of one network share a total of 300 calls a minute on each read.
- A signed-in viewer has their own 60 holders calls a minute, apart from their network.
- Each of these 429 answers says when to try again.
- When the first page of the Holders tab is refused, the tab says that there were too many requests, in the viewer's language, instead of only "Error loading data".
- When Valkey is down, nobody is refused, as with the present limits.

## What does not change

- The public holders path's cache, and its answers with status 200.
- The site's own activity feed, which uses `/rpc`.
- Every response with status 200.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `api-openapi`: adds the activity limit, the holders limit shared by both addresses, what counts as one client, the network total and when to try again.
- `web-collection-holders`: adds the limit on the tab's own read, the budget of a signed-in viewer, the pointer to the cached public path, and what the tab shows when it is refused.

## Routes

- `GET /api/v1/activity`
- `GET /api/v1/collections/{slug}/holders`
- `/rpc/collections/holders`, alone or inside a batch
- The Holders tab of the objekt drawer, wherever the drawer opens

## Non-goals

- Blocking a client.
- API keys, or asking the makers of tools for contact details.
- A rule in the CDN or the proxy.
- Limits on other reads.
- Making the activity query itself cheaper.

## Impact

- `packages/api`: a new pure module for the budgets, the shared request context, the limit service, and the activity and collections routers.
- `apps/web`: the `/rpc` and `/api/v1` handlers, and the Holders tab.
- Valkey: a few short-lived counters for each active client.
- Web deploy only: no worker deploy, no migration, no new environment variable, no new translation.
