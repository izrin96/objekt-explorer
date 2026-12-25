# Tasks

Every task ends with `bun run check` passing at the root, and the worker's build passing once worker code changes. The root `.env` is production: every read of it is read-only, sets `statement_timeout` with `SET LOCAL` inside a read-only transaction (a connection string with its own `options` ignores `PGOPTIONS`), and starts only while the server's load is under 8. Read `apps/worker/AGENTS.md`, `packages/api/AGENTS.md`, `packages/api/docs/trade.md` (Trade matching) and `packages/api/docs/notifications.md` (List alerts) first. No `git stash`.

## 1. Proof before building

- [x] 1.1 With the owner's go-ahead, prove the arrival signal on the production indexer (design Decision 2). Read `transfer` by a primary-key range from 20 minutes ago to one minute ahead, with a 4-second limit, after a plain `EXPLAIN` shows an index scan bounded on both sides. Never sort by an alias of `id`. Verify: every id decodes to a time within the range, the rows match a count by `"timestamp"` over the same window apart from the edges, the read takes under 500 ms, and the delay between block time and id time is recorded here (median, 95th percentile, maximum). If any of these fails, change Decision 2 to its fallback before task 4.1.
  - Done 2026-12-22, read-only at load 5.4: `Index Scan` on the primary key with both bounds in its condition; 1,932 rows, all with an id time inside the range, and exactly the 1,924 that a count by `"timestamp"` gives plus 8 whose block is older than the range. From block time to id time: median 8.5 s, 95th percentile 10.2 s, maximum 12.1 s. The first read took 579 ms and the one the job makes 643 ms on the server, 576 ms of it compiling the query, since the planner expects 235,000 ids. With JIT off in its transaction it takes 175 ms, so the job turns it off there. The main database had compiled nothing in 9,187 minutes, since no query's cost had passed its limit, but the due read's does (6.2), so the pairs reads turn it off too.
- [x] 1.2 Save today's results for the comparison in 6.1. From a worktree at this change's base commit, on the local copy, run the current reads and `selectAlerts` in memory over the newest 5,000 entry ids, one list newly on Trade and the stored waiting ids. Verify: the saved file holds the alerts, the unowned and the not-mutual matches as `(entry, list, reason)`, and a second run gives the same file.
  - Done 2026-12-22 on the main checkout at `f9bfbdd2`: 1,260 Can swap tests, 4,846 alerts, 19,904 unowned and 98,093 not mutual; two runs gave the same file.

## 2. The table

- [x] 2.1 Add `wantAlertWaiting` to `packages/db/src/schema.ts` beside `wantAlertSent` (design Decision 1), then run `bun run db:generate --name=want_alert_waiting` in `packages/db`, which only writes files. Verify: `migration.sql` holds one `CREATE TABLE` and its three indexes and nothing else, and a second `db:generate` reports no change.
  - Done 2026-12-22: `20261222113532_want_alert_waiting`, one `CREATE TABLE` and three indexes; a second `db:generate` reports no change.
- [x] 2.2 With the owner's go-ahead, make a throwaway clone of the local copy and apply the migration to it. Verify: the table and indexes exist there, `prodcopy` is unchanged, and the clone's name is recorded here for tasks 4 to 6.
  - Done 2026-12-22: `war_check`, cloned from `prodcopy` with the migration applied; `prodcopy` still has its 42 tables and no `want_alert_waiting`. `war_check_indexer` stands in for the indexer, with today's owner and transferable flag of all 247,425 listed objekts. Both are local.

## 3. The rules, as pure functions

- [x] 3.1 Add `apps/worker/src/lib/want-alert-changes.ts` with: who changed (versions kept against versions read, where missing or lower counts as changed; alerts turned on; arrivals not handled yet), which six-hour steps are due, and which tests fit the limit with the rest carried over. Verify with `want-alert-changes.test.ts`: a first-seen person is not a change, a Redis read that failed keeps the old versions, 1,400 tests give 1,000 now and 400 first next time, failed tests are carried over, a run after a 40-minute gap does every step it missed, and 60 steps reach every recipient once.
  - Done 2026-12-22, with the indexer time window and its id bounds as well.
- [x] 3.2 Change `State` and `parseState` in `lib/want-alert-state.ts` to the new progress state and remove `nextRecheck` with its limits and tests. Verify with tests: a state from before this change parses and asks for a seed, a new state parses, and each malformed new key is unreadable.
  - Done 2026-12-22.
- [x] 3.3 In `lib/want-alert-match.ts`, make `selectAlerts` and `selectUnhides` return what to write as waiting, with `for_alert`, and leave a match that was not tested as waiting. Verify with tests: a match left out because the alert is off is not written, a hidden post's match waiting on ownership with the alert off is written with `for_alert` false and never alerts, and a match waiting on ownership that then needs the Can swap test keeps one row.
  - Done 2026-12-22.

## 4. The reads

- [x] 4.1 In `job/want-alerts/pairs.ts`, read new entries in a materialized step before joining `on_trade` (design Decision 7). Verify on the local copy: the same rows as before for every call shape in 1.2 plus a 50,000-id range, and an `EXPLAIN (ANALYZE, BUFFERS)` with one pass over the new ids, recorded here with old and new times.
  - Done 2026-12-22 on the local copy, same rows in every shape, old and new time: newest 5,000 ids 57,830 rows (1,312 and 1,089 ms), the same cut at 10,001 (879 and 788), one list 45,507 rows (1,177 and 1,210), the stored waiting ids 118,293 rows (1,696 and 1,475), 50,000 ids 306,706 rows (5,389 and 3,764). The plan passes over the new ids once. The copy's statistics are fresh, so production's bad plan does not show there; 6.2 checks it.
- [x] 4.2 Add the own-entry rule for new entries and the overlap, and skip it for lists newly on Trade (design Decision 6). Verify on the local copy: over its last 24 hours the pairs that go are exactly those whose own entry has the higher id (8,501 of 384,955 measured on 2026-12-22), and the new-list shape loses none.
  - Done 2026-12-22: 8,501 of 384,955 pairs go, exactly those whose own entry has the higher id; ordering by creation time gives the same 8,501. The 8,103 measured while planning was low. The new-list shape is unchanged.
- [x] 4.3 Add the read of due rows by `(entry_id, list_id)`, with the due rows materialized first (design Decision 3). Verify on the clone, with the table filled from its last 24 hours: the rows equal today's query limited to the same matches, for one person, for the busiest partner and for 1,000 tests' worth of rows, and each takes under 1 second, recorded here.
  - 2026-12-22, on the clone with 234,635 rows and JIT off, as the job sets it; the rows equal today's in every case. Time to pick the due rows and to read their pairs: one person 22 + 20 ms, the busiest recipient (10,791 due) 24 + 140 ms, the busiest partner (52,309 due) 30 + 785 ms, one group of the six-hour pass (2,666 due) 34 + 46 ms. **1,000 tests at once misses the second:** 1.9 s for 123,766 rows of any 1,000 lists, 3.4 s for the 1,000 largest. The time follows the rows, about 12 µs a pair, and no step dominates. It happens only when everyone looks changed, as after a Redis flush. The owner accepted this on 2026-12-22. These are times on the copy: production is slower, and its busiest partner misses the second by far (6.2).
- [x] 4.4 Add `job/want-alerts/changes.ts`, which reads the signals of design Decision 2 and hands them to 3.1's functions, versions first. Verify on the clone, one change at a time: a list edit, a post edit, a hide, a block and an unblock, a trade block set, revoked and past its end date, a Cosmo link and an alert turned on each name exactly the people they should. For arrivals and transferability, verify read-only against the last hour of the indexer that only collections on the receiver's own have or sale lists count.
  - Done 2026-12-22 on the clone, through the app's own services: 30 changes, each naming exactly the people it should, among them a block indexed an hour late, a commit six minutes late, the same arrival read twice, and an edit by someone who waits on nothing. Production's last hour, read-only: 5,109 transfers, 261 to people waiting on the clone, 14 of them on their have or sale lists, and the 5 people an independent count gives.

## 5. The run

- [x] 5.1 Put it together in `index.ts` and `record.ts`: order of tests, the limit, writing and deleting waiting rows in `recordRun`'s transaction, expiry at 24 hours, and progress. Verify on the clone with the clock passed in: a simulated 30 hours in which a match waits on ownership and then on Can swap leaves at 24.0 hours and never returns, a match blocked and unblocked meanwhile keeps its `since`, a list put on Trade again sets it anew, and a run that fails before its commit changes nothing.
  - Done 2026-12-22 on the clone: 361 runs over 30 simulated hours with 14 made-up pairs, all as specified. The match that waited on both left at 24.0 hours and never returned, the blocked one kept its `since`, the list put on Trade again set it anew, a change without a bump was found by the six-hour pass after 3 hours, and a want added later alerted only the other side. A run stopped before its commit changed nothing, and the next one alerted.
- [x] 5.2 Add the first run (design Decision 8). Verify on the clone: 47,409 ids are taken in 10 runs, oldest first, `since` equals the entry's `created_at`, no alert comes from seeding, and starting it twice changes no `since`.
  - Done 2026-12-22 on the clone: 47,408 ids (the clock was two minutes later than in planning) in 10 runs, oldest first, 234,635 rows, every `since` equal to the entry's `created_at`, no alerts, and a second start changed no row. Each run took 0.8 to 1.6 s.
- [x] 5.3 Replace the heartbeat's recheck counts with: tests by cause (new, changed, carried over, six-hour), tests carried over, rows waiting, the oldest wait in hours, people changed by signal, and the slowest run. Verify: one run on the clone prints each, and the numbers add up to the tests made.
  - Done 2026-12-22: the counters are printed and the tests by cause add up to the tests made in every run. With every version lost at once: 1,000 tests and 884 carried over, then 804 carried and 5 from the pass (the other 80 had passed 24 hours), in 13.8 and 5.3 s. The runs after that took 0.4 to 0.6 s with 26 to 45 tests.
- [x] 5.4 Update Want alerts in `apps/worker/AGENTS.md`: where matches wait and why `since` never moves, the five signals and that the version is read before the data, what only the six-hour pass finds, and the planner trap of Decision 3. Update List alerts in `packages/api/docs/notifications.md` if it no longer matches. Verify: each statement points at code that exists.
  - Done 2026-12-22. List alerts in `notifications.md` still matches, so it is unchanged.

## 6. Before the deploy

- [x] 6.1 Compare old and new on the same data, using 1.2's file (design, Migration Plan). Verify: every difference in alerts is listed here under one of the agreed rules (own entry newer, waits past the old limits, past 24 hours, older setting), with a count for each and none left unexplained.
  - Done 2026-12-22 on the copy with 731 objekts made to arrive after it. Old 6,733 alerts, new 5,969, the same label on all 5,829 they share. Only old: 900 for entries older than 24 hours, 4 where the user's own entry is newer. Only new: 140 waits the old limits had dropped. None left unexplained. Without those arrivals the new result holds every old alert and 104 more, all from dropped waits.
- [x] 6.2 With the owner's go-ahead and load under 8, time the new-entries read on production read-only, old and new alternating, one statement at a time, each with a 30-second limit. The due read needs the new table, so check its plan there with the due rows given as values. Verify: the new shape is faster and returns the same rows, no step is estimated at one row where thousands come, and the numbers are recorded here. Stop and report if either is slower.
  - 2026-12-22. New entries, old and new with the same rows: 500 ids 562 and 329 ms against 361 and 260; 5,000 ids (11,741 rows) 1,180 and 980 ms against 839 and 630. The old plan of 25 s was not showing at that time. No step looped, but the joins after the first are still estimated at 24 rows where about 11,700 come.
  - Due read, on the server: the busiest recipient (5,709 due) 213 to 248 ms, twelve people (20,188 due) 832 ms with JIT off and 1,678 ms with it on. **The busiest partner (109,638 due, 111,393 pairs) took 23.4 s**, and 7.8 s once slugs were compared in byte order. With trade blocks checked once per list instead of twice per pair (about 745 to 610 ms on the copy, same rows) it takes 3.6 s, though part of that is a calmer server (load 3.2 against 4.5): steps that did not change ran up to twice as fast. In the same minutes twelve people took 744 ms and the busiest recipient 242 ms. Sorting and merging that partner's 592,000 own entries is half of what is left. The last steps are still estimated at one row where 111,000 come; they are key lookups of 2 to 4 µs each, so none of them loops over a list. The owner accepted both, the 3.6 s and that estimate, on 2026-12-22: the full case comes only in a run after that partner changes something.

- [x] 6.3 Fix what the code review of 2026-12-23 found. Verify: `bun run check` passes, and the changed reads return the right rows on the local copy, read-only.
  - The scheduler's lock passed its own function to `sendWantAlerts`, whose optional clock took it, so every run would have failed. `safeRun` now calls a job with no argument, and the clock parameter is gone. Run through the real `safeRun` and `withRedisLock` with a stand-in Redis: the job gets no argument.
  - A bump on Trade counts as a change. An entry on a list newly on Trade counts as new in the overlap and the new-entries read too. An alert turned on while the entry is still in the overlap makes a match that waited only for a hidden post wait to alert.
  - On the copy, with no list newly on Trade: the same rows over 500, 5,000 and 20,000 ids, in the same time (5,000 ids 707 and 710 ms, 20,000 ids 1,037 and 1,078 ms). With three of the lists newly on Trade, exactly their pairs come back: 115,439 kinds of pair, none with a wrong count.
- [x] 6.4 With the owner's go-ahead for a throwaway copy, run the worker's own schedule on it, not the job by itself. Verify: the runs log no error, a want added between an entry and its list going on Trade alerts, and a match that waited only for a hidden post turns to `for_alert` true with the same `since` once the alert is on.
  - Done 2026-12-23 on `war_sched`, a throwaway copy of `prodcopy` with the migration applied and stand-ins for the four indexer tables, dropped since. The real `src/index.ts` ran with every other job replaced by an empty one: four startup runs and one 5-minute tick, no error in the log, and a clean stop on SIGTERM each time.
  - The want added between an entry and its list going on Trade alerted, labelled For sale; the same on a list already on Trade stayed silent. A match that waited only for a hidden post turned to `for_alert` true with the same `since`, then alerted and brought the post back when the objekt arrived. After a bump by the real `bumpPerson`, a match held back by an idle post alerted on the next run, labelled Can swap.
  - The first run started the 24-hour seeding (5 slices done in the 5 runs, 116,009 rows waiting), with no row past 24 hours.
- [x] 6.5 With the owner's go-ahead and load under 8, time the read changed in 6.3 on production read-only, against the version timed in 6.2, alternating, one statement at a time with a 30-second limit. Verify: the same rows and no more pages read.
  - Done 2026-12-23 at load 1.3 to 6.5. Time on the server, 6.2's version and now, two runs each; the rows and the pages read are the same in every pair, so the differences in time are the server's:
    - 500 ids (1,553 rows, 51,902 pages): 403 and 122 ms against 103 and 107.
    - 5,000 ids (24,433 rows, 477,879 pages): 3,692 and 2,425 ms against 3,087 and 2,303.
    - One whole list newly on Trade (3,268 rows, 145,356 pages): 529 and 850 ms against 1,156 and 478.
  - With three of the 5,000 ids' lists newly on Trade, 2 more pairs come back for 14 more pages: 1,739 and 1,704 ms, against 1,591 and 1,734.
  - The filter on `want_alert_waiting` could not be timed, since production has no such table yet; 7.1 and 7.2 see it.

## 7. Production

- [x] 7.1 The owner runs the migrate app, then deploys the worker and the web. Verify read-only: the table exists, the worker runs this commit, the first run logs the seed range, and no run logs an error in the first hour.
  - Done 2026-12-22, `0a7d0aa3`. The first run finished at 23:41 UTC and logged "waiting matches start from entries 6580984 to 6668967". `want_alert_waiting` was there with its key and three indexes, and the first hour had no error.
- [x] 7.2 After one full day, counted from the deploy in 9.6, and with a new go-ahead, check the targets in design's Migration Plan read-only: the oldest row, average tests per run, a normal run's length, and tests carried over. Verify: each number is recorded here beside its target, and a missed one is reported to the owner.
  - First look, 2026-12-23, from the log. The first hour, 62 minutes to 00:41 UTC: 281 Can swap tests a run on average, none failed or carried over, slowest run 90 s. The next 69 minutes, with new collections coming out and the server overloaded: 455 a run, 527 carried over at most, slowest run 550 s. The one-minute target is missed, which led to section 8.
  - Done 2026-12-25 at 12:40 UTC, read-only. Other worker deploys fell inside the day, so it is put together from saved logs: 246 logged runs between 2026-12-23 11:51 and 2026-12-24 10:26 UTC (05:26 to 07:06 is missing), and 156 runs of the worker started on 2026-12-24 at 23:04 UTC, up to 12:36 UTC. The alert job's own code is the same in all of them.

    | | Target | 23 to 24 Dec | 24 to 25 Dec |
    | --- | --- | --- | --- |
    | Oldest waiting row | 24 hours plus one run | 24 hours in the log | 23:59:40 in the table, 322,925 rows, none past 24:10 |
    | Can swap tests a run, average | under 400 | 351 | 388 |
    | Length of a normal run | under 60 s | median 19 s, 90% within 43 s | median 18 s, 90% within 42 s |
    | Runs over 60 s | none set | 17, slowest 190 s | 8, slowest 138 s |
    | Most tests carried over | none set | 73 | 255 |

  - Every target is met. No run logged an error or a failed test. 17 of the 25 runs over 60 s finished at minutes 17 to 19 of the hour.
  - 13 of the 402 runs left entries unread, 10,936 at most (2026-12-25 11:46 UTC); that queue was empty again 15 minutes later.
- [x] 7.3 Correct `apps/worker/AGENTS.md` where the day on production showed something else, or state here that nothing changed.
  - 2026-12-25: nothing changed. The section names no run times, and the 24 hours and the test limit held.

## 8. A rule update tests only what it touches (before 7.2)

Design Decision 9. Worker only, no migration.

- [x] 8.1 Find what makes runs of 75,000 to 88,000 pairs outside a release, read-only on production at load under 8. Verify: the signal behind them (a version, or an objekt arriving) and the person's share of the pairs are recorded here, without naming the person. If it is objekts arriving, 8.3 and 8.4 cover arrivals and transferability as well, and Decision 9's open point is closed in `design.md`. If it is edits by hand, tell the owner and leave them.
  - Done 2026-12-23. The signal is objekts arriving. One person, with about 76,000 waiting matches, received 50 listed objekts between 23:35 and 00:46 UTC, some in nearly every 5-minute step, and the times match the big runs. None of the 54 changes read was an objekt that became transferable. 8.3 and 8.4 cover both, and the open point in Decision 9 is closed.
- [x] 8.2 In `packages/lib/src/server/list-touch.ts`, add the rules counter and one function that bumps it together with `tradeVersionKey`, with the same seven days. In `apps/worker/src/job/refresh-list-rules.ts`, call it right after each changed rule commits instead of once at the end. Verify: nothing else bumps the rules counter (`grep`), and a run stopped halfway has bumped every owner whose rule it changed.
  - Done 2026-12-23. `grep`: only the rule job bumps the counter. It ran for real in 8.7: 103 rules on 101 lists, and the counters of their 66 owners moved. That a stopped run has bumped every owner so far follows from the bump standing right after each commit; no run was stopped halfway to see it.
- [x] 8.3 Add the rules to `lib/want-alert-changes.ts`, and `ruleVersions` and `ruleFloor` to `lib/want-alert-state.ts`. Verify with tests: a rule update alone is no full change; a rule update and an edit in the same run are one; an edit between the two bumps is found by the next run at the latest; both counters lost with Redis count as a change; a state without `ruleVersions` parses and names only those whose counter is above 0; a malformed new key is unreadable; a test for a touched couple ranks as "changed", not as "six-hour".
  - Done 2026-12-23, 11 new tests.
- [x] 8.4 In `job/want-alerts/changes.ts` and `waiting.ts`, read the touched couples and make their matches due, in both directions, for people who wait on something only. Materialize each step, since the planner misjudges these reads (Decision 3). Verify on the local copy: for its five largest rule updates the couples equal an independent count (0, 0, 0, 10 and 127 before people who wait on nothing are left out), each in under 1 second.
  - 2026-12-23, read-only on `prodcopy`: 0, 0, 0, 10 and 127, the same couples as the independent count, in 24 to 97 ms. With every rule entry added since each update as well, up to 75,061 entries and 11,390 couples: the same again, in 377 to 903 ms. Making their matches due is checked in 8.7.
  - 8.7 showed their matches made due, in both directions, for rules and for objekts.
- [x] 8.5 Log how long each part of a run takes (reads, context, Can swap tests, write), the slowest of each per hour, count the people changed by rules and the couples they touch, and give each run's length in its own line. Verify: one run prints each, and the parts add up to the run within a second.
  - Done 2026-12-23. In one run on the copy: reads 764 ms, context 178, tests 376 and write 60, together 1,378 of 1,379 ms.
- [x] 8.6 Update Want alerts and Want-list rules in `apps/worker/AGENTS.md`, and Caches and Redis in `packages/api/docs/trade.md`: what the second counter means, that only a write which adds wants and changes nothing else may bump it, and why an edit by hand may not. Verify: each statement points at code that exists.
  - Done 2026-12-23.
- [x] 8.7 With the owner's go-ahead for a throwaway copy, compare the narrow test with a full one through the worker's own `src/index.ts`, on the same data: a rule update for 40 owners or more, in which some of the collections are offered by people who wait on those owners. Verify: the same alerts and the same waiting rows in both, at least one alert that only the rule update made possible, in each direction, and the pairs read by each recorded here. Then, with a new go-ahead and load under 8, time 8.4's read on production read-only. Verify: under 1 second, and no step estimated at one row where thousands come.
  - Local half done 2026-12-23, on three throwaway copies with the same data: the version before Decision 9, this one, and this one with a Redis read that failed once. After each step all three held the same waiting rows and the same alerts (131,291 and 428 after the rule updates, 129,790 and 439 after the arrivals).

    | Step | Pairs before | Pairs now | Can swap tests before | Can swap tests now | Time before | Time now |
    | --- | --- | --- | --- | --- | --- | --- |
    | Rule update, 101 lists of 66 owners | 127,263 | 23,023 | 1,000, and 292 carried over | 128 | 10.5 s | 3.2 s |
    | Rule update, 56 lists | 114,361 | 18,901 | 1,000, and 191 carried over | 80 | 9.8 s | 2.6 s |
    | 66 objekts arrive for 23 people | 160,348 | 35,783 | 1,000, and 613 carried over | 424 | 12.4 s | 7.1 s |

  - Matches already waiting that only the change let pass were alerted in both directions, for a rule update and for an arrival, on made-up accounts.
  - A forced six-hour pass over all 151,893 waiting matches afterwards found no further alert. A plain bump of one person's trade version still read all 9,776 of their matches again.
  - The copies were dropped the same day.
  - The timing on production was not made. The server's load was 14 to 26 on 2026-12-23, and the owner chose to ship without it. 8.8 watches the new reads instead, through "slowest reads ms" in the heartbeat.
- [x] 8.8 Save the worker's log, then the owner deploys the worker, after 8.9 and while no rule job runs. Verify read-only: the worker runs this commit, no run logs an error in the first hour, and after the next rule update of 20 lists or more the run reads no more than 20,000 pairs because of it. Record the queue of unread entries two hours after that update; if it is above zero, ask the owner about the limit of new pairs a run.
  - Deployed 2026-12-23 at 04:09 UTC, `986a9498`. No run logged an error between then and 10:49 UTC. Still open: no rule update in that time changed more than 9 lists, so the 20,000 pairs have not been seen; 9.6 watches for it.
  - 56 logged runs to 09:36 UTC: median 102 s, 394 to 503 tests a run by hour, none failed. After a batch of entries at 08:13 UTC the queue reached 13,284 and was empty again at 09:36. The owner agreed to a higher limit the same day, which led to section 9.
  - From 09:36 to 10:46 UTC, with the holders cache live and the queue empty: 11 logged runs, median 30 s, slowest 76 s.
  - Done 2026-12-25, from the saved logs. The first such update, 62 lists on 2026-12-24 at 01:09 UTC, was followed by a run of 10,288 pairs in all, and the queue was empty two hours later.
  - 16 updates of 59 to 80 lists in the two days, all between 01:09 and 02:49 UTC. The log does not say which pairs came from the rules, so these are whole runs: median 20,297 pairs after such an update, 20,978 in the other runs of those hours. The largest, 74,110, has larger ones beside it with no update of that size (up to 164,690). Two hours later the queue was empty after 15 of the 16; after the other it held 259 entries from a later batch, gone in the next run.
- [x] 8.9 Before 8.8, fix what the code review of 2026-12-23 found: an edit made after a run that read between a rule update's two bumps showed as no change, and so did an edit followed by a loss of Redis for someone only rules had changed. Verify: a test for each fails on the code before the fix, and `bun run check` passes.
  - Done 2026-12-23, with 2 new tests and the one for an edit between the bumps rewritten. The two cases came out as no change in the code before. `changedPeople` replaces three helpers and keeps both counters as Redis has them; over 4,116 combinations of counters it decides the same as those helpers with the two fixes. On `prodcopy`, read-only, 56 rule updates and 66 made-up arrivals gave the same couples as before. The worker's own schedule was not run again on a copy.

## 9. A cheaper test and a higher limit (before 7.2)

Design Decision 10. A worker deploy and no migration. The query is shared, so the web gets it with its next deploy (9.7).

- [x] 9.1 In `fetchTradeCandidates`, limit `on_trade` to the people asked about and drop the filter on `posts` that follows. Verify on the local copy, read-only: the same answers as before for the alert job's questions, for one busy partner and for a page of 20 people, and For you unchanged.
  - Done 2026-12-23: 430 reads, the same answer in each. Alert tests 16.4 to 7.4 ms on average, one busy partner 17.8 to 8.9, a page of 20 people 19.2 to 10.4, For you without a change (207 and 206).
- [x] 9.2 With the owner's go-ahead and load under 8, time the old and new query on production, read-only, one statement at a time with a 20-second limit. Verify: the same answers, fewer pages, and no step expected at one row where thousands come.
  - Done 2026-12-23 at load 1.5 to 2.4, 18 lists that wait, alternating, two runs each: the same answers. With 1 to 4 people asked, 98 to 43 ms and 13,480 to 1,957 pages; with 90 to 103 asked, 715 to 533 ms and 30,207 to 20,510 pages.
- [x] 9.3 Raise `PAIR_LIMIT` to 40,000, and log one line for every run that finishes, with the number of Can swap tests and the time of each part. Verify: `bun run check` passes.
  - Done 2026-12-23. The line shows in 9.5.
- [x] 9.4 Update Want alerts in `apps/worker/AGENTS.md` (the line for every run that finishes) and the note on limiting `on_trade` in `packages/api/docs/trade.md`. Verify: each statement points at code that exists.
  - Done 2026-12-23.
- [x] 9.5 With the owner's go-ahead for a throwaway copy, run the old and new worker from the same start with several thousand entries unread. Verify: the same alerts and waiting rows once both queues are empty, fewer runs with the new one, and the parts in its line add up to the run within a second.
  - Done 2026-12-23 through the worker's own `src/index.ts`, every other job replaced by an empty one, on two copies of the same start: 198,979 matches waiting, nothing left to test, and 5,000 entries unread.

    | Until the queue was empty | Old | New |
    | --- | --- | --- |
    | Runs | 9 | 3 |
    | Can swap tests, in all and at most in one run | 2,754 and 539 | 1,832 and 731 |
    | Time of all runs, and of the longest | 36.7 s and 5.4 s | 16.3 s and 7.1 s |

  - The same 12,416 alerts and the same posts brought back. No test was carried over and no run logged an error. The parts add up to the run within 2 ms.
  - Of about 244,000 waiting rows, 35 were only on the old copy and 2 only on the new. None of the 37 can alert: 33 belong to a match already alerted through another entry of the same list, and 4 waited to bring back a post that is back. Both versions leave such rows until their 24 hours end; which ones depends on which entries share a run.
  - The three databases were dropped the same day.
- [x] 9.6 Save the worker's log, then the owner deploys the worker while no rule job runs. Verify read-only: the worker runs this commit, no run logs an error in the first hour, and the median run is recorded here beside the 102 s and 30 s in 8.8. After the next rule update of 20 lists or more, check 8.8's 20,000 pairs and the queue two hours later. 7.2's day starts here.
  - Deployed 2026-12-23 at 11:49 UTC, `5b78a5ab` confirmed on the server. No run logged an error or a failed test up to 12:56 UTC.
  - 15 logged runs: median 24 s, slowest 88 s, and the queue of unread entries empty after each. The slowest, at 12:17, tested only 305 lists; the server was at 18% idle in those ten minutes, against 41 to 49% in the rest of the hour. The next slowest took 39 s.
  - 444 tests a run on average, above the 400 that 7.2 aims for over a day.
  - Still open: no rule update reached 20 lists; the largest changed 9.
  - Done 2026-12-25: rule updates of 59 to 80 lists were seen, with the numbers under 8.8.
- [x] 9.7 Before the next web deploy, with a new go-ahead and load under 8, time the read behind a page of 20 people and one person page on production, old and new, read-only. 9.2 timed the alert job's questions only; on the copy these two went from 19.2 to 10.4 ms and from 17.8 to 8.9. Verify: the same answers, and no slower.
  - Done 2026-12-23 at load 3.8 to 5.3, one statement at a time with a 20-second limit: 3 people with the most waiting matches and 5 ordinary ones, each with two pages of 20 people, the page of a busy partner and that of an ordinary person. The same answers in all 32 reads.

    | Mean time on the server, and pages | Old | New |
    | --- | --- | --- |
    | Page of 20 people, 3 heavy viewers | 307 ms, 17,687 | 290 ms, 6,583 |
    | Page of 20 people, 5 ordinary viewers | 126 ms, 17,210 | 93 ms, 6,106 |
    | Person page of a busy partner, all viewers | 86 ms, 14,184 | 70 ms, 2,631 |
    | Person page of an ordinary person, all viewers | 98 ms, 13,600 | 41 ms, 2,030 |

  - Four reads, three of them one heavy viewer's, looked slower. Those four again, nine times each way at load 2.6 to 3.1: medians 224 to 137, 276 to 198, 182 to 189 and 121 to 53 ms, and a lower best time in each. So it was noise.
- [x] 9.8 Review the change against the standards and this spec, and fix what is accepted.
  - Done 2026-12-23: no bug found. Fixed: statements here and in `apps/worker/AGENTS.md` that said more than the code does, one name, and 9.7 added. A comment pass the same day took out two comments and cut two shorter.

## Workflow follow-up

- Both throwaway databases from 2.2 were dropped on 2026-12-22, after 6.1.
- No changelog line: the owner dropped it on 2026-12-22, as for `quieter-list-alerts`.
- Work order: sections 8 and 9, then 7.2 and 7.3. `want-count` deploys after 7.2, since it redeploys the worker.
- Archive the change after 7.3.
