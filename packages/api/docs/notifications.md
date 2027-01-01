# Notifications

Part of `packages/api/AGENTS.md`, which points here.

## Notification groups

`listNotifications` pages heads, not rows: the SQL ranks each group key's rows newest first and only then applies the cursor, so an older row never becomes a head on a later page. `writeNotes` marks a group's unread row read before inserting, so a group's only unread row is its head.

## List alerts

`want_match` and `have_wanted` are each one On / Off switch. The worker (`apps/worker/src/job/want-alerts/`) alerts a sale match (`saleMatchesWantSql`) at once with reason `sale`. A swap match asks Can swap (`mutualPartnerIds`) only when the recipient's list has a swap pair in a post, with reason `swap` once it passes; otherwise it alerts at once with no reason. Each `latest` match may carry `reason`, while the payload's `match` stays the link (`mutual` when the leading match is a Can swap one, `any` otherwise). `notification_pref.match` is unread: `prefs` returns `match` as `ALERT_MATCH_DEFAULT` and `setAlertMatch` writes only `enabled`, both kept for one release so a settings tab opened before the switches still works.

A want of one version alerts only for a copy of that version, and waits while the copy has none yet (`apps/worker/docs/want-alerts.md`, Want alerts).

A list has at most one unread alert, and `alertStep` (`lib/notification-group.ts`) decides what a run's matches do to it:

- **join:** an unread alert, from any day, takes the matches; older unread ones of the list are marked read.
- **new:** nothing unread, and the list has not alerted in the current UTC day.
- **return:** read, already alerted today, and one of the matches is a Can swap match: the same row turns unread.
- **quiet:** as return, with no Can swap match: the row stays read, and the payload's `sinceRead` counts what joined since.

`created_at` means "last alerted": it orders the bell and answers "already alerted today". A quiet update must not move it, or a read row would jump to the top of the bell with nothing new to mark it. The group key keeps the day the row was made, so the worker finds a list's rows by `groupPrefix`, not by the whole key.

`mergePayload` settles which match leads when the row is stored, since `latest` keeps only three: Can swap matches first on an unread alert, the new ones in front on a quiet update.

A payload's `post` names the one `trade_post` its matches came from: a number for one post, `null` for several, absent before this field (`onePost`, `mergePayload`). `listNotifications` resolves a number to `postPage` (`{ handle, slug }`, never stored) through `postsCteFor` and `feedWhere`, picking the side by the alert's type (`alertPostSources`), so the bell opens what the post page shows; a post that resolves to nothing leaves the row opening For you.

## Offer notes

A cancelled offer's payload may carry `gone`: for each person whose objekts ended the offer, the reader's own first, the first objekt in the offer's order and how many `more`. `offerNotes` builds it from the items the cancel marked (`docs/offers.md`, What ended a cancelled offer), with the serial as it was shown then. It is absent on older rows and when nobody can be named; both read the general reason. `listNotifications` loads the collections of `gone` too, since its objekt need not be among the three in `objekts`.

`listNotifications` reads whether each offer on the page can still be answered and returns it as `open` (`openOffers`). It is never stored, and a row without it keeps Review, so a tab and a server of different releases work together. Answering an offer notifies only the other party, so accept, decline and counter also mark the answerer's unread note of that conversation read, in the same transaction (`markAnsweredNoteRead`).

## Trade notes

A `leg_verified` payload's `sender` says whose transfer verified, from the reader's side. `finishSettle` gets the givers from the verifier (the legs it recorded) and from Accept (the copy's giver), never a copy accepted automatically, which has its own note. It is absent when one settle verified transfers of both, and on older rows; both read the neutral text.

A `reminder` payload's `agreePayment` is set when the reader is paid money in that trade, and tells them to agree on payment before they send. Older rows have none and read the plain text.

A copy named in a payload (`copy.asked`, `copy.sent`, `away.asked`) carries `reprint: true` when it was marked as a reprint at the time the note was written (`shownCopies`). It is absent on an original and on older rows.

## Cosmo session expiry

`cosmo_session_expiry` keys one group per connect (`expiryGroupKey`), and `cosmo_session.expiry_notified_at` holds the once-per-connect rule, since the unread-group index dedupes only while a notice is unread. Its payload is `{ expiresAt }` only, no nickname or address.
