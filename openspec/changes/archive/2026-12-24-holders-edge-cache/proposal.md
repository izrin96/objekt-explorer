# Proposal

## Why

One client reads every holders page of 192 collections through the public API every 5 minutes. On 2026-12-23 it made about 195,000 of the site's 449,000 requests (43%) by 04:43 UTC, in bursts of up to 3,400 requests a minute, on a host with 2 CPUs whose load stood between 4 and 34 that morning. The owner does not want to block it.

The server already keeps each collection's ranking for 60 seconds, so 94% of these requests need no ranking query. Each one still costs the proxy, the web server and a nickname read. Only an answer given before the request reaches the host saves that.

## What Changes

- A signed-out answer of `GET /api/v1/collections/{collectionSlug}/holders` tells a shared cache it may keep it. Each collection has its own refresh time every 90 minutes, and all its pages expire together then.
- An answer to a request that carries a cookie, and every error, tells every cache not to store it.
- The API reference says these figures can be up to about 90 minutes old.
- The owner adds one CDN cache rule for this path, for requests without a cookie. Turning the rule off returns everything to today's behaviour.

Replayed over the client's own requests of that morning, 94% would not reach the host: about 2,300 an hour instead of 41,000, and at most 307 in one minute instead of about 3,400.

## What does not change

- The Holders tab on the site. It reads another address (`/rpc`) and stays as fresh as today.
- The response body, the parameters, the ranking and its 60-second cache.
- The collection list and its own CDN rule.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `api-openapi`: adds "Holders in a shared cache", "One refresh time per collection" and "Holders answers that are not stored".

`web-collection-holders` promises figures no more than fifteen minutes old in the Holders tab. That promise is about the tab, which this change does not touch, so it stays as it is.

## Routes

`GET /api/v1/collections/{collectionSlug}/holders` only: its caching headers and its text in the API reference.

## Non-goals

- A rate limit on the public API, or blocking any client. The backlog item keeps that part.
- Caching any other API route at the CDN.
- A longer ranking cache on the server. It would save few ranking queries and none of the cost per request.
- Clearing the CDN's copy when a copy changes hands.

## Impact

- `apps/web`: a new pure module `src/lib/server/holders-cache-rules.ts` with its test, and `src/server.ts`, which sets the headers.
- `packages/api`: the description of the route in `routers/collections.ts`.
- The CDN: one cache rule, set by the owner by hand after the web is deployed. The code is safe on its own, since the CDN stores no JSON without a rule.
- Web deploy only: no worker deploy, no migration. It ships before `want-count`.
