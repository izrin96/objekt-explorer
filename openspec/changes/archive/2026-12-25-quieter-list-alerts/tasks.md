# Tasks

Every task ends with `bun run check` passing at the root, and the build passing for each package it touches. The root `.env` is production, so local runs use `.env.local` and production is only read, read-only, with the owner's go-ahead. Read `packages/api/docs/notifications.md` (List alerts), `apps/worker/AGENTS.md` (Want alerts) and `apps/web/AGENTS.md` first. No `git stash`.

## 1. The rules

- [x] 1.1 Add `alertStep` to `packages/api/src/lib/notification-group.ts` (design Decision 1). Verify with tests in `notification-group.test.ts`: each row of the table; three unread rows give the newest to join and two to mark read; a row updated yesterday and read today gives new; a row read at 22:00 UTC gives quiet at 23:00 and new at 01:00; a batch with one Can swap match among others returns the alert.
- [x] 1.2 Add `sinceRead` to `alertPayloadSchema`, and give `mergePayload` the step (design Decision 3). Verify with tests: a Can swap match keeps the lead under four later joins, with `match` staying `mutual`; two swaps lead newest first; a quiet update puts the newest first, sets `match` to that match's and adds to `sinceRead`; a return drops `sinceRead` and keeps the total; a payload stored before this change parses and merges; and the tests for `post`, the list's name and the limit of three still pass.

## 2. The worker

- [x] 2.1 Use both in `planAlerts` in `apps/worker/src/lib/want-alert-plan.ts`, and write its plan in `recordAlerts` in `apps/worker/src/job/want-alerts/record.ts` (design Decision 2): read the lists' rows by key prefix, then write new, joined, returned, quiet and marked-read rows, one statement per kind and chunk. Verify on a throwaway clone of the local copy, made with the owner's go-ahead: one run for each step gives the rows the spec's scenarios describe, a list with 54 unread alerts ends with one, `created_at` does not move on a quiet update, a second run with the same matches changes nothing, and a failure before the commit changes nothing.
- [x] 2.2 Verify the read on the same clone with `EXPLAIN (ANALYZE, BUFFERS)` for a run that alerts 1,000 lists: it uses the two indexes of Decision 2 and takes under 100 ms. Record the plan's time here. Measured 2026-12-22 on the local copy, 1,000 lists with 8,460 stored rows, both indexes used: 19 to 21 ms once the pages are cached, 109 ms and 205 ms on a cold copy, where the time goes to reading and locking pages, not to finding rows. No index would help that. After a list's first run it has one unread row, not eight. If it does not, report before adding an index, since that needs a migration.
- [x] 2.3 Return only the people to publish to (design Decision 5), and add the counters (design Decision 6) in `job/want-alerts/index.ts`. Verify on the clone: a run with only quiet updates publishes to nobody, and the counters add up to the lists the run touched.
- [x] 2.4 Update List alerts in `packages/api/docs/notifications.md` and Want alerts in `apps/worker/AGENTS.md`: what each step does, that `created_at` means "last alerted" and must not move on a quiet update, and that the lead is settled when the row is stored. Verify: each statement points at code that exists.

## 3. The bell and the settings

- [x] 3.1 Add the three messages in en, ko and ja (design Decision 4). In `row-text.ts`, choose the swap headline and return the "more since you read it" text; show it in `ListItem` in `notification-items.tsx`. Verify with tests in `row-text.test.ts`: one Can swap match keeps the single headline, several led by one use the new headline in both directions, several led by another use the current one, and the extra text shows only on a read row with `sinceRead`.
- [x] 3.2 Add the sentence to `notification_pref_want_match_desc` and `notification_pref_have_wanted_desc` in all three languages. No changelog entry (the owner's decision, 2026-12-22). Verify: `/account/notifications` shows them.
- [x] 3.3 Look at it on a local dev server against the clone, at 390 px and at desktop width, light and dark, in all three languages: an unread alert led by a swap under later matches, a read alert with "5 more since you read it", and a returned alert. Verify: no line is cut in a way that hides the person or the count, "more since you read it" shows whole beside or above See matches, and a screen reader hears it apart from the objekts and the label.

## 4. Production

- [x] 4.1 With the owner's go-ahead, count list alert rows per day for the 3 days before the deploy, read-only. Verify: the three numbers and their average are recorded here. Counted 2026-12-22 11:24 UTC, whole UTC days: 4,078 on 12-19, 3,720 on 12-20, 3,494 on 12-21, average 3,764, so the 40% target is 2,258 or fewer made plus returned per day. Also then: 2,916 lists had 23,420 unread alerts, 2,136 of them more than one, the most 58.
- [x] 4.2 The owner deploys the worker, then the web. Verify read-only: the worker runs this commit, the counters appear within an hour, and no list that got a match since the deploy has more than one unread alert. Checked 2026-12-22: the worker started at 11:26:28 UTC with this commit (the web went out about a minute earlier, which did no harm), none of the 87 lists alerted by 11:33 had two unread, and the counters came at 12:28: in 62 minutes 84 made, 50 returned, 1,294 joined, 85 quiet, 8,492 older ones marked read. That hour caught up 10,077 entries, so it is not a daily rate.
- [x] 4.3 After 3 full days, and before `want-alert-rechecks` deploys, add up alerts made plus returned per day from the worker's log, which a redeploy deletes. Verify: the average is recorded here beside 4.1's with the change in percent, and the owner is told if it is under 40%.
  - Early count, 2026-12-22 11:26 to 22:52 UTC, because the owner chose to deploy `want-alert-rechecks` before the 3 days were up: 410 made and 283 returned, 693 in 11.4 hours (6,014 joined, 911 quiet). At an even rate that is about 1,450 a day, 61% under 4.1's 3,764. The other half of the day is not counted, so this is an estimate: it could hold up to 1,565 more and still meet the target. The worker's log for these hours is saved outside git. Counts after that deploy mix both changes.
  - Done 2026-12-25 with the owner's go-ahead, from saved logs instead of one unbroken log, since the worker was deployed several times in between. From 2026-12-22 11:26 to 2026-12-25 12:31 UTC the hourly counts cover 55.4 of 73 hours; the longest gap is 2026-12-24 10:11 to 23:04. 2,836 made and 1,161 returned, 3,997 in all (31,042 joined, 5,090 quiet).

    | | Hours counted | Made plus returned | A day at that rate | Against 3,764 |
    | --- | --- | --- | --- | --- |
    | Before `want-alert-rechecks` | 11.4 | 693 | 1,453 | 61% fewer |
    | After it, so both changes | 44.0 | 3,304 | 1,803 | 52% fewer |
    | All | 55.4 | 3,997 | 1,731 | 54% fewer |

  - The target of 40% is met. With each hour of the day counted once, so that no part of the day weighs more, it is 1,638 a day, 56% fewer.
- [x] 4.4 Correct `apps/worker/AGENTS.md` where production showed something else, or state here that nothing changed.
  - 2026-12-25: nothing changed.

## Workflow follow-up

- The throwaway clone was dropped on 2026-12-22, after 3.3.
- Archive this change before `want-alert-rechecks`, whose Want-list alerts text is written on top of this one. Then check that change's copy still matches the main spec apart from its own edits.
