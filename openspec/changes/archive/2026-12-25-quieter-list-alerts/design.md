# Design

## Context

See `proposal.md` for why. `recordRun` (`apps/worker/src/job/want-alerts/record.ts`) groups a run's alerts by `groupKey`, `type:list id:UTC day`, reads the unread rows with those keys `FOR UPDATE`, merges with `mergePayload` and upserts on the partial unique index `notification_unread_group_uniq` (user and group key, where `read_at IS NULL`). A read row is never found, so the next match inserts another. The insert and the update both set `created_at = now()`, which is the order and the time the bell shows. Alerts reach only the bell: there is no push and no email.

Simulated on the local copy's 20,171 list alerts from 2026-12-13 to 12-19. Each row stands for one alert, judged by the label of its latest match, so these are estimates.

| Rule | Alerts that turn something unread | Busiest 10% per day, from | Busiest 1%, from |
| --- | --- | --- | --- |
| Today | 20,171 | 9 | 37 |
| Once a day, Can swap returns | 14,841 (26% fewer) | 6 | 23 |
| The same, at least 1 hour apart | 14,386 (29%) | 6 | 22 |
| Once a day, nothing returns | 12,242 (39%) | 5 | 14 |
| Once a day, Can swap returns, unread carries over days | 9,802 (51%) | 7 | 24 |

The last row is this change. Its per-day figures are higher than the second row's because days on which nothing turns unread drop out of the count. On that copy, 2,770 lists had 19,447 unread alerts between them, 1,895 lists had more than one, and one had 54.

## Goals / Non-Goals

**Goals:**
- One pure function decides what a run does to a list's alert, so every rule is a unit test.
- No migration and no one-off write to production.
- Old and new web, and old and new worker, work together in any order.

**Non-Goals:**
- Changing offer and trade notes, which keep their own grouping (`writeNotes`).
- Stopping matches from being recorded in `want_alert_sent`. A quiet match has alerted, and never alerts again.

## Decisions

### 1. One function decides

`alertStep(rows, matches, now)` in `packages/api/src/lib/notification-group.ts` takes the list's unread rows and its read rows from the current UTC day, and returns one of:

| Rows found | Batch | Step |
| --- | --- | --- |
| an unread row | any | **join** the newest unread, and mark the other unread ones read |
| no unread row, one last alerted today | has a Can swap match | **return**: turn the newest one unread |
| no unread row, one last alerted today | has none | **quiet**: update the newest one, still read |
| neither | any | **new** |

"Last alerted today" is `created_at` in the current UTC day. That works because `created_at` moves on new, join and return, and never on quiet. A row left unread since yesterday and read at noon has yesterday's `created_at`, so the next match makes a new alert, as the spec says.

A run's matches for one list are one batch. If any of them is a Can swap match, the whole batch returns the alert.

### 2. The day stays in the group key

New rows keep the key `type:list:day`, with the day the row was made. The job finds a list's rows by the prefix `type:list:` instead of the whole key.

- **Alternative, a key without the day:** cleaner, but the rows already stored would need rewriting, and an unread row under each key would exist side by side until then.
- The unique index still guards against a second unread row for the same list and day. Across days, the job's advisory lock (`pg_advisory_xact_lock(hashtext('want-alerts'))`) makes it the only writer.
- **The read** takes the run's people and types, and rows that are unread or were created since UTC midnight. Unread rows come from the partial unique index, and today's from `notification_user_created_idx`. It locks what it finds `FOR UPDATE`, so a person marking the row read waits for the run, as today.

### 3. The payload

`alertPayloadSchema` gains `sinceRead`, an optional positive integer: matches that joined since the alert was read. `mergePayload` is told when the step is quiet:

- **new:** count and objekts from the batch, no `sinceRead`.
- **join, return:** the count grows and `sinceRead` goes. `latest` puts Can swap matches (`reason: "swap"`) first, newest first, then the others, newest first, and keeps three. `match`, the For you link, follows the match that now leads: `mutual` when it is a Can swap match, `any` otherwise.
- **quiet:** the count and `sinceRead` grow, and the new matches go in front of what the row already showed. The person has read the swap, so it no longer leads.

`post` keeps its rule: a number only while every match came from one post.

The web's schema drops unknown keys, so a tab or server from before this change shows the row without the extra text. A payload stored before it has no `sinceRead` and reads as today.

**Alternative, working out the lead when the bell lists:** `latest` holds only three matches, so a swap under three later ones would already be gone. The order has to be right when it is stored.

### 4. What the bell shows

- `alertText` picks a new headline when there is more than one match and the first of `latest` has the reason `swap`. The current one says "latest", which would be wrong for it.
- "N more since you read it" sits on the row's lower line, beside See matches, only on a read row with `sinceRead`. Beside the objekts it would cut their names short on a phone.
- `alertReasonLabel`, `notificationSlugs` and `alertLink` already read the first of `latest`, `match` and `postPage`, so they follow the lead with no change.

New messages:

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `notification_want_match_swap` | {count} matches for your want list “{list}”, can swap for {objekt} with {partner} | 희망 목록 ‘{list}’에 {count}개 일치, {partner}님의 {objekt} 교환 가능 | 希望リスト「{list}」に{count}件の一致、{partner}さんの{objekt}と交換できます |
| `notification_have_wanted_swap` | {count} wants for your list “{list}”, can swap {objekt} with {partner} | 목록 ‘{list}’에 {count}개 희망, {partner}님과 {objekt} 교환 가능 | リスト「{list}」に{count}件の希望、{partner}さんと{objekt}を交換できます |
| `notification_more_since_read` | {count} more since you read it | 읽은 후 {count}개 추가 | 既読後に{count}件追加 |

Both setting descriptions gain, in each language: "Each list alerts once a day, and again when you can swap." / "목록마다 하루에 한 번 알리고, 교환할 수 있으면 다시 알립니다." / "リストごとに1日1回通知し、交換できるときは再び通知します。"

### 5. Quiet updates are not published

`recordRun` returns only the people whose alert is new, joined or returned, so `notifications_changed` goes to them alone. A quiet update changes no count and no dot, and the bell reads its list fresh each time it opens. This also saves two requests per open tab for every quiet match.

### 6. Counting what happens

The job's heartbeat adds alerts made, joined, returned, quiet, and older ones marked read. "Made plus returned" is what this change should lower. It cannot be read from the table afterwards, because a join moves `created_at` and the row leaves the day it was made.

## Risks / Trade-offs

- [A good sale arrives after the list was read, and nobody sees it until they open the bell] → Accepted by the owner. The row's total and "N more since you read it" show it.
- [An alert unread for weeks counts thousands] → It does today within one day (up to 16,109). The headline shows the number as it is.
- [A list with constant Can swap matches returns every few minutes to someone who reads at once] → Accepted for now. A limit of one an hour would have saved 3 points more. The counters show if that changes once `want-alert-rechecks` is live.
- [Unread alerts are kept with no end, and marking old ones read lets the 90-day rule remove them] → That is the retention rule working. Only read ones older than 90 days go.
- [The setting's text is wrong between the two deploys] → Minutes. The worker goes first.

## Migration Plan

1. Merge to `main`. The owner deploys the worker, then the web.
2. No migration, and no cleanup: piles clear as lists get new matches.
3. `want-alert-rechecks` deploys 3 full days later, so the two effects can be told apart. If the server gets worse, it goes sooner and the numbers are mixed.

**Rollback:** deploy the previous worker. It finds unread rows by today's full key, so an alert carried over from an earlier day stays as it is and the next match makes a new one, as today. Its `alertPayloadSchema` drops `sinceRead`.

**Target:** alerts made plus returned per day at least 40% below the list alert rows per day of the 3 days before (about 50% expected). A missed target is reported to the owner.
