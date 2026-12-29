# Proposal

## Why

Automated clients put most of the load on the site's 2-core host through two reads that no cache answers. Measured on 2026-12-29:

- **`GET /api/v1/activity`:** every hour one client reads all the mints of one season again, 2,000 to 2,900 calls in about 10 minutes, at most 497 a minute. In one such burst the server load went from 3 to between 18 and 23, and the alert job took 174 seconds instead of 12.
- **Holders over `/rpc`:** one address made 44,437 calls in 2 hours, 27% of all site requests. A family of ranking bots made 12,385 more. `/rpc` is the site's own address, so these calls miss the CDN cache built for the public holders path.

The owner does not want to block anyone. A budget per client keeps the reads open and takes away the bursts.

## What Changes

- **BREAKING** for API clients: `GET /api/v1/activity` answers 429 to a client over 60 calls a minute. Its documentation names the limit and the 429.
- **BREAKING** for scripts that use the site's internal address: the holders call over `/rpc` answers 429 over 60 calls a minute. Its message names the public `GET /api/v1/collections/{slug}/holders`, which has no such limit.
- A client is a network (a /48 for IPv6, a /24 for IPv4) and a user agent together. All clients of one network share a total of 300 calls a minute on each read.
- A signed-in viewer has their own 60 holders calls a minute, apart from their network.
- Each of these 429 answers says when to try again.
- When the first page of the Holders tab is refused, the tab says that there were too many requests, in the viewer's language, instead of only "Error loading data".
- When Valkey is down, nobody is refused, as with the present limits.

## What does not change

- The public holders path: its cache, its answers and its lack of a limit.
- The site's own activity feed, which uses `/rpc`.
- Every response with status 200.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `api-openapi`: adds the activity limit, what counts as one client, the network total, when to try again, and that public holders reads are not limited by it.
- `web-collection-holders`: adds the limit on the tab's own read, the budget of a signed-in viewer, the pointer to the public path, and what the tab shows when it is refused.

## Routes

- `GET /api/v1/activity`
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
