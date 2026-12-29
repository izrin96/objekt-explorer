# Tasks

Every check by hand runs against a local Valkey, a local main database and a local indexer database. Before the first one, confirm that `REDIS_URL`, `DATABASE_URL` and `INDEXER_DATABASE_URL` in use name a local host, without printing them: `.env.local` normally points the indexer at production.

## 1. Budgets

- [ ] 1.1 Add `packages/api/src/lib/read-budget.ts` with `networkOf`, `readBudgets` and `firstOver` (design Decisions 2 to 4) and the two limits, 60 and 300, as named constants. Verify: `read-budget.test.ts` covers every case listed in Decision 7 and passes. Lint, typecheck and build pass for `packages/api`.
- [ ] 1.2 In `packages/api/src/services/redis.ts`, add the function that checks a list of budgets with `firstOver` and `rateLimitedFailOpen`. Leave the existing limits, their keys and the counter script unchanged. Verify: the diff of `redis.ts` only adds lines, apart from imports. Lint, typecheck and build pass for `packages/api`.

## 2. The two reads

- [ ] 2.1 Add the optional `surface` and `resHeaders` to the base context in `packages/api/src/orpc.ts`. Pass `surface: "rpc"` in `apps/web/src/routes/rpc.$.ts` and `surface: "v1"` in `apps/web/src/lib/server/open-api.ts`, and add `ResponseHeadersPlugin` to both handlers. Verify: on the dev server a page that sends a batch still loads, and `/api/v1/spec.json` is identical to the one before. Lint, typecheck and build pass for `packages/api` and `apps/web`.
- [ ] 2.2 Limit `activity.feed` and `collections.holders` through one shared helper that takes the read, the context and the message, and refuses with `user_rate_limit`, the English message, `data.retryAt` and `Retry-After: 60` (Decision 5). Document 429 and the limit on `/activity`; leave the holders operation as it is. Verify: in `/api/v1/spec.json` only the `/activity` operation changed. It has 400 and 429, and its description names 60 calls a minute, the network total and `Retry-After`. Lint, typecheck and build pass for `packages/api` and `apps/web`.
- [ ] 2.3 Check the limits with `curl` on the built server, with local data. Set `cf-connecting-ip` by hand to documentation addresses (`203.0.113.0/24`, `2001:db8::/32`). Verify each and record the counts here:
  - activity: 61 calls from 16 addresses of one /48 with one user agent give 60 answers and one 429 with `Retry-After: 60`, `data.retryAt` and the message; a second user agent on that network gets 200; the site's own referer does not help;
  - activity: 400 calls with 400 user agents from one network give 300 answers;
  - holders on `/rpc`: the 61st signed-out call gets 429 and names the public path; 7 batches of 10 give 60 answers and 10 refusals, each refused item with its own `Retry-After`; user agents and addresses set on the items change nothing;
  - holders under `/api/v1`: 200 different pages from the same refused client all get 200, with the same `Cache-Control` as before;
  - activity on `/rpc`: 100 calls all get 200;
  - with the local Valkey stopped, 100 activity calls get no 429;
  - after the seconds in `Retry-After`, a refused client gets 200.

  Lint, typecheck and build pass for `packages/api` and `apps/web`.

## 3. The Holders tab

- [ ] 3.1 In `apps/web/src/features/objekt/drawer/holders.tsx`, replace the panel's own error state with `LoadError`, passing the query's error and `bordered={false}` (Decision 6). Remove the imports this leaves unused. Verify: lint, typecheck and build pass for `apps/web`.
- [ ] 3.2 Look at the tab in the browser on the built server, with local data. Use up the budget from the same address and user agent with a script. Verify:
  - signed out, a refused first page shows the text for too many requests in `en`, `ko` and `ja` with Retry; the network panel shows one call, and none more until Retry is pressed;
  - after the wait, Retry loads the tab;
  - a refused later page keeps the rows, the summary and the chart, with Retry under them;
  - signed in with a local test account, the tab loads while the signed-out budget of that network is used up.

  Lint, typecheck and build pass for `apps/web`.

## 4. Wrap-up

- [ ] 4.1 Add one line to `packages/api/AGENTS.md`: the context's `surface` decides which reads are limited, a handler that does not set it has no limits, and a budget reads `context.headers` only, never a batch item's own headers. State here that no other `AGENTS.md` changes. Verify: `bun run check`, `bun run build` and `openspec validate limit-scraper-reads --strict` pass.

## Workflow follow-up

- The checks on production are in `design.md`, "After the deploy". Each needs the owner's go-ahead.
- At the finish, update the owner's notes: the backlog item "Rate limit the public API" and the open item on load from scrapers.
