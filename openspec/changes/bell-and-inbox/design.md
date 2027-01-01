# Design

## Context

The bell shows one row per conversation, led by its newest notification (`writeNotes`, `listNotifications`). Answering an offer notifies only the other person, so the answerer's own row keeps saying "sent you an offer" and keeps Review. An offer that is withdrawn, cancelled or expires does notify both, and its row already changes.

## Goals / Non-Goals

**Goals:** a button or a number in the bell and the Inbox means there is something to do.

**Non-Goals:** see proposal.md.

## Decisions

- **Review reads the offer's status when the bell lists, never stored.** `listNotifications` already loads names and post pages live. It adds one read by primary key for the offers on the page and returns `open` on each offer row. Storing it in the payload would need a write at every end of an offer. A row without the field keeps Review, so a tab and a server of different releases work together.
- **Answering marks the note read inside the same transaction**, through a helper beside `writeNotes` that updates the unread row of that conversation's group. The answerer's tabs are told with `publishNotify` only when a row changed.
- **Tab counts are their own read, `notifications.unreadTabs`,** asked for only while the bell is open. Changing `unreadCount` from a number would break open tabs, and putting the counts in the list would lose them on each change of tab. Its key joins `notificationKeys`, so it refreshes with the rest.
- **The objekt line leaves out the one the headline names.** With one match only the label is left on that line, or no line at all.
- **24 hours is when time left appears.** Of 422 open offers, 19 were that close to their end, so the mark stays rare. Every row showing days would add noise to all of them.
- **The offer card rounds its hours up too** (`expiresLabel`). It rounded to the nearest hour, so at 2 hours 20 minutes it said 2 hours under a strip that says 3. Under an hour it keeps its minutes.
- **On a phone's strip the time replaces the status.** Number, status, time and button do not fit at 360 px, and the button already tells the two sides apart.
- **An ended offer's preview reuses the card's status words** (`offerStatusText`), so there is one new message for previews, not seven.

## Risks / Trade-offs

- [The Inbox statement gains a join] → it goes after the `LIMIT`, by primary key, so at most one lookup a row. Compare `EXPLAIN (ANALYZE, BUFFERS)` before and after on production, for the heaviest account.
- [A time left rendered on the server differs in the browser] → show it after hydration, as the strip's second line does.
- [Tab counts arrive a moment after the bell opens] → the tabs are aligned to the start, so only their own labels widen.
- [Korean and Japanese texts] → written by an agent, added to the list for a native reader.

## After the deploy

- Look at the bell and the Inbox on the owner's account, without opening an unread row.
- After a week, count again the rows with Review that are unread on closed offers and newer than the deploy. It should be close to none.
