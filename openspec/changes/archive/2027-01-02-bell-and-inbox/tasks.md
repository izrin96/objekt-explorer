# Tasks

"Checks pass" means `bun run check`; the `web` build runs once, at the end. Each numbered task is one commit.

## 1. The bell

- [x] 1.1 `packages/api`: `listNotifications` returns `open` on offer rows; `rowAction` gives Review only when it is not `false`. Tests: open, closed, and a row without the field. Checks pass.
  Done: the three cases are tested for received and countered offers; in the browser an open offer's row shows Review and a closed one none.
- [x] 1.2 `packages/api`: accept, decline and counter mark the answerer's own note read in the same transaction and tell their tabs. Verify on a local copy of the database: the row is read after each of the three, a withdrawal changes nothing for the sender, and a refused answer changes nothing. Checks pass.
  Done: on a local copy, accept, decline and counter each took the answerer's row from unread to read and the tab and bell counts down by one, with the other party notified; a withdrawal and a refused answer (not_open, not_owned) changed nothing. No tab is told when nothing changed.
- [x] 1.3 `notifications.unreadTabs` and the numbers on Trades and Lists. Verify at 320 px with three-digit counts, and that Mark all read and a live arrival change them. Checks pass.
  Done: on a local copy with 128 and 344 unread, the sheet at 320 and 390 px showed both numbers in en, ko and ja, and the popover at 1280 px in en; a tab is named "Trades 8 unread"; Mark all read cleared them, a published live arrival added one, and none shows at zero or when the reads fail.
- [x] 1.4 List alerts: the objekt line without the headline's objekt, no repeated Can swap, no See matches, and the new wording in en, ko and ja. Remove messages nothing uses. Tests in `row-text.test.ts`. Checks pass.
  Done: both directions, one and several matches, and each reason, in the popover in en and the sheet in en, ko and ja; no objekt named twice, no See matches, and the row still opens For you.

## 2. The Inbox

- [x] 2.1 `packages/api`: the last message carries its offer's status, joined after the `LIMIT`. Record the plan before and after for the heaviest account, read-only on production. Checks pass.
  Done: on production for the account with the most conversations, 2,405 buffers against 2,348, and the same time within noise (15 to 18 ms); the join is an index lookup by primary key, 20 of them. The unread tabs' count took 25 ms for the account with the most unread (438). The statuses moved to `schemas/common/offer-status.ts`, since `chat.ts` and `offer.ts` would otherwise import each other.
- [x] 2.2 The preview's three forms, from a tested pure function. Checks pass.
  Done: tests cover the three forms, a missing status and another deal on the line; the Inbox on a local copy shows "Sent an offer", "O-25934 · Withdrawn" and "O-27032 · Accepted".
- [x] 2.3 Time left under 24 hours on the row and on a phone's strip (`deal-text.ts`), shown after hydration. Tests: just over and under 24 hours, under 1 hour, both directions, a muted row. Verify at 320 and 360 px in en, ko and ja. Checks pass.
  Done: tests cover just over and under 24 hours, under 1 hour, both directions, before hydration and a muted row; the Inbox at 320 and 1280 px and the strip at 360 px in en, ko and ja, with no console error on /messages or a thread. The time reuses the "{left} left" message the trade page has.

## 3. Close

- [x] 3.1 Update `packages/api/docs/notifications.md` (Offer notes) for the status read live and the note marked read, and `docs/chat.md` if a trap is left. State what did not change.
  Done: the two docs say what is read live and when the time shows. Unchanged: no migration, no worker change, and the unread count, the bell's dot and Mark all read work as before.
- [x] 3.2 The `web` build passes.
  Done: `bun run build` in `apps/web` and `bun run check` pass.
