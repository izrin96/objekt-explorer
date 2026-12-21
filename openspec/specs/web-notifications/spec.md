# web-notifications Specification

## Purpose
In-app notifications on `apps/web`: what a signed-in user is told, how they see and clear it, how open tabs stay current, and the rules that turn new listings into want-list alerts.

## Requirements

### Requirement: Notification bell and popover
A signed-in visitor SHALL see a bell in the frame with a dot while any notification is unread, and none at zero; the bell's label carries the count, and the popover's header shows it as "N new". Activating the bell SHALL open a popover that lists the user's notifications newest first, 20 rows at a time with a control to load more. Each row shows:
- what happened, as a headline with the person it involves in bold;
- for an offer, a trade or a list alert, the objekts it names, as names in monospace;
- for an offer or a trade, its reference (`O-881`, `T-1042`) as a monospace chip, and for a trade its progress as "N of M" beside a bar of M segments;
- where the row leads to something the reader can do, a verb label naming it: Send now on a stall reminder, Review on an offer received or countered, Leave feedback on a completed trade, See matches on a list alert;
- how long ago it happened;
- whether it is unread.

An unread row SHALL carry a dot in the accent colour at its leading edge, a raised background and full-contrast text; a read row's text SHALL be dimmed. It leads with a monochrome tile whose glyph says what happened:
- a transfer verified, a trade completed, an offer accepted, or a wrong copy accepted automatically: a check;
- a stall reminder, a wrong copy coming up for automatic acceptance, or an objekt in the trade that can't be sent right now: a clock;
- a wrong copy sent in a trade: a warning sign;
- an offer or trade cancelled, failed or expired: a cross;
- an offer received, countered, declined or withdrawn, or a wrong copy declined: two arrows;
- a want-list alert: a heart; a reverse-direction alert: a package (see `web-lists`);
- a sanction notice: a shield.

The tiles and badges SHALL use no colour of their own. The only colours in the popover SHALL be the class colour on each objekt, the want and have frames of list alerts, and the accent colour of the unread mark. The unread count in the header SHALL be neutral.

**Objekts in place of the tile.** Where a notification names objekts whose collections the bell has loaded, it SHALL lead with them instead of the tile, in the same slot, so the text column does not move:
- a want-list or reverse-direction alert with one match: that objekt, framed in its want or have colour;
- such an alert with two or three or more matches: the newest two or three objekts as an offset stack, the front one in full and the ones behind it faded, each framed in its colour;
- an offer or trade notification: up to three of the offer's objekts as an offset stack, what the reader gets first and then what they give, with the event's glyph from the list above as a small badge on one corner and the partner's current avatar, small, on the other.

The count in the text SHALL still give the total, which can be higher than three. An offer or trade notification with no loaded objekts, including one written before objekts were stored, SHALL lead with the partner's current avatar, or the first letter of their name when they have none, with the event's glyph as its badge. A list alert with none, and every sanction notice, SHALL keep the tile.

Every offer and trade row SHALL name the partner in its headline as their account is named now, in bold, and show their avatar as it is now: in the lead when the row has no objekts, on the stack's corner when it has.

The glyph SHALL never be the only cue: the headline names the event. The popover SHALL offer Mark all read and, in its header, Notification settings.

**Sections.** The rows SHALL sit under headings, in this order, each shown only when it has a row and none carrying a count:
- Needs you: a trade whose newest notification is a stall reminder or a wrong copy coming up for automatic acceptance, read or not, while the viewer's Trades notifications are on and that notification is under 14 days old (the longest a trade stays open). Those go only to the party who must act, and any later event on the trade replaces them as its newest. An offer SHALL never be listed here, nor a notice that an objekt can't be sent right now, which both parties get;
- Today: anything else from the viewer's current day;
- This week: anything else from the last 7 days;
- Earlier: the rest.

**One row per trade and per conversation.** All of one trade's notifications, read or not, SHALL show as one row, led by the newest. So SHALL all of one conversation's offer notifications. When the row holds more than one, it SHALL say "N updates", and activating that SHALL list up to 10 of the earlier ones under it, newest first, each with its own headline and time, and its objekts when they differ from the row's, without leaving the popover. The row is unread while its newest notification is. List alerts and sanction notices SHALL not be grouped this way.

**Tabs.** Under the header, the popover SHALL offer three tabs:
- All: every notification;
- Trades: offer and trade notifications;
- Lists: want-list and reverse-direction alerts.

All is selected each time the popover opens. Each tab lists its own notifications newest first, 20 rows at a time, filtered by the server. The unread count, the bell's dot and Mark all read SHALL stay account-wide whatever tab is shown. An empty tab SHALL say it has nothing of its kind, SHALL show a dimmed example row of the kind it would list, and SHALL offer a next step: Go to Lists on All, Browse trades on Trades, Make a want list on Lists. When All lists rows and none is unread, it SHALL say "You're all caught up" above them. A request for notifications that names no tab SHALL be treated as All.

**Phones.** Below `sm`, the bell SHALL open the same contents as a full-screen sheet, with the title, the unread count, Mark all read, Notification settings and a close control in its header, then the tabs and the list. Each row SHALL be at least 44 px tall, and a verb label SHALL sit on its own line under the row's text. Closing the sheet SHALL return focus to the bell, and activating a notification SHALL navigate to its target. From `sm` up, it stays a popover 400 px wide. Activating a notification SHALL mark it read and navigate to its target. A signed-out visitor SHALL see no bell.

#### Scenario: Unread count
- **WHEN** a signed-in user has 12 unread notifications
- **THEN** the bell shows a dot, the popover's header reads "12 new", and it lists the newest 20 rows with the 12 unread ones marked

#### Scenario: Open a notification
- **WHEN** the user activates an unread want-list alert in the popover
- **THEN** it is shown as read, the bell's count drops by one, and the browser is at the alert's target

#### Scenario: Mark all read
- **WHEN** the user activates Mark all read
- **THEN** no notification is unread and the bell shows no number

#### Scenario: Signed out
- **WHEN** a visitor without a session loads any page
- **THEN** no bell is rendered, and no notification request or per-user connection is made

#### Scenario: Language follows the viewer
- **WHEN** a want-list alert is created while the user browses in English, and they then switch the site to 한국어
- **THEN** the same notification reads in Korean

#### Scenario: Kinds at a glance
- **WHEN** the popover lists a verified transfer, a reminder and a cancelled offer, written before objekts were stored
- **THEN** each leads with the partner's avatar badged with a check, a clock and a cross, in the same grey, each beside its own headline

#### Scenario: Several matches
- **WHEN** a want-list alert says 5 matches for "Specials I need", and the bell has loaded the newest three collections
- **THEN** it leads with those three as an offset stack framed in the want colour, and the text still says 5

#### Scenario: One match
- **WHEN** a want-list alert names one match
- **THEN** it leads with that single objekt, not a stack

#### Scenario: Offer received
- **WHEN** mina sends the user an offer of JiWoo 110A and Kaede 112A for their SeoYeon 204Z
- **THEN** the user's row leads with JiWoo 110A, Kaede 112A and SeoYeon 204Z stacked with a two-arrows badge and mina's avatar on the stack's corner, reads "mina sent you an offer" with mina in bold, names the three objekts in monospace, shows the chip O-881 and the label Review, and sits under Today, not Needs you

#### Scenario: Partner's avatar
- **WHEN** a trade notification written last week names rin.trades, who has since set a new avatar and has no stored objekts on the row
- **THEN** the row leads with rin.trades' current avatar

#### Scenario: Moderator notice
- **WHEN** the user receives a warning from moderators
- **THEN** it leads with the shield tile, in the same grey as every other tile

#### Scenario: Wrong copy sent
- **WHEN** the giver in T-1042 sends #1207 where the trade asks for #1203
- **THEN** both parties get a notification badged with a warning sign that names the other party, T-1042 and both serials, linking to the trade page

#### Scenario: Wrong copy declined
- **WHEN** the receiver declines that copy
- **THEN** the giver gets a notification badged with two arrows that says it was declined, linking to the trade page

#### Scenario: Trades tab
- **WHEN** the user has a want-list alert, a countered offer and a verified transfer, and selects Trades
- **THEN** only the countered offer and the verified transfer are listed

#### Scenario: Mark all read from a tab
- **WHEN** the user selects Lists and activates Mark all read
- **THEN** every notification on every tab is read, and the bell shows no dot

#### Scenario: Phone sheet
- **WHEN** a signed-in user taps the bell at 390 px
- **THEN** the notifications open full screen with All, Trades and Lists tabs, and the close control returns to the page

#### Scenario: Read and unread
- **WHEN** the popover lists one unread and one read notification
- **THEN** the unread row has the leading dot, the raised background and full-contrast text, and the read row has none of them and dimmed text

#### Scenario: Needs you
- **WHEN** binary.bin has sent their side of T-1042 and the user's stall reminder for it is the trade's newest notification
- **THEN** that row sits under Needs you with the label Send now, read or not

#### Scenario: Leaves Needs you
- **WHEN** the user's transfer for T-1042 is then verified
- **THEN** the trade's row leads with the verified transfer and moves out of Needs you

#### Scenario: Trades notifications off
- **WHEN** the user has a stall reminder for T-1042 and turns Trades notifications off
- **THEN** T-1042's row moves out of Needs you, since no later event on the trade would reach the bell

#### Scenario: One row per trade
- **WHEN** T-89 has three notifications the user has read, and a fourth arrives
- **THEN** the popover shows one unread row for T-89 led by the fourth, saying "3 updates", and activating that lists the three earlier ones under it

#### Scenario: Time sections
- **WHEN** the user has notifications from this morning, three days ago and three weeks ago, none of them a reminder
- **THEN** they sit under Today, This week and Earlier

#### Scenario: Empty Lists tab
- **WHEN** the user has no list alerts and selects Lists
- **THEN** the tab says it has no list alerts, shows a dimmed example alert, and offers Make a want list

#### Scenario: All caught up
- **WHEN** the user has notifications and none is unread
- **THEN** All says "You're all caught up" above them, and the header shows no count

### Requirement: Bell links to its settings
The bell's popover SHALL offer a Notification settings link opening `/account/notifications`.

#### Scenario: Open settings from the bell
- **WHEN** the user opens the bell and activates Notification settings
- **THEN** the URL is `/account/notifications` and the popover is closed

### Requirement: Read state is per account
Read state SHALL be stored on the server per account, so a notification read in one tab or on one device is read everywhere. A user SHALL only ever be able to list or change their own notifications.

#### Scenario: Another device
- **WHEN** the user marks all read on their phone and then focuses a desktop tab that was open the whole time
- **THEN** the desktop bell shows no number without a reload

#### Scenario: Foreign id
- **WHEN** a request asks to mark read a notification id that belongs to another account
- **THEN** nothing changes and the response reveals nothing about that notification

### Requirement: Open tabs stay current
While a signed-in page is open, a new notification or a change in read state SHALL appear in the bell within 5 seconds when the per-user live connection is open. Without the connection, it SHALL appear when the window regains focus or within 60 seconds. The live connection SHALL require a valid session and SHALL refuse a connection whose `Origin` is not the site's own origin. It SHALL only deliver events for the account whose session opened it, and its credentials SHALL expire within 15 minutes unless renewed by a still-valid session. A dropped connection SHALL reconnect with backoff; events missed during a drop of up to 5 minutes SHALL be replayed, and after a longer drop the client SHALL refetch, so nothing missed while disconnected is lost. When the account's sessions are revoked, its open connections SHALL close and the tabs SHALL not reconnect.

#### Scenario: Live arrival
- **WHEN** a want-list alert is created for a user with the site open
- **THEN** the bell's count rises within 5 seconds without user action

#### Scenario: Cross-site page
- **WHEN** a page on another origin tries to open the per-user connection with the user's cookies
- **THEN** the connection is refused and no event is delivered

#### Scenario: No session
- **WHEN** the per-user connection is requested without a valid session
- **THEN** it is refused

#### Scenario: Signed out elsewhere
- **WHEN** the user signs out in another tab and this tab's connection credentials come up for renewal
- **THEN** renewal is refused, the connection closes and no further events are delivered

#### Scenario: Banned
- **WHEN** a moderator bans a user who has two tabs open
- **THEN** both tabs lose their connection within 5 seconds, do not reconnect, and show the signed-out state

### Requirement: Notification settings
The Notifications section of the account page (`/account/notifications`) SHALL have one switch per notification type, each on by default:
- "Someone has what you want";
- "Someone wants what you have";
- Offers;
- Trades.

Each of the two alert switches SHALL say when it alerts (see Which matches alert): for an objekt the user can buy or swap for, and, for a list posted with a list on the other side, a swap only once the user can swap with the other person. A change SHALL save on its own.

A user who had turned either alert off, by picking Off before this change or by its switch, SHALL keep it off. Every other user, including one who had picked Any or Can swap, SHALL have it on, and that earlier pick SHALL no longer change which matches alert.

Turning a type off SHALL stop new notifications of that type. Notifications already created SHALL stay, and SHALL keep the target they were created with.

#### Scenario: Default choice
- **WHEN** a user who has never changed their notification settings opens `/account/notifications`
- **THEN** "Someone has what you want" and "Someone wants what you have" both show a switch that is on, with no Any or Can swap choice

#### Scenario: Earlier opt-out is kept
- **WHEN** a user had turned "Someone has what you want" off before this change
- **THEN** its switch shows off, and no want-list alert is created for them

#### Scenario: Earlier Any or Can swap
- **WHEN** a user had picked Any for "Someone wants what you have" before this change
- **THEN** its switch shows on, and their reverse-direction alerts follow Which matches alert

#### Scenario: Turn off "Someone has what you want"
- **WHEN** the user turns "Someone has what you want" off and a matching objekt is listed afterwards
- **THEN** no new notification is created for it

#### Scenario: Turn off offers
- **WHEN** the user turns Offers off and then receives an offer
- **THEN** no notification is created, and the offer still appears in the conversation and in My trades

#### Scenario: Turn off trades
- **WHEN** the user turns Trades off and a leg of their trade verifies
- **THEN** no notification is created, and the trade page still shows the leg Verified

### Requirement: Want-list alerts
For each of a user's want lists, whether or not it is on Trade, except a post's own list while its side is off Trade (see Alerts leave out a post's lists off Trade), the system SHALL notify the user when an entry for a collection on that want list is newly added to another account's discoverable have list bound to a Cosmo profile, or to such a sale list set to Sell or swap, when the want list is open to swaps, or to such a sale list when the want list is open to buying (see `web-lists` Want list match option and Sale list Open to), as Which matches alert says. Which of another account's lists take part SHALL follow the same rules as For you (see `web-trade-for-you` Account-wide matches): an idle list does not alert, and neither does a hidden, blocking, blocked or trade-blocked account's list. It SHALL also notify when such a list becomes discoverable. The alert SHALL arrive within 10 minutes, including when entries are committed out of order. An entry SHALL still alert when its save commits up to 10 minutes after it began. A stop of the alert job SHALL delay alerts, not drop them: once the job runs again, every entry added in the meantime SHALL alert, each at most once. Losing the cache server SHALL neither skip nor repeat an alert. Alerts SHALL be grouped as one unread notification per want list per day. While that notification is unread, further matches SHALL update its count and the latest objekts instead of creating new ones. A given want list, source list and collection SHALL alert at most once, even if the entry is removed and added again.

No want-list alert SHALL be created while the user has "Someone has what you want" off (see Notification settings).

**Can swap.** The Can swap test applies to a swap match whose want list is in a post with a have list of the user's, or a sale list of the user's set to Sell or swap, that it can swap with. It SHALL be the one For you applies on the page the alert opens: Compare with naming the alert's want list, which compares that list and its linked list (see `web-trade-browse` Matches and Compare with). It passes when one of the other account's posts can swap with that pair: it holds a collection on the alert's want list, and its want list, open to swaps, wants a collection the user still owns on the list linked to that want list (see `web-trade-browse` Matches to the signed-in viewer). The post holding the new match need not be that post.

The alert's target SHALL be For you with Compare with naming that want list (see `web-trade-browse`): `/trade/for-you?match=mutual&list=<want-list-slug>` for a Can swap alert, and `/trade/for-you?match=any&list=<want-list-slug>` for any other. A grouped notification SHALL lead to the target of its latest match. A notification made before the Any or Can swap choice existed SHALL lead to `match=any`, and one made under that choice SHALL keep its target.

No alert SHALL be created for:
- the user's own lists;
- a hidden partner;
- an entry its have or sale list's owner cannot trade, because none of their linked addresses holds it or it is not transferable.

Whether the user already owns a copy of the collection SHALL not matter, as on For you: a want list can ask for another copy.

An entry left out only because its owner cannot trade it yet, or only because it waits on the Can swap test, SHALL be checked again on alert runs for 24 hours after the run that first left it out (for an entry added to a list already on Trade, about 24 hours after it was added), while the job has room to hold it: at most 20,000 entries waiting on ownership and 5,000 waiting on Can swap, beyond which the oldest are dropped and SHALL not alert. It SHALL alert on the first run that finds it passes, and after those 24 hours it SHALL not alert. A For sale match, and a swap match on a list with no such post, SHALL never wait on the Can swap test.

#### Scenario: Objekt arrives after it is listed
- **WHEN** another account adds SeoYeon 204Z to a sale list on Trade, SeoYeon 204Z is on the user's want list "Binary hunt", open to buying, and the objekt reaches that account's linked address 20 minutes later
- **THEN** within 10 minutes of the transfer being indexed, the user has an alert for it, labelled For sale

#### Scenario: Objekt arrives too late
- **WHEN** the objekt reaches the lister's linked address 30 hours after it was added to their sale list
- **THEN** no alert is created for that entry

#### Scenario: New sale listing matches a want list
- **WHEN** the user has "Someone has what you want" on, another account adds SeoYeon 204Z to a sale list set to Sell only and shown on the Market, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to buying
- **THEN** within 10 minutes the user has an unread notification for "Binary hunt" naming that objekt and seller, labelled For sale, linking to `/trade/for-you?match=any&list=<slug>`

#### Scenario: Sale listing under Can swap
- **WHEN** the user had picked Can swap before this change, and the same sale listing matches "Binary hunt"
- **THEN** within 10 minutes the user has the same alert, labelled For sale

#### Scenario: Mutual match
- **WHEN** "Binary hunt" is in a Swap post with have list "spares", another account adds SeoYeon 204Z, which is on "Binary hunt", to a have list on Trade, and that account's want list open to swaps holds a collection the user owns on "spares"
- **THEN** within 10 minutes the user has an unread notification for "Binary hunt", labelled Can swap, linking to `/trade/for-you?match=mutual&list=<slug>`

#### Scenario: One-sided match under Can swap
- **WHEN** "Binary hunt" is in a Swap post with "spares", and another account adds SeoYeon 204Z, which is on "Binary hunt", to a have list on Trade, but wants nothing on the user's have lists
- **THEN** no alert is created for that entry, whether the user had picked Any or Can swap before this change

#### Scenario: Match across the user's posts under Can swap
- **WHEN** "Binary hunt" is linked to have list "spares", and another account adds SeoYeon 204Z (on "Binary hunt") to its post while that post wants only a collection on the user's have list "doubles", which is linked to a different want list
- **THEN** no alert is created for that entry

#### Scenario: Unlinked want list under Can swap
- **WHEN** the user's want list "wishlist", open to swaps, has no link, and another account that wants nothing of the user's adds a collection on "wishlist" to a have list on Trade
- **THEN** within 10 minutes the user has an alert for "wishlist" with no label, linking to `/trade/for-you?match=any&list=<slug>`

#### Scenario: Unlinked want list and a sale listing under Can swap
- **WHEN** the user's want list "wishlist", open to swaps or buying, has no link, and another account adds a collection on "wishlist" to a sale list set to Sell only
- **THEN** within 10 minutes the user has an alert for "wishlist", labelled For sale

#### Scenario: Becomes mutual within 24 hours
- **WHEN** a one-sided swap entry for a want list in a Swap post was left out, and 3 hours later the other account adds to their want list a collection on the user's have list in that post
- **THEN** a later alert run within 10 minutes of that edit alerts for the entry, labelled Can swap

#### Scenario: Becomes mutual after 24 hours
- **WHEN** the same happens 30 hours after the entry was first left out
- **THEN** no alert is created for that entry

#### Scenario: Grouped while unread
- **WHEN** three more matches for "Binary hunt" arrive the same day before the user opens the first notification
- **THEN** the user still has one unread notification for "Binary hunt", and it now counts four matches

#### Scenario: Re-added entry
- **WHEN** the seller removes the matched entry and adds it again
- **THEN** no new alert is created for it

#### Scenario: Already owned
- **WHEN** another account adds SeoYeon 204Z to a sale list on Trade, SeoYeon 204Z is on the user's want list "Binary hunt", open to buying, and the user already owns a copy of it
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming that objekt, labelled For sale, as For you counts the match

#### Scenario: Sale listing and a Trade only want list
- **WHEN** another account adds SeoYeon 204Z to a sale list set to Sell only and shown on the Market, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to swaps only
- **THEN** no alert is created for that entry

#### Scenario: Sell or swap listing and a Trade only want list
- **WHEN** another account adds SeoYeon 204Z to a sale list set to Sell or swap, and SeoYeon 204Z is on the user's want list "Binary hunt", which is open to swaps only and in no post
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming that objekt, with no label, as for a have list

#### Scenario: Have listing and a Buying only want list
- **WHEN** another account adds SeoYeon 204Z to a have list on Trade, and SeoYeon 204Z is on the user's want list "Binary hunt", which is set to Buying only
- **THEN** no alert is created for that entry

#### Scenario: Late commit
- **WHEN** another account's save of SeoYeon 204Z to a matching have list takes 8 minutes to commit, and an alert run passes in the meantime
- **THEN** the user still gets an alert for it, within 10 minutes of the commit

#### Scenario: Alert job down for an hour
- **WHEN** the alert job is stopped for an hour while matching entries are added, and then starts again
- **THEN** every one of those entries alerts as the job catches up, and none alerts twice

#### Scenario: Cache server lost
- **WHEN** the cache server is flushed or recreated between two alert runs
- **THEN** the next run carries on from where the last one stopped: no entry added in between is skipped and none alerts twice

### Requirement: Reverse-direction alerts
Unless the user has "Someone wants what you have" off, the system SHALL notify them when another account adds, to a discoverable want list, a collection that is on one of the user's have lists bound to a Cosmo profile, or on such a sale list set to Sell or swap, when that want list is open to swaps, or on such a sale list when that want list is open to buying (see `web-lists` Want list match option and Sale list Open to), as Which matches alert says. A post's own list SHALL not alert while its side is off Trade (see Alerts leave out a post's lists off Trade). The same grouping, once-only, timing, recheck and exclusion rules as want-list alerts SHALL apply, grouped per the user's list. The match SHALL be judged from the user's list: a sale, labelled Wants to buy, when it is a sale list and the other want list is open to buying; otherwise, when the user's list is in a post with a want list of the user's that it can swap with, the Can swap test SHALL be For you's for the user's list and that want list. The target SHALL be `/trade/for-you?match=mutual&list=<that-list-slug>` for a Can swap alert, and `/trade/for-you?match=any&list=<that-list-slug>` for any other.

#### Scenario: Can swap by default
- **WHEN** a user has never changed the setting, their have list "spares" is in a Swap post with want list "binary hunt", and someone adds to a want list open to swaps a collection on "spares" while that person has on a have list on Trade a collection on "binary hunt"
- **THEN** the user gets a reverse-direction alert for "spares", labelled Can swap

#### Scenario: Off by default
- **WHEN** a user has never changed the setting, "spares" is in that Swap post, and someone wants a collection on "spares" but has nothing the user wants
- **THEN** no notification is created, since a one-sided swap on a posted list waits on the Can swap test

#### Scenario: Off
- **WHEN** the user has the setting off and someone wants a collection on their have list
- **THEN** no notification is created

#### Scenario: Trade only want list and the user's sale list
- **WHEN** another account adds to a want list open to swaps only a collection that is only on the user's sale list set to Sell only
- **THEN** no alert is created

#### Scenario: Buying only want list and the user's have list
- **WHEN** another account adds to a want list set to Buying only a collection that is only on the user's have list
- **THEN** no alert is created

#### Scenario: Opening the alert
- **WHEN** the user opens a reverse-direction alert for have list "spares" labelled Can swap
- **THEN** the browser is at `/trade/for-you?match=mutual&list=spares`

#### Scenario: Unlinked have list under Can swap
- **WHEN** the user's have list "extras" has no link, and someone who has nothing the user wants adds to a want list open to swaps a collection on "extras"
- **THEN** the user gets a reverse-direction alert for "extras" with no label, linking to `/trade/for-you?match=any&list=extras`

#### Scenario: Unlinked sale list and a buyer under Can swap
- **WHEN** the user has never changed the setting, their sale list "for sale", set to Sell only, has no link, and someone adds to a want list open to buying a collection on "for sale"
- **THEN** the user gets a reverse-direction alert for "for sale", labelled Wants to buy, linking to `/trade/for-you?match=any&list=for-sale`

### Requirement: Retention
Read notifications SHALL be removed 90 days after they were created. Unread notifications SHALL be kept.

#### Scenario: Old read notification
- **WHEN** a notification was read and created more than 90 days ago
- **THEN** it no longer appears in the popover

### Requirement: Sanction notices
A warn, chat mute or trade block SHALL create a notification for the sanctioned user, with the action, the reason and the end date if any. A ban SHALL not, because the account is signed out. A sanction notification SHALL not be grouped with others.

When a moderator revokes an active chat mute or trade block, the user SHALL get a notification that it was lifted: "You can send messages again" for a chat mute, "Your lists show on Market and Trade again" for a trade block. It SHALL not show the revoke reason, which is for the audit log only, and SHALL not use the warning colour. Revoking a ban SHALL create none, and neither SHALL a chat mute that ends at its end date.

#### Scenario: Warned
- **WHEN** a moderator warns a user with reason "asking traders to send first"
- **THEN** the user's bell shows a warning with that reason

#### Scenario: Mute lifted
- **WHEN** a moderator revokes the user's 7-day chat mute after 2 days, with revoke reason "appeal accepted"
- **THEN** the user's bell shows a new unread row from moderators reading "You can send messages again", without "appeal accepted", and the mute notice stays below it

#### Scenario: Trade block lifted
- **WHEN** a moderator revokes the user's trade block
- **THEN** the user's bell shows "Your lists show on Market and Trade again"

#### Scenario: Mute runs out
- **WHEN** the user's 1-day chat mute reaches its end date
- **THEN** no notification is created

#### Scenario: Ban revoked
- **WHEN** a moderator revokes a ban
- **THEN** no notification is created

### Requirement: No alerts across blocks
Want-list alerts SHALL not be created between two accounts when either has blocked the other, or about lists of an account under an active trade block.

#### Scenario: Blocked lister
- **WHEN** an account the user blocked lists a collection on the user's want list
- **THEN** no alert is created

### Requirement: Offer notifications
A user SHALL be notified when an offer:
- is received;
- is countered;
- they sent is accepted or declined;
- sent to them is withdrawn;
- expires;
- either way is cancelled, with the reason.

Notifications for one conversation SHALL show as a single row, read or not (see Notification bell and popover). Opening one SHALL go to the conversation, or to the trade page once the offer is accepted.

#### Scenario: Countered
- **WHEN** rin.trades counters the user's offer
- **THEN** the bell shows "rin.trades countered your offer" with the chip O-881, which opens the conversation

#### Scenario: Expired
- **WHEN** an offer the user sent goes unanswered for 7 days
- **THEN** both parties are notified that it expired

### Requirement: Trade notifications
Each party SHALL be notified when, in one of their trades:
- a leg verifies;
- the trade completes, with a prompt to leave feedback;
- the trade is cancelled or fails, with the reason;
- a stall reminder is due;
- the other party asks to cancel it (see `web-verified-trades` Ask to cancel);
- the other party declines their request to cancel it.

Withdrawing a request to cancel SHALL notify nobody.

For a wrong copy (see `web-verified-trades` Wrong copy sent):
- its notification SHALL say when it counts as accepted;
- the receiver SHALL be reminded once, 24 hours before, while it is still pending, with the stall reminder's clock;
- both parties SHALL be notified when it is accepted automatically, with the check of a verified transfer.

Notifications for one trade SHALL show as a single row, read or not (see Notification bell and popover), and opening one SHALL go to the trade page.

#### Scenario: Leg verified
- **WHEN** binary.bin's transfer of HyeRin 301Z #1203 to the user is verified
- **THEN** the bell shows "binary.bin's transfer is verified" with the chip T-1042 and "1 of 2", which opens the trade page

#### Scenario: Asked to cancel
- **WHEN** binary.bin asks to cancel T-1042
- **THEN** the user's bell shows "binary.bin asked to cancel" with the chip T-1042, which opens the trade page

#### Scenario: Cancelled by agreement
- **WHEN** the user accepts binary.bin's request to cancel T-1042
- **THEN** binary.bin's bell shows that T-1042 was cancelled by agreement

#### Scenario: Request declined
- **WHEN** the user declines binary.bin's request to cancel T-1042
- **THEN** binary.bin's bell shows that the user declined, and that the trade carries on

#### Scenario: Wrong copy due
- **WHEN** a wrong copy on T-1042 has 24 hours left and the receiver hasn't answered
- **THEN** the receiver's bell shows a reminder that it counts as accepted tomorrow unless they decline, which opens the trade page

#### Scenario: Accepted automatically
- **WHEN** that copy's deadline passes
- **THEN** both parties' bells show that #1207 was accepted in place of #1203 on T-1042

### Requirement: Alerts from rules
A want list's rules SHALL alert like its objekts, under the same rules for which matches alert, grouping and exclusions: a new listing of an objekt a rule wants alerts the rule's owner, and an objekt a rule newly wants alerts the owners of matching have and sale lists who have that alert on. A rule's objekts changing as the owner's holdings change SHALL NOT alert a want list, source list and collection that already alerted.

#### Scenario: Listing matches a rule
- **WHEN** rin.trades lists Lynn CC366 on a sale list on Trade, and the user's want list "binary hunt", open to swaps or buying, wants it only through the rule CC366, any member
- **THEN** the user gets the want-list alert for "binary hunt" naming Lynn CC366, labelled For sale, as for an objekt added by hand

#### Scenario: Wanted again after a trade
- **WHEN** the user sends Lynn CC366 away, so the rule wants it again, and spares, which already alerted for it, still lists it
- **THEN** no second alert is created for spares and Lynn CC366

### Requirement: Want-list alerts skip hidden posts
No want-list alert SHALL be created for an entry on a list of a post the user has hidden (see `web-trade-for-you` Hide a post) when the entry was there before the hide, in either direction: a hidden post's have or sale list holding what the user wants, or its want list holding what the user has. A list paired into a hidden post after the hide SHALL count as a list of it. An entry on a list that is also in a post the user did not hide SHALL alert through that post. An entry added after the hide that brings the post back (see `web-trade-for-you` A hidden post comes back) SHALL alert as an entry on any post does.

#### Scenario: Entry on a hidden post
- **WHEN** rin.trades adds SeoYeon 204Z, which is on the user's want list, to a post's have list before holding it, the user then hides that post, and rin.trades receives SeoYeon 204Z an hour later
- **THEN** no alert is created for it, and the post stays hidden

#### Scenario: Entry on another post of the same person
- **WHEN** rin.trades adds SeoYeon 204Z to the have list of a post the user did not hide
- **THEN** the user is alerted as usual

#### Scenario: Entry that brings the post back
- **WHEN** the user hid rin.trades's post, has "Someone has what you want" on, and rin.trades then adds Nien 205Z, which rin.trades holds, to that post's sale list, while Nien 205Z is on the user's want list, open to buying
- **THEN** the post is unhidden and the user gets a want-list alert for Nien 205Z, labelled For sale

#### Scenario: Entry on a list paired into a hidden post
- **WHEN** rin.trades adds SeoYeon 204Z, which is on the user's want list, to "Binary dupes" before holding it, the user hides rin.trades's Buy post "Looking for", rin.trades pairs "Looking for" with "Binary dupes", and then receives SeoYeon 204Z
- **THEN** no alert is created for it, and the post "Binary dupes · Looking for" stays hidden

#### Scenario: Entry on a list also in a post the user did not hide
- **WHEN** rin.trades's have list "Binary dupes" is in two posts, the user hid the first, and rin.trades then receives SeoYeon 204Z, which was already on "Binary dupes" and is on the user's want list
- **THEN** the user is alerted as usual, and the first post stays hidden

### Requirement: Cosmo connection expiry notices
When a live Cosmo session (see `web-cosmo-session`) has fewer than 14 days left, its owner SHALL get one notification that their Cosmo connection expires in N whole days, counted from the notice's creation. It SHALL be sent at most once per session per connect: a renew or reconnect SHALL allow one more before the new expiry, and a renew SHALL mark the unread one read. A session that ends first SHALL get none.

#### Scenario: Fourteen days out
- **WHEN** rin.t's session, connected by rin.trades, comes within 14 days of its expiry
- **THEN** within 10 minutes rin.trades's bell shows one unread row reading "Your Cosmo connection expires in 13 days. Renew it to keep sharing." with a Renew label, and it does not name rin.t

#### Scenario: Only once
- **WHEN** the worker runs again the next day and rin.t has not been renewed
- **THEN** no second notification is created for rin.t

#### Scenario: Renewed, then near the end again
- **WHEN** rin.trades renews rin.t while its notice is unread, and 166 days later rin.t comes within 14 days of its new expiry
- **THEN** the first notice is marked read at the renew, and a second notice is created for the new expiry

#### Scenario: Several accounts
- **WHEN** rin.trades's sessions rin.t and rin.second both come within 14 days of their expiry
- **THEN** rin.trades gets two notices, one per session

#### Scenario: Signed out first
- **WHEN** rin.t is signed out at Cosmo 20 days before its expiry and never reconnected
- **THEN** no expiry notice is created for it

### Requirement: Expiry notice in the bell
The expiry notice SHALL name no Cosmo nickname or address, and SHALL have its own wording for 1 day and for today. It SHALL lead with the clock tile, carry the verb label Renew, show under All only, and never be grouped with others. Activating it SHALL mark it read and open `/account/collection-data`. It SHALL have no setting in Notifications, as sanction notices have none.

#### Scenario: Open the notice
- **WHEN** rin.trades activates the notice
- **THEN** it is marked read and the URL is `/account/collection-data`, where rin.t's row offers Renew

#### Scenario: Not in the Trades tab
- **WHEN** rin.trades opens the Trades or Lists tab of the bell
- **THEN** the expiry notice is not listed there, and All lists it

### Requirement: Alerts leave out a post's lists off Trade

No want-list alert and no reverse-direction alert SHALL be created for a post's own list (see `web-lists` A post's own lists) while its side is not on Trade: a post not yet posted, or a post taken off Trade. This holds whatever the match's reason. While off, such a list SHALL also give the other side of its post no link, so a list that post follows alerts as a list with no link (see Want-list alerts and Reverse-direction alerts).

#### Scenario: Want side of a post taken off Trade

- **WHEN** the user took `#P-017` off Trade while its Wants held SeoYeon 204Z, and rin.trades then adds SeoYeon 204Z, which rin.trades holds, to a have list on Trade
- **THEN** no alert is created for `#P-017`

#### Scenario: Have side of a post taken off Trade

- **WHEN** the user took `#P-017` off Trade while its Has held Nien 205Z, and rin.trades then adds Nien 205Z to a want list on Trade open to swaps
- **THEN** no "Someone wants what you have" alert is created for `#P-017`

#### Scenario: A post not yet posted

- **WHEN** the user added SeoYeon 204Z to Wants on New post and left without posting, and rin.trades then lists SeoYeon 204Z on a have list on Trade
- **THEN** no alert is created

#### Scenario: A list on Lists off Trade

- **WHEN** the user has "Someone has what you want" on, their want list "bulk buys", in no post, holds SeoYeon 204Z, and rin.trades lists SeoYeon 204Z on a have list on Trade
- **THEN** the user gets the alert for "bulk buys", as before

#### Scenario: A list a post follows

- **WHEN** the user has "Someone has what you want" on, takes off Trade a post whose Wants follows want list "binary hunt" and whose Has is its own, and rin.trades then lists a collection on "binary hunt" on a have list on Trade
- **THEN** the user gets the alert for "binary hunt", with no label, linking to `match=any`, as for any list off Trade

#### Scenario: A post made before posts had their own lists

- **WHEN** the user has "Someone has what you want" on, takes off Trade their Swap post holding have list "spares" and want list "binary hunt", open to buying, and rin.trades lists a collection on "binary hunt" on a sale list on Trade
- **THEN** the user gets the alert for "binary hunt", labelled For sale

#### Scenario: An idle post

- **WHEN** the user has "Someone has what you want" on, `#P-017` is on Trade but idle, its Wants open to buying, and rin.trades lists SeoYeon 204Z, which is on its Wants, on a sale list on Trade
- **THEN** the user gets the alert for `#P-017`, labelled For sale

#### Scenario: A followed list whose post partner went quiet

- **WHEN** the user has "Someone wants what you have" on, takes off Trade `#P-009`, whose Has follows have list "spares" and whose Wants is its own, and someone who has nothing the user wants adds a collection on "spares" to a want list open to swaps
- **THEN** the user gets the alert for "spares", with no label, since "spares" no longer has a link that takes part

#### Scenario: A followed want list whose post partner went quiet

- **WHEN** the user has "Someone has what you want" on, takes off Trade `#P-011`, whose Wants follows want list "binary hunt", open to swaps, and whose Has is its own, and rin.trades, who wants nothing of the user's, lists a collection on "binary hunt" on a have list on Trade
- **THEN** the user gets the alert for "binary hunt", with no label and linking to `/trade/for-you?match=any&list=<slug>`, since "binary hunt" no longer has a link that takes part

### Requirement: A post's lists back on Trade

When a post's own list goes back on Trade, it SHALL alert as Want-list alerts and Reverse-direction alerts say for entries other accounts add from then on. An entry added while it was off SHALL NOT alert for it, except one the alert job read in the 24 hours before the return or had not yet read, and one on another account's list that goes on Trade later. But a want list, source list and collection that alerted either person in an earlier run, as Post again can, SHALL NOT alert again.

#### Scenario: A new listing after Post again

- **WHEN** the user has "Someone has what you want" on, posts `#P-017` again, its Wants holding SeoYeon 204Z and open to buying, and rin.trades then lists SeoYeon 204Z on a sale list on Trade that has never held it
- **THEN** within 10 minutes the user has an alert for `#P-017`, labelled For sale

#### Scenario: A listing from while it was off

- **WHEN** the user has "Someone has what you want" on, rin.trades listed SeoYeon 204Z on a sale list on Trade three days before the user posts `#P-017` again, its Wants open to buying, and that sale list stays on Trade
- **THEN** no alert is created for that listing

#### Scenario: The other list comes back on Trade

- **WHEN** after that, posting `#P-017` again alerted rin.trades that `#P-017` wants SeoYeon 204Z from that sale list, and rin.trades then takes the post holding that sale list off Trade and posts it again
- **THEN** the alert job reads that sale list's entries again and alerts the user only for a pair that has alerted neither of them; SeoYeon 204Z already alerted rin.trades, so no alert is created for `#P-017` naming it, and For you still counts it in rin.trades's row

#### Scenario: At most one notification a day

- **WHEN** the user has "Someone has what you want" on, 40 sale listings matching `#P-017`'s Wants, open to buying, were added over the week it was off Trade, and the user posts it again
- **THEN** every alert the exceptions let through that day joins one unread notification for `#P-017`, labelled For sale, and no listing alerts twice

### Requirement: Alerts sent before a list went quiet

A notification already sent for a post's list SHALL stay as it is, read or unread, after the list's side leaves Trade or the post is deleted. Its See matches SHALL open what A list alert opens the other person's post says; where that is For you and the list is no longer a Compare with choice, For you SHALL compare all of the user's lists that take part, with no error.

#### Scenario: Opening an earlier alert

- **WHEN** the user takes `#P-017` off Trade, then opens an earlier alert for `#P-017` made under Can swap, whose matches came from two posts
- **THEN** For you opens with Can swap on and Compare with on All my lists, and the alert stays in the bell

#### Scenario: After Delete post

- **WHEN** the user deletes `#P-017`, then opens an earlier alert for it made under Any, whose matches came from two posts
- **THEN** For you opens on Any with Compare with on All my lists

### Requirement: Which matches alert

A want-list or reverse-direction alert SHALL be judged from the user's list the alert is for:
- A sale: the offer side is a sale list and the want list is open to buying. It SHALL not wait on the Can swap test, and is labelled For sale, or Wants to buy on a reverse-direction alert.
- Otherwise, when the user's list is in a post with a list of the user's that it can swap with: only once the Can swap test passes, labelled Can swap.
- Otherwise it SHALL alert with no label.

#### Scenario: Buying only want list and a sale listing

- **WHEN** the user has never changed their notification settings, their want list "bulk buys", set to Buying only, holds EunSung 501Z, and rin.trades adds EunSung 501Z, which rin.trades holds, to a sale list set to Sell only on Trade
- **THEN** within 10 minutes the user has an alert for "bulk buys" labelled For sale, linking to `/trade/for-you?match=any&list=bulk-buys`

#### Scenario: A Sell only list and a buyer

- **WHEN** the user's sale list "for sale", set to Sell only, holds Nien 205Z, of which the user owns a copy, and sodalove adds Nien 205Z to a want list on Trade open to buying
- **THEN** within 10 minutes the user has a "Someone wants what you have" alert for "for sale" labelled Wants to buy

#### Scenario: A sale does not wait on Can swap

- **WHEN** the user's want list "binary hunt", open to swaps or buying, is in a Swap post with have list "spares", and rin.trades, who wants nothing on "spares", adds SeoYeon 204Z, which is on "binary hunt" and which rin.trades holds, to a sale list set to Sell or swap
- **THEN** the run that reads the entry alerts for "binary hunt", labelled For sale, and nothing waits to be checked again

#### Scenario: A one-sided swap on a posted list

- **WHEN** "binary hunt", open to swaps only, is in a Swap post with "spares", and rin.trades, who wants nothing on "spares", adds SeoYeon 204Z to a have list on Trade
- **THEN** no alert is created for that entry until the Can swap test passes (see Want-list alerts)

#### Scenario: A watch list

- **WHEN** the user's want list "wishlist", open to swaps, is in no post, and rin.trades, who wants nothing of the user's, adds a collection on "wishlist" to a have list on Trade
- **THEN** within 10 minutes the user has an alert for "wishlist" with no label, linking to `/trade/for-you?match=any&list=wishlist`

#### Scenario: Earlier Any no longer matters

- **WHEN** the user had picked Any before this change, and the one-sided swap on a posted list above happens
- **THEN** no alert is created for that entry, as for a user who never chose

### Requirement: Alert reasons in the bell

A want-list or reverse-direction alert SHALL show the label of its latest match beside its objekts: For sale on a want-list alert's sale match, Wants to buy on a reverse-direction alert's sale match, Can swap, or none. A notification made before labels existed SHALL show none. See matches SHALL open what A list alert opens the other person's post says.

#### Scenario: A sale alert

- **WHEN** the user opens the bell and a want-list alert for "bulk buys" names one match from a sale list
- **THEN** its row shows For sale beside the objekt, and activating it opens the seller's post

#### Scenario: A buyer alert

- **WHEN** the user opens the bell and a reverse-direction alert for sale list "for sale" names one match from a want list open to buying
- **THEN** its row shows Wants to buy beside the objekt, not For sale, and activating it opens the buyer's post

#### Scenario: A Can swap alert

- **WHEN** the one match of an alert for "binary hunt" passed the Can swap test
- **THEN** the row shows Can swap, and activating it opens the other person's post

#### Scenario: The latest match leads

- **WHEN** an unread alert for "binary hunt" counted a Can swap match from rin.trades this morning, and a For sale match for it from sodalove arrives in the afternoon
- **THEN** the user has one notification for "binary hunt" counting two matches, showing For sale and opening `/trade/for-you?match=any&list=binary-hunt`

#### Scenario: An alert from before

- **WHEN** the user opens an alert made under Can swap before this change
- **THEN** its row shows no label, and activating it opens `/trade/for-you?match=mutual&list=<slug>`

#### Scenario: Labels follow the language

- **WHEN** the user switches the site to 한국어 and opens the bell
- **THEN** the labels read 판매 중, 구매 희망 and 교환 가능

### Requirement: A list alert opens the other person's post

A want-list or reverse-direction alert whose every match came from one post of one other account SHALL open that post's page (see `web-trade-person-pages` Post page), not the For you target that Want-list alerts and Reverse-direction alerts give, while the post is on Trade and not idle and its owner is not hidden, blocking, blocked or trade-blocked. Otherwise, and for an alert made before this, it SHALL open that For you target. The label SHALL stay See matches.

#### Scenario: Someone has what you want, from one post

- **WHEN** the user's want list "binary hunt" holds SeoYeon 204Z, and rin.trades lists SeoYeon 204Z on the Has of their post `#P-017`, on Trade
- **THEN** the user's alert for "binary hunt" shows See matches, and activating it opens `/trade/@rin.trades/<#P-017's slug>` with only `#P-017` shown, outlined, and SeoYeon 204Z ringed

#### Scenario: Someone wants what you have, from one post

- **WHEN** the user's have list "spares" holds Nien 205Z, and sodalove adds Nien 205Z to the Wants of their post `#P-004`, on Trade
- **THEN** activating the user's "Someone wants what you have" alert for "spares" opens sodalove's `#P-004` page

#### Scenario: More matches from the same post

- **WHEN** the unread alert for "binary hunt" opens `#P-017`, and rin.trades adds two more collections on "binary hunt" to `#P-017`'s Has later that day
- **THEN** the one notification counts 3 matches and still opens `#P-017`

#### Scenario: Matches from two people

- **WHEN** the unread alert for "binary hunt" opens `#P-017`, and sodalove then lists a collection on "binary hunt" the same day
- **THEN** the notification counts 2 matches and opens `/trade/for-you?match=any&list=binary-hunt`

#### Scenario: Two posts of one person

- **WHEN** the matches of the alert for "binary hunt" came from rin.trades's `#P-017` and `#P-018`
- **THEN** activating it opens For you with Compare with naming "binary hunt", not either post

#### Scenario: A Can swap alert from one post

- **WHEN** the alert for "binary hunt" is labelled Can swap and its one match came from `#P-017`
- **THEN** the row still shows Can swap, and activating it opens `#P-017`'s page

#### Scenario: Post since taken off Trade

- **WHEN** the alert for "binary hunt" came from `#P-017`, and rin.trades then takes `#P-017` off Trade or deletes it
- **THEN** activating the alert opens `/trade/for-you?match=any&list=binary-hunt`, the target it was made with

#### Scenario: Post since gone idle

- **WHEN** the alert came from `#P-017`, and 30 days pass with no bump or change to it
- **THEN** activating the alert opens For you, as Browse no longer lists `#P-017`

#### Scenario: Blocked or hidden since

- **WHEN** the alert came from `#P-017`, and the user then blocks rin.trades, is blocked by them, or hides them
- **THEN** activating the alert opens For you, and no page of rin.trades is opened

#### Scenario: A post the user hid

- **WHEN** the alert came from `#P-017`, and the user then hides `#P-017` only
- **THEN** activating the alert opens `#P-017`'s page, whose menu offers Unhide post

#### Scenario: An alert from before

- **WHEN** the user activates an alert made before this change, whose one match came from `#P-017`
- **THEN** it opens the For you target it was made with

### Requirement: Alert post links stay current

The post a list alert opens SHALL be found by the post itself, not by the address it had when the alert was made: after its owner changes their Cosmo nickname or default profile, or edits the post so another of their lists leads it, the alert SHALL open the post at its current address.

#### Scenario: A new nickname

- **WHEN** the alert for "binary hunt" came from `#P-017`, and rin.trades then changes their Cosmo nickname to rin.k
- **THEN** activating the alert opens `/trade/@rin.k/<#P-017's slug>`, with no redirect

#### Scenario: Another list leads the post

- **WHEN** the alert came from `#P-017`, and rin.trades then edits `#P-017` so another of their lists holds its Has
- **THEN** activating the alert opens `#P-017` at the slug of the list that now leads it
