# Tasks

Every task ends with `bun run check` passing at the root, and the worker's build passing once worker code changes. The root `.env` is production: every read of it is read-only, sets `statement_timeout` with `SET LOCAL` inside a read-only transaction (a connection string with its own `options` ignores `PGOPTIONS`), and starts only while the server's load is under 8. Read `apps/worker/AGENTS.md`, `packages/api/AGENTS.md`, `packages/api/docs/trade.md` (Trade matching) and `packages/api/docs/notifications.md` (List alerts) first. No `git stash`.

## 1. Proof before building

- [ ] 1.1 With the owner's go-ahead, prove the arrival signal on the production indexer (design Decision 2). Read `transfer` by a primary-key range from 20 minutes ago to one minute ahead, with a 4-second limit, after a plain `EXPLAIN` shows an index scan bounded on both sides. Never sort by an alias of `id`. Verify: every id decodes to a time within the range, the rows match a count by `"timestamp"` over the same window apart from the edges, the read takes under 500 ms, and the delay between block time and id time is recorded here (median, 95th percentile, maximum). If any of these fails, change Decision 2 to its fallback before task 4.1.
- [ ] 1.2 Save today's results for the comparison in 6.1. From a worktree at this change's base commit, on the local copy, run the current reads and `selectAlerts` in memory over the newest 5,000 entry ids, one list newly on Trade and the stored waiting ids. Verify: the saved file holds the alerts, the unowned and the not-mutual matches as `(entry, list, reason)`, and a second run gives the same file.

## 2. The table

- [ ] 2.1 Add `wantAlertWaiting` to `packages/db/src/schema.ts` beside `wantAlertSent` (design Decision 1), then run `bun run db:generate --name=want_alert_waiting` in `packages/db`, which only writes files. Verify: `migration.sql` holds one `CREATE TABLE` and its three indexes and nothing else, and a second `db:generate` reports no change.
- [ ] 2.2 With the owner's go-ahead, make a throwaway clone of the local copy and apply the migration to it. Verify: the table and indexes exist there, `prodcopy` is unchanged, and the clone's name is recorded here for tasks 4 to 6.

## 3. The rules, as pure functions

- [ ] 3.1 Add `apps/worker/src/lib/want-alert-changes.ts` with: who changed (versions kept against versions read, where missing or lower counts as changed; alerts turned on; arrivals not handled yet), which six-hour steps are due, and which tests fit the limit with the rest carried over. Verify with `want-alert-changes.test.ts`: a first-seen person is not a change, a Redis read that failed keeps the old versions, 1,400 tests give 1,000 now and 400 first next time, failed tests are carried over, a run after a 40-minute gap does every step it missed, and 60 steps reach every recipient once.
- [ ] 3.2 Change `State` and `parseState` in `lib/want-alert-state.ts` to the new progress state and remove `nextRecheck` with its limits and tests. Verify with tests: a state from before this change parses and asks for a seed, a new state parses, and each malformed new key is unreadable.
- [ ] 3.3 In `lib/want-alert-match.ts`, make `selectAlerts` and `selectUnhides` return what to write as waiting, with `for_alert`, and leave a match that was not tested as waiting. Verify with tests: a match left out because the alert is off is not written, a hidden post's match waiting on ownership with the alert off is written with `for_alert` false and never alerts, and a match waiting on ownership that then needs the Can swap test keeps one row.

## 4. The reads

- [ ] 4.1 In `job/want-alerts/pairs.ts`, read new entries in a materialized step before joining `on_trade` (design Decision 7). Verify on the local copy: the same rows as before for every call shape in 1.2 plus a 50,000-id range, and an `EXPLAIN (ANALYZE, BUFFERS)` with one pass over the new ids, recorded here with old and new times.
- [ ] 4.2 Add the own-entry rule for new entries and the overlap, and skip it for lists newly on Trade (design Decision 6). Verify on the local copy: over its last 24 hours the pairs that go are exactly those whose own entry has the higher id (8,103 of 384,955 measured on 2026-12-22), and the new-list shape loses none.
- [ ] 4.3 Add the read of due rows by `(entry_id, list_id)`, with the due rows materialized first (design Decision 3). Verify on the clone, with the table filled from its last 24 hours: the rows equal today's query limited to the same matches, for one person, for the busiest partner and for 1,000 tests' worth of rows, and each takes under 1 second, recorded here.
- [ ] 4.4 Add `job/want-alerts/changes.ts`, which reads the signals of design Decision 2 and hands them to 3.1's functions, versions first. Verify on the clone, one change at a time: a list edit, a post edit, a hide, a block and an unblock, a trade block set, revoked and past its end date, a Cosmo link and an alert turned on each name exactly the people they should. For arrivals and transferability, verify read-only against the last hour of the indexer that only collections on the receiver's own have or sale lists count.

## 5. The run

- [ ] 5.1 Put it together in `index.ts` and `record.ts`: order of tests, the limit, writing and deleting waiting rows in `recordRun`'s transaction, expiry at 24 hours, and progress. Verify on the clone with the clock passed in: a simulated 30 hours in which a match waits on ownership and then on Can swap leaves at 24.0 hours and never returns, a match blocked and unblocked meanwhile keeps its `since`, a list put on Trade again sets it anew, and a run that fails before its commit changes nothing.
- [ ] 5.2 Add the first run (design Decision 8). Verify on the clone: 47,409 ids are taken in 10 runs, oldest first, `since` equals the entry's `created_at`, no alert comes from seeding, and starting it twice changes no `since`.
- [ ] 5.3 Replace the heartbeat's recheck counts with: tests by cause (new, changed, carried over, six-hour), tests carried over, rows waiting, the oldest wait in hours, people changed by signal, and the slowest run. Verify: one run on the clone prints each, and the numbers add up to the tests made.
- [ ] 5.4 Update Want alerts in `apps/worker/AGENTS.md`: where matches wait and why `since` never moves, the five signals and that the version is read before the data, what only the six-hour pass finds, and the planner trap of Decision 3. Update List alerts in `packages/api/docs/notifications.md` if it no longer matches. Verify: each statement points at code that exists.
- [ ] 5.5 Add one English line to the newest entry of `apps/web/src/components/layout/changelog-entries.ts`, saying alerts now wait the full 24 hours for a match to become possible. Verify: it shows in the changelog dialog on a local dev server.

## 6. Before the deploy

- [ ] 6.1 Compare old and new on the same data, using 1.2's file (design, Migration Plan). Verify: every difference in alerts is listed here under one of the agreed rules (own entry newer, waits past the old limits, past 24 hours, older setting), with a count for each and none left unexplained.
- [ ] 6.2 With the owner's go-ahead and load under 8, time the new-entries read on production read-only, old and new alternating, one statement at a time, each with a 30-second limit. The due read needs the new table, so check its plan there with the due rows given as values. Verify: the new shape is faster and returns the same rows, no step is estimated at one row where thousands come, and the numbers are recorded here. Stop and report if either is slower.

## 7. Production

- [ ] 7.1 The owner runs the migrate app, then deploys the worker. Verify read-only: the table exists, the worker runs this commit, the first run logs the seed range, and no run logs an error in the first hour.
- [ ] 7.2 After one full day and with a new go-ahead, check the targets in design's Migration Plan read-only: the oldest row, average tests per run, a normal run's length, and tests carried over. Verify: each number is recorded here beside its target, and a missed one is reported to the owner.
- [ ] 7.3 Correct `apps/worker/AGENTS.md` where the day on production showed something else, or state here that nothing changed.

## Workflow follow-up

- The owner deploys the web for the changelog line, at any time after the worker.
- Drop the throwaway clone from 2.2 once 6.1 is done.
- Archive the change after 7.3.
