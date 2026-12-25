# Design

## Context

See `proposal.md` for why. The job (`apps/worker/src/job/want-alerts/`, cron `1-59/5`) reads pairs for new entries, recent entries again (the overlap, for late saves), lists newly on Trade, and every waiting entry. It then tests Can swap once per recipient list with `mutualPartnerIds`, four at a time.

Waiting entries live in `worker_progress.state` as two arrays of `[entry id, first seen]`: `recheck` (ownership, at most 20,000) and `mutualRecheck` (Can swap, at most 5,000). Each keeps its own first-seen time. When the full Can swap array drops an entry that also waits on ownership, each array re-adds what the other made the job read, with a fresh 24 hours, so the entry never leaves.

Measured on 2026-12-22. "Copy" is the local copy of production from 2026-12-19, over its last 24 hours, in which 47,409 entries were added.

| What | Value | Where |
| --- | --- | --- |
| Can swap tests per run today | about 720 | production, one hour |
| Read of waiting pairs, mean | 25.2 s | production, one hour |
| Read of new entries, mean and max | 24.8 s, 65.6 s | production, one hour, while catching up |
| Matches waiting over a full 24 hours, at most | 240,324 | copy |
| Tests to ask all of them once | 2,415, for 683 recipients and 141 partners | copy |
| Tests a run caused by list and post edits | mean 117, max 641 | copy, 36 windows of 5 minutes |
| Tests a run caused by objekts arriving, any objekt | mean about 410 | copy, with arrivals from one production hour |
| The same, only collections on the receiver's own have or sale lists | mean 43 | same |
| Entries added in a day, median and max of 40 days | 19,536 and 73,714 | copy |
| Objekts that became transferable in 7 days | 100, for 46 owners | production indexer |

## Goals / Non-Goals

**Goals:**
- Work per run follows what changed, not how much waits.
- One place holds when a match started waiting, and nothing can restart it.
- A rollback to the previous worker needs no data change.

**Non-Goals:**
- Changing what `mutualPartnerIds` answers. Decision 10 makes it cheaper with the same answer.
- A signal sent from the web. The job reads what already exists.

## Decisions

### 1. Waiting matches get a table

`want_alert_waiting`, one row per match:

| Column | Holds |
| --- | --- |
| `entry_id` integer, `list_id` integer | the other person's entry and the user's list the alert is for; together the primary key |
| `recipient_id` text, `partner_id` text | the two people, each indexed |
| `since` timestamptz, indexed | when the match was first left out |
| `for_alert` boolean | false when it waits only to bring a hidden post back, with the recipient's alert off |

- **Why not `worker_progress.state`:** 240,000 matches are about 3.8 MB of JSON, rewritten 288 times a day, and the job would load all of it to find a few people's matches.
- **Why not a row per list and person** (17,602 on the copy): it cannot tell an entry that was left out from one that was silent for another reason, which the spec now separates.
- **No foreign keys**, as in `want_alert_sent`: an entry deleted between the read and the write would fail the whole run. A row whose entry is gone yields no pair and expires within 24 hours.
- An insert never moves the `since` of a row that is there. The one exception is a list newly on Trade, whose entries count as new: that insert sets `since` again.
- `for_alert` can turn from false to true while the entry is still in the overlap, since a setting changed in those 20 minutes counts as made before the entry. So the overlap reads such a row again, and later it stays as it is.
- A row is deleted when its match alerts, when its post is brought back and it waits for nothing else, or when `since` is 24 hours old. A re-read that yields no pair (blocked, list off Trade) keeps the row, so the match can wait on.
- Inserts, deletes, alerts and progress are written in `recordRun`'s one transaction.

### 2. What counts as a change

At the start of a run the job works out the changed people among those who have waiting rows:

| Change | Read from |
| --- | --- |
| Lists, rules edited by their owner, posts, hides, blocks, sanctions set or revoked, Cosmo links | `trade:foryou:v:<user id>` in Redis (`tradeVersionKey`), which each of these bumps, compared with the version kept from the last run. Bump on Trade did not, though it brings back idle posts; this change adds it |
| The rule job added collections to a want list | its own counter; only some matches are due (Decision 9) |
| An objekt arrived; only some matches are due (Decision 9) | `transfer` rows indexed since the last run, sent to a linked address |
| An objekt became transferable; only some matches are due (Decision 9) | `transferability_update.applied_at` (indexed), `transferable = true`, by the objekt's current owner |
| A trade block or ban ended by date | `user_sanction.expires_at` between the last run and now, not revoked |
| An alert was turned on | the recipients with the alert off, kept from the last run and compared (`notification_pref` has no time column) |

- **Arrivals and transferability count only for a collection on one of that person's have or sale lists.** Nothing else can change either test, and it cuts the tests they cause to about a tenth.
- **Arrivals are read by index time, not block time.** `transfer.id` is a UUIDv7 made when the indexer parses the transfer, so a primary-key range between the last run and now finds late blocks that `objekt.received_at` would hide. The range is bounded on both sides and starts 10 minutes before the last run, for batches that commit late; the transfer ids already handled in that overlap are kept, so an arrival tests once. Task 1.1 proves this on production before anything is built on it. If it fails, use `objekt.received_at` per address (index `idx_objekt_owner_received_id`) with a one-hour look-back.
- **The version is read before the data it guards.** A change commits and then bumps, so a version read first can only cause one extra test, never a miss. A person seen waiting for the first time gets their version read after the pair read and before `loadContext` and the Can swap test, which both read live.
- **A missing or lower version counts as a change.** If Redis cannot be read, the run goes on with the other signals and keeps the old versions, so the next good read still sees the difference.
- **Alternative, `lists.updated_at`:** no Redis, but it misses hides, blocks and sanctions, and rule refreshes leave it alone on purpose.
- **Not seen by any signal:** a transfer held back for its metadata and replayed later (its id is old), and an automatic address-map move. Decision 4 finds both.

### 3. Re-reading only the matches of changed people

Due rows are those whose recipient or partner changed, those carried over (Decision 5) and those due by Decision 4. The pairs read takes them as `(entry_id, list_id)` and joins on both, so an entry no longer brings in every list that shares its collection.

The shape needs care. A first try on the copy that filtered today's query by person took 16 s for two people and 2.9 s for twelve: with a small set the planner picked a nested loop. The due rows are therefore materialized first, and the read is timed with one person, with the busiest partner (43,748 pairs) and with 1,000 tests' worth of rows. The last takes 1.9 s, which the owner accepted: it needs everyone to look changed at once.

### 4. Everyone within six hours

Recipients are split into 60 groups by a hash of their id, one group per 5-minute step, so a full pass takes 5 hours and leaves an hour for late or skipped runs. The last step done is kept, and a run does every step since then. This adds about 40 tests a run.

### 5. At most 1,000 tests a run

One test is one `mutualPartnerIds` call. The order is: carried over, oldest first; new entries; changed people; the six-hour pass. What does not fit, and any test that failed, is kept as `[list id, partner id]` in the progress state and goes first next time. A new match that was not tested is written as waiting like any other. The overlap no longer tests a match that already has a row and did not change.

### 6. An own entry must be the older one

For new entries and the overlap, a pair counts only when the user's own entry has the lower id. Ids follow insert order, so this holds for late saves too. Entries on a list newly on Trade skip the rule in every read, since they count as new then. The job learns of such a list on its next run, so an own entry added after the list went on Trade but before that run also counts as older. On the copy it silences 8,501 of 384,955 pairs. Each match can now alert only the person whose entry was there first, or neither.

### 7. New entries are read before they are joined

In `cand`, Postgres expects about 45 new entries, because the table's statistics lag, and scans the whole new id range once per list side, about 3,800 times. The entries move to a materialized step of their own and are then joined to `on_trade` once. Every caller's condition names only the entry, so all of them get the same shape. The rows must stay the same.

### 8. The first run

A state without `versions` is from before this change. The run notes the id range of the last 24 hours up to the cursor, and each run then takes up to 5,000 of those ids, oldest first, with new entries still handled as usual. On the copy's day that is 10 runs.

It only writes waiting rows, with `since` set to when the entry was added, for matches that wait on ownership or Can swap. It alerts nothing itself: a match that would alert at once and has not was silent for another reason. Decision 4 then tests everyone over the next hours, so there is no spike. An entry already about 19 hours old can expire before its turn, which the owner accepted.

### 9. A rule update or an arriving objekt tests only the matches it can touch

Added 2026-12-23, after the first morning on production. When new collections come out, `refresh-list-rules` adds them to many want lists at once and bumps every owner's version, so Decision 2 made all of their waiting matches due. One objekt that arrives did the same to its new owner.

| Measured on 2026-12-23 | Value | Where |
| --- | --- | --- |
| Lists changed by one rule update during a release | 60 to 69, six times between 01:09 and 02:19 UTC | production log |
| Pairs in the runs after them | 133,000 to 267,000 | same |
| Slowest run in that hour, and in the hour before | 550 s and 90 s | same |
| Runs with 5,500 to 13,100 pairs | 22 to 62 s, and one of 176 s | same |
| Entries still unread at 02:18 UTC | 2,909 | same |
| Couples of people a rule update can touch, five largest in 21 days (31 to 45 owners, 3 to 26 collections) | 0, 0, 0, 10 and 127 | copy |
| All couples of the same owners | 18,837 to 37,924 | same |
| Pairs in ten runs before the release, 23:47 to 00:32 UTC | 75,000 to 88,000 | production log |
| Matches one arriving objekt touches, average for each of the five busiest people | 198 to 4,068 | copy |
| All waiting matches of the same people | 12,966 to 47,045 | same |

The server was overloaded by other traffic in that hour (load 15 to 29), so the times are not the job's alone. The pairs are.

**The rule.** When the rule job adds collections to a person's want list, the due matches are those between that person and someone who has one of these collections on a have or sale list, in both directions. When an objekt on one of a person's have or sale lists reaches them or becomes transferable, the due matches are those between that person and someone with its collection on a want list, again in both directions. Every other match of theirs stays as it was.

**Why nothing is missed.** A new want can let the Can swap test pass only through its own collection, which the other person must offer. A match that waits on ownership does not depend on what anyone wants. Removing a want never lets a test pass. An objekt that arrives can let the Can swap test pass, or end a wait on ownership, only through its own collection, which the other person must want. Neither moves `lists.updated_at`, so neither can bring back an idle post, and neither changes a setting, post or link. The six-hour pass (Decision 4) still tests everyone.

**How the job tells a rule update from another change.**
- The rule job also bumps a second counter, `trade:rules:v:<user id>`, in `packages/lib/src/server/list-touch.ts` beside `tradeVersionKey`. The alert job reads both in one `MGET`. Both are kept from run to run, the second in a new progress key, `ruleVersions`. A person changed as in Decision 2 when the two moved by different amounts, so a rule update alone is no full change.
- When the second counter moved, the job reads that person's entries with a `rule_id` above the overlap's floor, and from their collections the people who offer them. While Redis cannot be read, `ruleFloor` keeps the floor where it was, so the next good read misses none.
- The rule job bumps right after each changed rule commits. Before, it bumped everyone when it ended, more than four minutes after it started on 2026-12-23, and not at all if it stops halfway. The floor is only 10 minutes before the previous run, so a late bump could leave its entries below it.
- The rules counter goes first. A run between the two bumps then sees them apart, tests that person in full, and does so once more on the next run. The other way round, the second bump would cancel out the person's next edit, which would come out as no change.
- A rules counter lower than the one kept is a full change too. It means Redis lost its data, and for someone whose changes all came from rules, both counters would otherwise have moved by the same amount.

**What stays a full test.** An edit by hand, and an entry removed because its objekt left, go through `touchList`, which moves `lists.updated_at`. That can bring back a post idle for 30 days (`IDLE_DAYS`), and then any of its collections can let a test pass.

**Alternatives.**
- Make the rule job bump nothing: For you would keep showing cached matches without the new collections.
- Compare each person's lists, posts, hides, blocks and links between runs to find out what changed: no second counter, but one forgotten column hides a change for six hours, and every new setting has to be added to it.
- Test before reading the pairs: fewer rows read, but the same number of Can swap tests.

**Why arrivals are in it.** The runs of 75,000 to 88,000 pairs before the release came from one busy person, with about 76,000 waiting matches, who received 50 listed objekts between 23:35 and 00:46 UTC, some in nearly every 5-minute step (task 8.1).

**Checked on throwaway copies on 2026-12-23** (task 8.7): the same alerts and the same waiting rows as the version before it, from about a fifth of the pairs.

**Not changed:** the limit of 10,000 new pairs a run. Decision 10 raises it.

### 10. A cheaper test and a higher limit of new pairs

Added 2026-12-23, after five and a half hours of Decision 9 on production. A run took 102 s at the median, and its length hardly followed the pairs it read: 88 s under 30,000 pairs and 113 s over 70,000. It made 394 to 503 Can swap tests. A batch of entries that arrived at 08:13 UTC left up to 13,284 unread, and clearing them took about 80 minutes, although each run was well under 5 minutes: in 12 of the 18 runs logged from 08:13 to 09:36 UTC, 10,000 pairs moved the cursor by only 72 to 81 ids, since many people want such entries.

**The test builds only the posts it needs.** `fetchTradeCandidates` built every post on Trade and then kept those of the people asked about. It now limits `on_trade` to them (`tp.user_id`), as `alertPostsSql` does for named posts, and the later filter goes, since a post's lists are always its owner's. For you's ranking names nobody and keeps its query; the match counts on its rows, on Browse and on person pages name people and get the new one.

| One test, old and new | Old | New | Where |
| --- | --- | --- | --- |
| 14 lists with 1 to 4 people asked, mean time on the server | 98 ms | 43 ms | production, 2026-12-23, load 1.5 to 2.4 |
| The same, pages read | 13,480 | 1,957 | same |
| The 4 lists with the most people asked (90 to 103), mean | 715 ms | 533 ms | same |
| 264 tests from the last 5,000 entries, mean | 16.4 ms | 7.4 ms | copy |

The answers were the same in all 18 production questions and all 430 reads on the copy, which include the person page's and a page of 20 people. No step of the new plan was expected to give one row where thousands came.

**A run takes up to 40,000 new pairs.** On the copy, the last 5,000 entries needed 6 runs and 2,498 tests at 10,000 pairs, and 2 runs and 1,414 tests at 40,000, since a list is asked about once a run. 100,000 would do it in one run, but with 1,055 tests, over the limit of 1,000. With 5,000 entries unread on a throwaway copy, the old and new worker sent the same alerts, in 9 runs and in 3, with no test carried over (task 9.5). Their waiting rows were the same but for 37 that can no longer alert.

**Every run logs its line, with the time of each part.** The heartbeat keeps only each hour's slowest, and a run without alerts logged nothing, so a normal run's reads and tests were unknown.

**Alternative, reading only the matches that could alert:** the first idea, dropped because a run's length does not follow the pairs it reads.

### Progress state

`worker_progress.state` keeps `discoverable`, `marks` and `progress`. It drops `recheck` and `mutualRecheck`, and gains `versions`, `ruleVersions`, `ruleFloor`, `alertsOff`, `arrivals`, `owed`, `step` and `seed`. The rules over them (what changed, which tests fit, which step is due) are pure functions in a new `apps/worker/src/lib/want-alert-changes.ts` with tests. Parsing stays strict: an unreadable state stalls the job with an error, as today.

## Risks / Trade-offs

- [A change with no signal is found hours late] → Decision 4, at most 6 hours. The spec says so.
- [About 240,000 rows written and deleted on a busy day, 370,000 at the largest day's rate] → Narrow rows, batched inserts, three small indexes. The timing gate includes the write.
- [A Redis flush makes everyone look changed at once] → About 2,400 tests, so three runs at the limit. Today's load is 720 tests on every run.
- [One person who edits all day makes their matches test on every run] → That is today's cost for everyone, now for one person, under the limit.
- [A write that adds wants uses the rules counter although it also changes something else, and matches are found up to six hours late] → Only the rule job bumps it. `apps/worker/AGENTS.md` and `packages/api/docs/trade.md` say what may.
- [For about 20 minutes after an entry is added, the overlap still sees a changed setting as if it had been there] → Accepted and in the spec. The overlap cannot tell a late save from a second read.
- [A match that becomes possible in the minutes between the old worker's last run and the first new one looks as if it had been silent, and does not alert] → Accepted: it cannot be told from a match silent for another reason, and it happens once.
- [A run with 40,000 new pairs needs more than 1,000 tests] → The rest are carried over and go first, as for any other run.
- [More matches alert than today] → Agreed. `quieter-list-alerts` ships first and keeps a list to one unread alert, but Can swap matches can return a read one, so the numbers are looked at again after this change.
- [The planner picks a bad plan on production that the copy does not show] → The read-only timing gate before the deploy, with old and new shapes.

## Migration Plan

1. The owner runs the migrate app in Dokploy. The table is new, so nothing running notices it.
2. The owner deploys the worker. It seeds itself (Decision 8).
3. The owner deploys the web, in any order with the worker. Until then a bump is found by the six-hour pass.
4. Decision 9 ships after these three, as a worker deploy alone, with no migration. Save the worker's log first, since a deploy deletes it. In a progress state without `ruleVersions` everyone who waits counts from 0, so rules changed before the new worker's first run are found, and a rule update made by the previous worker still shows as a full change. That worker bumps only when its rule job ends, so deploy while none runs (they start at minutes 9, 19 and so on).

5. Decision 10 ships the same way: a worker deploy alone, with no migration, the log saved first, and while no rule job runs. The web gets the new query with its next deploy, after task 9.7.

**Rollback:** deploy the previous worker. It reads `discoverable`, `marks` and `progress`, ignores the new keys, and starts with empty waiting arrays. The table stays unused. The state it saves has no `versions`, so a later redeploy of this change seeds again, and rows already in the table keep their `since`. Rolling back Decision 9 alone needs nothing either: its previous worker ignores the new keys, and people with rule updates look changed once. Decision 10 stores nothing.

**Done after one full day on production, counted from the deploy of Decision 10, read-only:** no row older than 24 hours plus one run, fewer than 400 Can swap tests a run on average (about 330 expected: 160 from changes, 40 from the six-hour pass, 130 for new entries; on 2026-12-23 it was 394 to 503 by hour until 09:36 UTC and 286 in the calm hour after; a run that catches up makes more with Decision 10, but fewer runs do), and a normal run under one minute (2.4 to 3.3 minutes on 2026-12-22; the minute is an estimate). A missed target is reported to the owner, who decides.
