# Notifications

Part of `packages/api/AGENTS.md`, which points here.

## Notification groups

`listNotifications` pages heads, not rows: the SQL ranks each group key's rows newest first and only then applies the cursor, so an older row never becomes a head on a later page. `writeNotes` marks a group's unread row read before inserting, so a group's only unread row is its head.

## Cosmo session expiry

`cosmo_session_expiry` keys one group per connect (`expiryGroupKey`), and `cosmo_session.expiry_notified_at` holds the once-per-connect rule, since the unread-group index dedupes only while a notice is unread. Its payload is `{ expiresAt }` only, no nickname or address.
