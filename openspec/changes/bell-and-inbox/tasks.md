# Tasks

"Checks pass" means `bun run check`; the `web` build runs once, at the end. Each numbered task is one commit.

## 1. The bell

- [ ] 1.1 `packages/api`: `listNotifications` returns `open` on offer rows; `rowAction` gives Review only when it is not `false`. Tests: open, closed, and a row without the field. Checks pass.
- [ ] 1.2 `packages/api`: accept, decline and counter mark the answerer's own note read in the same transaction and tell their tabs. Verify on a local copy of the database: the row is read after each of the three, a withdrawal changes nothing for the sender, and a refused answer changes nothing. Checks pass.
- [ ] 1.3 `notifications.unreadTabs` and the numbers on Trades and Lists. Verify at 320 px with three-digit counts, and that Mark all read and a live arrival change them. Checks pass.
- [ ] 1.4 List alerts: the objekt line without the headline's objekt, no repeated Can swap, no See matches, and the new wording in en, ko and ja. Remove messages nothing uses. Tests in `row-text.test.ts`. Checks pass.

## 2. The Inbox

- [ ] 2.1 `packages/api`: the last message carries its offer's status, joined after the `LIMIT`. Record the plan before and after for the heaviest account, read-only on production. Checks pass.
- [ ] 2.2 The preview's three forms, from a tested pure function. Checks pass.
- [ ] 2.3 Time left under 24 hours on the row and on a phone's strip (`deal-text.ts`), shown after hydration. Tests: just over and under 24 hours, under 1 hour, both directions, a muted row. Verify at 320 and 360 px in en, ko and ja. Checks pass.

## 3. Close

- [ ] 3.1 Update `packages/api/docs/notifications.md` (Offer notes) for the status read live and the note marked read, and `docs/chat.md` if a trap is left. State what did not change.
- [ ] 3.2 The `web` build passes.
