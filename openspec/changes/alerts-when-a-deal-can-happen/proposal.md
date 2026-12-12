# Proposal

## Why

Each trade alert offers Any or Can swap. About 91 to 92% of users with a list never choose, so they get Can swap, which drops every sale: a Sell only offer side is skipped, and so is a buying-only want list. On production (read-only, 2026-12-11), 144 such users had a buying-only want list that matched a listed sale entry, and 307 had a Sell only list that matched a want list on Trade that takes buying. None of them got an alert (`design/backlog.md`, "A buy-only want list never alerts under the default Can swap").

The owner decided on 2026-12-12 to keep today's default, remove the choice and fix the trap. A first design was dropped the same day: it silenced watch lists and grew the full recheck list (design, Why the first design was dropped).

## What Changes

- "Someone has what you want" and "Someone wants what you have" each become one On / Off switch, On by default. A user who had an alert Off keeps it Off. The Any / Can swap choice goes, and the job stops reading it.
- A sale listing against a want list open to buying alerts without waiting on Can swap, in both directions: labelled **For sale** for the buyer, **Wants to buy** for the seller. This is new for every user who did not pick Any.
- A swap match on a list paired in a post that can swap waits for For you's Can swap test, as today's default does, and is labelled **Can swap**.
- A swap match on a list with no such pair, such as a watch list in no post, alerts at once with no label, as today's default does.
- The bell shows the latest match's label. Links do not change: Can swap opens `match=mutual`, everything else `match=any`.
- The settings copy is updated in en, ko and ja.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-notifications`: Notification settings, Want-list alerts, Reverse-direction alerts, Alerts from rules, and Want-list alerts skip hidden posts. It adds Which matches alert and Alert reasons in the bell.
- `web-lists`: Want list match option, two scenarios.

## Routes

The worker job `want-alerts`. Web `/account/notifications`, and the bell on every page. `/rpc`, with no break for a tab opened before the deploy:

- `notifications.prefs` still returns `match`, now a constant (`mutual`), for one release.
- `notifications.setAlertMatch` stays for one release. It only writes `enabled` (Off writes off, Any or Can swap writes on).
- `notifications.list`: each `latest` match in an alert payload may carry `reason` (`sale` or `swap`). The payload's `match` is written as today.

No `/api/v1` route changes.

## Non-goals

- Base alert volume and the Can swap recheck list's 5,000 cap, which a later change handles. This change does not grow that list (design Decision 6).
- Stopping "Someone wants what you have" for have lists never put on Trade (design Open Questions).
- Removing `setAlertMatch`, the prefs `match` and the `notification_pref.match` column, which a later cleanup does together. No migration.
- Changing notifications already sent.
- Discord format output, the CSV export and the changelog, which stay English in every locale.

## Impact

- `apps/worker`: `job/want-alerts/pairs.ts`, `context.ts`, `index.ts`, and `lib/want-alert-match.ts` with its test. Also `AGENTS.md`.
- `packages/api`: `lib/trade-sql.ts` with its test, `services/trade/lists.ts`, `schemas/notification.ts`, `services/notifications.ts`, `lib/notification-group.test.ts`, `docs/notifications.md`, `docs/trade.md`.
- `apps/web`: `features/account/sections/notifications.tsx`, `features/notifications/notification-items.tsx`, `row-text.ts` with its test. Messages in en, ko and ja.
- This change builds on `off-trade-posts-stay-silent`, which ships first. The pairs query is hot, so a read-only production plan and timing gate comes before deploy.
