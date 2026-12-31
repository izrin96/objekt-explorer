# Tasks

## 1. Count the calls

- [x] 1.1 Count metadata calls and "not found" answers made by `findBoundaryTokenId` and the verifier's `probe`, and add them to the online, offline and verifier heartbeats. Verify: a unit test of the counter, including the hourly line; the old and new discovery give the same ranges and calls on random layouts with a stubbed API; lint, typecheck and build for `worker`.
- [ ] 1.2 After the owner deploys 1.1, read at least 3 days of heartbeat lines on the VPS and record calls per day, the busiest hour and the "not found" share in this file. Retries inside `ofetch` and scripts run by hand are not in the counts, and the weekly pass's calls appear in the next recent-pass line. Verify: the numbers sit beside the replay's; if "not found" is over 10% of calls, raise it with the owner before 2.1. Lint, typecheck and build for `worker` still pass.

## 2. Ask less

- [ ] 2.1 Add `lib/token-answers.ts`: own, other or unknown from minted tokens and remembered answers; the unknown tokens a scan must ask, nearest first; merging new answers into intervals; dropping the stretch a mint contradicts. Tests with fake answers: random layouts give the same ranges as asking about every token; a minted neighbour ends the scan; "not found" passes and is not kept; an objekt with no collection is unknown; a contradicted stretch alone is asked again. Verify: `bun test src/lib/token-answers.test.ts`; lint, typecheck and build for `worker`.
- [ ] 2.2 Add the `serial_token_answers` table to `packages/db` and generate its migration, without running it on production. Verify: it applies to the local database from `.env.local`; lint and typecheck for `@repo/db` (it has no build), and lint, typecheck and build for `worker`.
- [ ] 2.3 Rework `serial-discovery.ts` to use 2.1, reading minted tokens by span and the memory once per discovery, and to save answers when it completes, fails or pauses. Use the indexer-first check in `processCollection` for online collections. Verify: against the local database with a stubbed metadata call, a second discovery of the same collection makes 0 calls and returns the same ranges; an online collection with a minted token before it makes 0; lint, typecheck and build for `worker`.

## 3. Limit

- [x] 3.1 Add the limiter of 20 to `lib/` and route every metadata call of `serial-discovery.ts` and `verify-batch-boundaries.ts` through it. Verify: a test starts 100 calls from two callers and never sees more than 20 in flight, and a failed call frees its slot; lint, typecheck and build for `worker`.
- [ ] 3.2 Add the 3,000-call budget per collection for scheduled runs, the paused outcome in populate and in both verifier passes, and its heartbeat count. Verify: tests for pausing, resuming from kept answers, and another collection finishing in the same run; a script run by hand has no budget; lint, typecheck and build for `worker`.
- [ ] 3.3 Update `apps/worker/docs/offline-serials.md`: what discovery asks and in what order, why it remembers raw answers and not the stored ranges, the limits, and how to make a collection ask again. Verify: the note on why rediscovery keeps Cosmo still holds; lint, typecheck and build for `worker`.

## 4. Production (the migration and each write need the owner's approval)

- [ ] 4.1 With the owner's approval, run the migration, then the owner deploys the worker. Verify: read-only, the table exists, and it gains rows as collections are discovered. Lint, typecheck and build for `worker` pass on the deployed commit.
- [ ] 4.2 Over the next week, compare. Verify: heartbeat calls per day against 1.2; no paused discovery waits longer than its calls explain; and for 5 collections discovered since the deploy, a dry run that ignores the memory gives the same ranges. That check asks Cosmo, so pick small collections, at most 2,000 calls in total.

## 5. Documentation

- [ ] 5.1 Add `lib/token-answers.ts` to the `docs/offline-serials.md` row in `apps/worker/AGENTS.md`, and state whether the root `AGENTS.md` changed (`packages/db` has none). Verify: `bun run check` passes.

## Workflow follow-up

- `/openspec-archive-change fewer-cosmo-lookups` once 4.2 is done.
