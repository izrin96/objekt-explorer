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
- Making one Can swap test cheaper, or changing `mutualPartnerIds`.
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
| Lists, rules, posts, hides, blocks, sanctions set or revoked, Cosmo links | `trade:foryou:v:<user id>` in Redis (`tradeVersionKey`), which each of these bumps, compared with the version kept from the last run. Bump on Trade did not, though it brings back idle posts; this change adds it |
| An objekt arrived | `transfer` rows indexed since the last run, sent to a linked address |
| An objekt became transferable | `transferability_update.applied_at` (indexed), `transferable = true`, by the objekt's current owner |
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

### Progress state

`worker_progress.state` keeps `discoverable`, `marks` and `progress`. It drops `recheck` and `mutualRecheck`, and gains `versions`, `alertsOff`, `arrivals`, `owed`, `step` and `seed`. The rules over them (what changed, which tests fit, which step is due) are pure functions in a new `apps/worker/src/lib/want-alert-changes.ts` with tests. Parsing stays strict: an unreadable state stalls the job with an error, as today.

## Risks / Trade-offs

- [A change with no signal is found hours late] → Decision 4, at most 6 hours. The spec says so.
- [About 240,000 rows written and deleted on a busy day, 370,000 at the largest day's rate] → Narrow rows, batched inserts, three small indexes. The timing gate includes the write.
- [A Redis flush makes everyone look changed at once] → About 2,400 tests, so three runs at the limit. Today's load is 720 tests on every run.
- [One person who edits all day makes their matches test on every run] → That is today's cost for everyone, now for one person, under the limit.
- [For about 20 minutes after an entry is added, the overlap still sees a changed setting as if it had been there] → Accepted and in the spec. The overlap cannot tell a late save from a second read.
- [A match that becomes possible in the minutes between the old worker's last run and the first new one looks as if it had been silent, and does not alert] → Accepted: it cannot be told from a match silent for another reason, and it happens once.
- [More matches alert than today] → Agreed. `quieter-list-alerts` ships first and keeps a list to one unread alert, but Can swap matches can return a read one, so the numbers are looked at again after this change.
- [The planner picks a bad plan on production that the copy does not show] → The read-only timing gate before the deploy, with old and new shapes.

## Migration Plan

1. The owner runs the migrate app in Dokploy. The table is new, so nothing running notices it.
2. The owner deploys the worker. It seeds itself (Decision 8).
3. The owner deploys the web, in any order with the worker. Until then a bump is found by the six-hour pass.

**Rollback:** deploy the previous worker. It reads `discoverable`, `marks` and `progress`, ignores the new keys, and starts with empty waiting arrays. The table stays unused. The state it saves has no `versions`, so a later redeploy of this change seeds again, and rows already in the table keep their `since`.

**Done after one full day on production, read-only:** no row older than 24 hours plus one run, fewer than 400 Can swap tests a run on average (about 330 expected: 160 from changes, 40 from the six-hour pass, 130 for new entries), and a normal run under one minute (2.4 to 3.3 minutes on 2026-12-22; the minute is an estimate). A missed target is reported to the owner, who decides.
