# Proposal

## Why

List alerts repeat for the same list on the same day: once a person reads one, the next match makes a new one, so the people who check most get the most. Over a week in December, 44% of list alerts were such repeats. The busiest 10% of people get 9 or more a day, the busiest 1% get 37 or more, and one list has 54 unread alerts piled up. Holding matches for a true 24 hours (`want-alert-rechecks`) will add more, so this ships first.

## What Changes

- A list has one unread alert at most. It goes on updating until it is read, across days, instead of a new one each day.
- Once read, a list's alert stays read for the rest of that UTC day. Further matches update it quietly, and it says "5 more since you read it".
- A Can swap match is the exception: it turns the read alert unread again and moves it to the top.
- On an unread alert, a Can swap match leads: its objekt, person, label and link come first until the alert is read. Today the newest match always leads.
- When a list with several unread alerts gets its next match, the newest is kept and the older ones are marked read. Nothing is deleted.
- Each alert setting says so in one more sentence, in English, Korean and Japanese. One English changelog line.

On a week of real alerts this gives about 51% fewer alerts that turn something unread.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-notifications`: Want-list alerts, Alert reasons in the bell, Notification bell and popover, and Notification settings change. Five requirements are added: one unread alert per list, once a day, Can swap alerting again, quiet matches, and which match leads. Reverse-direction alerts follows through its reference to the same grouping.

## Routes

The bell on every page and `/account/notifications`. The worker job `want-alerts`. `/rpc` `notifications.list` returns one more optional field on a list alert's payload, which a tab opened before the deploy ignores. No `/api/v1` route changes.

## Non-goals

- Which matches alert, and when a waiting match is tested again (`want-alert-rechecks`).
- Offer, trade, sanction and Cosmo expiry notifications.
- A daily summary, a choice of how often, or a limit on how often Can swap can return. The numbers are looked at again after `want-alert-rechecks` ships.
- Changing alerts whose list gets no new match.

## Impact

- `packages/api`: `lib/notification-group.ts` with its test, `schemas/notification.ts`, `docs/notifications.md`.
- `apps/worker`: `job/want-alerts/record.ts`, the publish and the heartbeat in `index.ts`, and `AGENTS.md`.
- `apps/web`: `features/notifications/` (`row-text.ts` with its test, `notification-items.tsx`), messages in en, ko and ja, and one changelog entry.
- No migration.
- `want-alert-rechecks` changes the same requirement and is written on top of this one, so this change is archived first.
