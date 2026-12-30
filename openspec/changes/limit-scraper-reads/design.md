# Design

## Context

Read at `48b767428` on 2026-12-30. No production system was read for this plan. The figures are the owner-approved reads of 2026-12-29, about 14:00 to 17:15 UTC.

**The two reads.**

| Read | Procedure | Served at | Who uses it |
| --- | --- | --- | --- |
| Activity | `activity.feed`, on `pub` (no session) | `/api/v1/activity` and `/rpc` | scripts on `/api/v1`, the site's feed on `/rpc` |
| Holders | `collections.holders`, on `optionalAuthed` | `/api/v1/collections/{slug}/holders` and `/rpc` | the CDN-cached public path, the site's tab and scripts on `/rpc` |

Each procedure has one handler for both addresses. Activity needs its limit on `/api/v1` alone. Holders needs one limit for both: a script refused at one address would otherwise move to the other.

**What the figures ask of a limit.**

| Fact | What follows |
| --- | --- |
| The activity client used 16 addresses of one IPv6 /48 in one burst, at most 64 calls a minute from any one | a limit per address misses it |
| The ranking bots used 6,569 addresses of one /48 | the same |
| At least 5 tools share that /48 | the network alone is too coarse, so the user agent is part of the budget |
| Some calls carry the site's own address as referer and come from that /48 | a referer proves nothing |
| 7,313 of 7,507 activity URLs were different | a cache does not help activity |
| On 2026-12-30 one network read 3,375 different holders pages under `/api/v1`, up to 706 a minute | the CDN does not help against a client that reads each page once |
| Site visitors made 225 holders calls in about 3 hours, at most 11 a minute from one address | 60 a minute leaves them room (Decision 4) |

**What exists.** `packages/api/src/services/redis.ts` has fixed-window counters that fail open. `ipRateLimited` counts per full address. The Trade feed (`limitFeed` in `routers/trade.ts`) counts a signed-in viewer by account and everyone else by address. No limit sends `Retry-After`.

## Goals / Non-Goals

**Goals:**
- One client's burst cannot take the host, whatever address it uses inside its network.
- One tool cannot use up what another tool on the same network needs.
- No visitor to the site notices the limits.
- Everything that decides a budget is testable without Redis.

**Non-Goals:**
- An exact sliding window.
- Stopping someone who sets out to get around the limit. The aim is the load of ordinary scripts.
- Fewer requests at the proxy. A refused call still costs TLS, a proxy log line and a small answer.

## Decisions

### 1. The handler says which address it serves

The shared context in `packages/api/src/orpc.ts` gains an optional `surface: "rpc" | "v1"`. `apps/web/src/routes/rpc.$.ts` passes `"rpc"`, and `handleOpenApi` in `apps/web/src/lib/server/open-api.ts` passes `"v1"`. Activity is limited only on `"v1"`, holders on both.

Without `surface` nothing is limited. That is the server-side client in `apps/web/src/lib/orpc.ts`, which calls procedures directly during a server render. Neither read runs there today: `holdersOptions` is used only by the Holders panel, `activityInfiniteOptions` only by the activity page's hook, and no route loader calls either. If one did, the call would carry the visitor's own headers, not one shared address, and would still not be counted.

**Alternatives:**
- *Reading the request's path in the procedure:* a batched call arrives at `/rpc/__batch__`, and the procedure only has the headers.
- *A check in the route, before the handler:* one batched request carries up to 10 calls and would count as one. The route would also need its own session read.
- *Two procedures per read:* the copies would drift apart.

### 2. One pure module builds the budgets

New `packages/api/src/lib/read-budget.ts`, with no Redis, database or server import:

- `networkOf(address)`: `203.0.113.0/24` for IPv4 and `2001:db8:1::/48` for IPv6. Every spelling of an IPv6 address gives the same network (`::` expanded, lower case, no leading zeros), and an IPv4-mapped one (`::ffff:203.0.113.7`) gives its IPv4 network. Anything that is not an address is its own network. With no address at all it is `unknown`, as in the present limits.
- `readBudgets({ read, surface, userId, headers })`: the budgets to check, in order, each with a key and a maximum. An empty list means no limit.
- `firstOver(budgets, isOver)`: checks them in order and stops at the first that is over. `isOver` is passed in, so a test can use a plain map.

| Caller | Budgets, in order |
| --- | --- |
| Activity on `v1` | client 60, then network 300 |
| Holders on `rpc` or `v1`, signed out | client 60, then network 300, the same counters for both |
| Holders on `rpc` or `v1`, signed in | account 60, the same counter for both |
| Anything else | none |

The address comes from `clientIp` and the headers from `context.headers`, the real HTTP request's. An item inside a batch can bring headers of its own, so the headers oRPC builds for an item are never used: a script could otherwise give each item a new user agent or address.

The user agent goes into the key as a SHA-256 hash, as `recipientRateLimited` does with an email address: it is text of any length that the caller writes. A missing user agent counts as an empty one.

`services/redis.ts` gains one function, `overBudget`, that runs `firstOver` with its own `rateLimitedFailOpen`, and `services/read-limit.ts` holds the refusal both routers use. The existing limits and their keys stay as they are.

### 3. The client's budget is checked first

`firstOver` stops at the first budget that is over, so a refused call never reaches the network's counter. The order matters: if refused calls counted, one tool at 500 a minute would use up the network's 300 alone, and every other tool there would be refused because of it.

A refused call does add to its own counter, but the counter's end is set by its first call and never moves. A client that ignores the 429 gets its 60 again in the next window.

### 4. The numbers

**60 a minute for one client.** The activity client goes from 497 a minute at its peak to 60. At the quiet time of 0.25 s a call, that is about 15 seconds of work in a minute, at most a quarter of one call in progress on average instead of up to 8 at once. Its hourly run of 2,000 to 2,900 pages would take 33 to 48 minutes if it waits as told, so it still fits in its hour. The address with 544 holders calls a minute goes to 60. A ranking that reads 2,500 holders pages takes about 42 minutes instead of 8, and less for each page the CDN holds.

**300 a minute for one network.** That is five clients at their full limit, and 5 is the number of tools counted on the busiest network, so tools that keep to their own limit are not refused because of each other. It also bounds a client that changes its user agent: 300 activity calls a minute at 0.25 s each is about 1.25 calls in progress on average. Both networks measured went higher: 497 and 983 a minute. A lower total, such as 120, would refuse honest tools as soon as three were busy. A higher one, such as 600, would let the activity burst through whole.

**Visitors behind one shared address.** Phones on one mobile network can share a /24 or a /48, and phones with the same browser version send the same user agent, so they share a budget. All visitors of the site together made 225 holders calls in about 195 minutes, a little over 1 a minute, and the busiest address reached 11. Five visitors as busy as that one, on one network, with one browser and in the same minute, make 55 calls.

The browser joins calls made at the same moment into one `/rpc/__batch__` request, and the count of 225 may have missed holders calls inside those. Opening the tab usually sends its call alone, so the count should be near. "After the deploy" checks it.

**Signed-in viewers** get 60 a minute by account, as in the Trade feed, and touch neither counter of their network. A crowded network can then never refuse someone who is signed in. One viewer reaches 60 only by scrolling through about 3,000 holders in a minute, or by reopening a tab after loading that many: the tab reads all its loaded pages again once they are a minute old.

**Fixed windows.** A client can send 60 calls at the end of one window and 60 at the start of the next. Accepted, as in the present limits.

### 5. The 429

`refuse("TOO_MANY_REQUESTS", "user_rate_limit", message, { retryAt })`. The reason code exists and has its text in `en`, `ko` and `ja`, so nothing new is translated.

- **Activity:** "Too many requests from this client or network. Wait the seconds in Retry-After, then go on from your last cursor."
- **Holders:** "Too many requests from this client or network. Wait the seconds in Retry-After. GET /api/v1/collections/{slug}/holders without a cookie is cached for up to about 90 minutes, and an answer from the cache does not count." The path is written as here, without the caller's slug.

A refused public holders call is never cached: `holdersCacheHeaders` gives every status but 200 `no-store`, so the CDN cannot hand one client's 429 to others.

**`Retry-After: 60`, and `data.retryAt` 60 seconds from now.** Many HTTP clients can obey `Retry-After` by themselves, so it can turn a script that repeats at once into one that waits. `api-errors` already asks for `data.retryAt` when a refusal has such a time. The value is the window's full length, as `consumeAuthLimit` gives, so it is never too short. The exact time left would need the counter script, which every limit shares, to return two values. The cost is that a client that sends 60 calls at once waits a little longer than it must.

**How the header gets out.** An oRPC error carries no headers. Both handlers get oRPC's `ResponseHeadersPlugin`, and the shared context gains its optional `resHeaders`. The plugin also covers errors, and for a batch it puts the header on the refused item, not on the whole answer. Read in the installed 1.17.4: the batch plugin has a higher `order`, so it wraps the headers plugin whatever their order in the list. `setResponseHeader`, which sets the session cookie today, would put it on the whole batch.

**The document.** `/activity` gets `errorResponses(400, 429)` and a description that names the limit, the network total and `Retry-After`. It also says how to follow new transfers without reading everything again: start at the newest page and stop at the first transfer already known. That is what the hourly client could do instead. The holders operation gets `errorResponses(400, 429)` and names the same limit, and that an answer from the cache does not count.

### 6. The Holders tab

- **Repeats:** the site's default `retryUnlessClientError` never repeats an answer under 500, and `holdersOptions` does not change it. So a 429 is not sent again until the viewer presses Retry. A test already covers it.
- **First page refused:** the tab shows "Error loading data" with Retry today, which invites pressing it again at once. The panel's own copy of that state is replaced by the existing `LoadError` (`features/trade/load-error.tsx`), which the drawer's Serials and Market tabs already use. Given the error, it adds the translated "Too many requests. Please wait a moment."
- **Later page refused:** the rows stay and `InfiniteSentinel` shows Retry under them. No change.
- **A repeat read of loaded pages refused:** the old rows stay. No change.

### 7. Tests

Pure, in `packages/api/src/lib/read-budget.test.ts`:

- `networkOf`: two addresses in one /24 and in one /48 are equal, neighbours outside it are not; compressed, full and upper-case IPv6 spellings are equal; IPv4-mapped; text that is no address; none.
- `readBudgets`: every row of the table in Decision 2, and no `surface`. A referer changes nothing. Another user agent changes the client key and not the network key. Activity and holders never share a key, and holders has the same keys at both addresses. The key holds no raw user agent.
- `firstOver`, with a map as the counter: 500 calls of one tool leave the network's counter at 60 and another tool's 20 calls pass; 400 calls with 400 user agents give 300 answers; a counter that is never over, as when Valkey is down, refuses nobody.

Tests may not import Redis, so the headers, the batch and the failing store are checked by hand on the built server (tasks 2.3 and 3.2), with local databases and a local Valkey.

## Risks / Trade-offs

- **A client moves to a door that is still open.** The same activity feed is served on `/rpc` without a limit. → Limits on other reads are a non-goal. The checks after the deploy look for such a move, and `surface` makes adding one small.
- **The limit does not bring the load down to calm.** On 2026-12-30 these callers held 24% of the server's time; the rest is other traffic. → Other slow reads are their own work.
- **Refused calls still arrive.** A client that ignores 429 keeps costing the proxy and a little of the web server. → Accepted: the expensive part, the queries, is gone.
- **A client that changes its user agent uses up its network's total**, and other tools there are refused too. → Accepted: the total has to hold somewhere, and signed-in viewers are outside it.
- **An API user with more than 60 activity or holders calls a minute breaks.** → That is the aim. The answer says how long to wait, and the activity one to go on from the last cursor.
- **A script that signs in with several accounts gets 60 holders calls for each**, outside its network's total. → Accepted: an account can be found and dealt with.
- **A signed-out visitor with more than 60 loaded pages, about 3,000 holders, is refused when the tab reads them all again.** → Accepted: the rows stay, and the next minute is free.
- **More log lines.** Each refusal writes one short line in the web's log, and the host sets no size limit on container logs. The heaviest client of 2026-12-29 would have caused roughly 300 a minute. → Kept: the proxy already writes a longer line for the same request, and only the web's log shows a refusal inside a batch. The size is read after the deploy.
- **Valkey is slow instead of down.** Each counter waits up to 1 second before the call goes on, so a call can wait 2. → As the present limits; the client then gets its answer.
- **The address header is only as good as the origin's firewall** (`packages/lib/src/client-ip.ts`). → As every present limit.
- **Someone adds a third way to serve the router and forgets `surface`.** Its reads would have no limit. → A line in `packages/api/AGENTS.md`.

## Migration Plan

1. Deploy the web. Nothing else: no worker, no migration, no variable.
2. Tabs opened before the deploy keep working. A refusal shows them the old "Error loading data" with Retry.

**Rollback:** put the old web image back. The counters expire by themselves within a minute.

## After the deploy

Each read of production needs the owner's go-ahead, asked for at that moment. Save the figures the same day, since the server keeps no old proxy logs, and read the web's log before the next deploy, which loses it.

1. **Right after:** one signed-out and one signed-in Holders tab load, and the activity page loads. `/api/v1/spec.json` documents the 429 on `/activity` and on holders.
2. **The next burst, about :13 of an hour, from the proxy's log:** activity calls a minute by network, split into 200 and 429. Expected: at most 60 answered for that client, or up to 120 in a clock minute that spans two windows, and at most 300 for the network, or 600 on the same grounds. Does the client wait, or go on calling?
3. **During the same burst:** the server's load, the indexer Postgres' CPU and the alert job's time, next to 18 to 23, 34 to 42% and 174 s.
4. **Over 2 hours, holders calls at both addresses from the proxy's log:** answered and refused calls by network, next to 44,437 and 12,385 on `/rpc` and up to 706 a minute under `/api/v1`.
5. **Real visitors, from the web's log:** refused holders calls with a user agent and network that also load the site's pages. Expected: none. This log also shows refusals inside a batch.
6. **A move to another door:** calls to `/rpc/activity/feed`.
7. **The size of the web's log** after a day.

## Open Questions

None blocks the work. Each number is one constant, which the public document reads too, so an answer after the build changes one line and its test.

1. **Are a /48 and a /24 the right networks?** They fit what was measured: both busy networks are one /48. A /24 can cover several small customers of one host, who then share only if their user agents match too. Recommended: keep.
2. **Is 300 the right total?** It follows from 5 tools counted on one network. If check 2 or 4 shows honest tools refused by the total, raise it.
3. **Should the activity feed on `/rpc` get the same limit** if a client moves there? Recommended: only if check 6 shows it, as its own change, since the site's visitors use that read and were not counted.
