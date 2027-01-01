# web-notifications Specification

## Purpose
In-app notifications on `apps/web`: what a signed-in user is told, how they see and clear it, how open tabs stay current, and the rules that turn new listings into want-list alerts.

## Requirements

### Requirement: Notification bell and popover
A signed-in visitor SHALL see a bell in the frame with a dot while any notification is unread, and none at zero; the bell's label carries the count, and the popover's header shows it as "N new". Activating the bell SHALL open a popover that lists the user's notifications newest first, a list alert by when it was last unread and updated (see Quiet matches update a read alert), 20 rows at a time with a control to load more. Each row shows:
- what happened, as a headline with the person it involves in bold;
- for an offer or a trade, the objekts it names, and for a list alert, the ones its headline does not already name;
- for an offer or a trade, its reference (`O-881`, `T-1042`) as a monospace chip, and for a trade its progress as "N of M" beside a bar of M segments;
- where the row leads to something the reader can do, a verb label naming it: Send now on a stall reminder (Open trade when the reader is paid money in that trade), Review on an offer received or countered while that offer is still open, Leave feedback on a completed trade. A list alert SHALL carry no verb label, since the whole row opens its matches;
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
- such an alert with two or more matches: the objekts of up to three of them as an offset stack, newest first, with any Can swap ones ahead while it is unread, the leading match's (see A Can swap match leads an unread alert) in full at the front and the ones behind it faded, each framed in its colour;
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

All is selected each time the popover opens. Each tab lists its own notifications newest first, 20 rows at a time, filtered by the server. The unread count, the bell's dot and Mark all read SHALL stay account-wide whatever tab is shown. Beside its name, Trades and Lists SHALL each show how many of their own notifications are unread, and no number at zero; All SHALL show none, since the header gives the total. The numbers SHALL change when the bell's count does. An empty tab SHALL say it has nothing of its kind, SHALL show a dimmed example row of the kind it would list, and SHALL offer a next step: Go to Lists on All, Browse trades on Trades, Make a want list on Lists. When All lists rows and none is unread, it SHALL say "You're all caught up" above them. A request for notifications that names no tab SHALL be treated as All.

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
- **THEN** the user's row leads with JiWoo 110A, Kaede 112A and SeoYeon 204Z stacked with a two-arrows badge and mina's avatar on the stack's corner, reads "mina sent you an offer" with mina in bold, names the three objekts, shows the chip O-881 and the label Review, and sits under Today, not Needs you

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

#### Scenario: Needs you, for a seller
- **WHEN** the user is paid money in T-1042 and their stall reminder for it is the trade's newest notification
- **THEN** that row sits under Needs you with the label Open trade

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

#### Scenario: Offer already answered
- **WHEN** the user declined mina's offer O-881 and opens the bell
- **THEN** the row "mina sent you an offer" is read and shows no Review, and activating it still opens the conversation

#### Scenario: Unread on each tab
- **WHEN** 8 of the user's unread notifications are about offers and trades, 22 are list alerts and none is anything else
- **THEN** the header reads "30 new", Trades shows 8, Lists shows 22 and All shows no number

#### Scenario: A tab with nothing unread
- **WHEN** the user has read every list alert
- **THEN** Lists shows no number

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

Each of the two alert switches SHALL say when it alerts (see Which matches alert): for an objekt the user can buy or swap for, and, for a list posted with a list on the other side, a swap only once the user can swap with the other person. Each SHALL also say that a list alerts once a day, and again when the user can swap. A change SHALL save on its own.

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
For each of a user's want lists, whether or not it is on Trade, except a post's own list while its side is off Trade (see Alerts leave out a post's lists off Trade), the system SHALL notify the user when an entry for a collection on that want list is newly added to another account's discoverable have list bound to a Cosmo profile, or to such a sale list set to Sell or swap, when the want list is open to swaps, or to such a sale list when the want list is open to buying (see `web-lists` Want list match option and Sale list Open to), as Which matches alert says. Which of another account's lists take part SHALL follow the same rules as For you (see `web-trade-for-you` Account-wide matches): an idle list does not alert, and neither does a hidden, blocking, blocked or trade-blocked account's list. It SHALL also notify when such a list becomes discoverable. The user's own entry SHALL have been there first (see Only a match already waiting can alert later). The alert SHALL arrive within 10 minutes, including when entries are committed out of order, except when a busy run carries its test over (see A busy run carries tests over). An entry SHALL still alert when its save commits up to 10 minutes after it began. A stop of the alert job SHALL delay alerts, not drop them: once the job runs again, every entry added in the meantime SHALL alert, each at most once. Losing the cache server SHALL neither skip nor repeat an alert for a newly added entry; a change to a waiting match that is lost with it SHALL be found as Every waiting match is tested every 6 hours says. Alerts SHALL be grouped per want list, as One unread alert per list and A list alerts once a day say. While a list's notification is unread, further matches SHALL update its count and objekts instead of creating new ones. A given want list, source list and collection SHALL alert at most once, even if the entry is removed and added again.

No want-list alert SHALL be created while the user has "Someone has what you want" off (see Notification settings).

**Can swap.** The Can swap test applies to a swap match whose want list is in a post with a have list of the user's, or a sale list of the user's set to Sell or swap, that it can swap with. It SHALL be the one For you applies on the page the alert opens: Compare with naming the alert's want list, which compares that list and its linked list (see `web-trade-browse` Matches and Compare with). It passes when one of the other account's posts can swap with that pair: it holds a collection on the alert's want list, and its want list, open to swaps, wants a collection the user still owns on the list linked to that want list (see `web-trade-browse` Matches to the signed-in viewer). The post holding the new match need not be that post.

The alert's target SHALL be For you with Compare with naming that want list (see `web-trade-browse`): `/trade/for-you?match=mutual&list=<want-list-slug>` for a Can swap alert, and `/trade/for-you?match=any&list=<want-list-slug>` for any other. A grouped notification SHALL lead to the target of the match that leads it (see A Can swap match leads an unread alert). A notification made before the Any or Can swap choice existed SHALL lead to `match=any`, and one made under that choice SHALL keep its target.

No alert SHALL be created for:
- the user's own lists;
- a hidden partner;
- an entry its have or sale list's owner cannot trade, because none of their linked addresses holds it or it is not transferable.

Whether the user already owns a copy of the collection SHALL not matter, as on For you: a want list can ask for another copy.

An entry left out only because its owner cannot trade it yet, or only because it waits on the Can swap test, SHALL wait for 24 hours from the run that first left it out (for an entry added to a list already on Trade, about 24 hours from when it was added), as Left-out matches wait 24 hours says. It SHALL alert on the first run that finds it passes, and after those 24 hours it SHALL not alert. A For sale match, and a swap match on a list with no such post, SHALL never wait on the Can swap test.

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

When a user accepts, declines or counters an offer, their own notification of it SHALL be marked read.

Notifications for one conversation SHALL show as a single row, read or not (see Notification bell and popover). Opening one SHALL go to the conversation, or to the trade page once the offer is accepted.

#### Scenario: Countered
- **WHEN** rin.trades counters the user's offer
- **THEN** the bell shows "rin.trades countered your offer" with the chip O-881, which opens the conversation

#### Scenario: Expired
- **WHEN** an offer the user sent goes unanswered for 7 days
- **THEN** both parties are notified that it expired

#### Scenario: Answering marks it read
- **WHEN** the user has an unread "mina sent you an offer" and declines that offer in the conversation without opening the bell
- **THEN** the notification is read and the bell's count falls by one

### Requirement: Trade notifications
Each party SHALL be notified when, in one of their trades:
- a leg verifies;
- the trade completes, with a prompt to leave feedback;
- the trade is cancelled or fails, with the reason;
- the other party asks to cancel it (see `web-verified-trades` Ask to cancel);
- the other party declines their request to cancel it.

Withdrawing a request to cancel SHALL notify nobody. A stall reminder SHALL go only to a party that `web-verified-trades` Stalled trades names.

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

#### Scenario: Stall reminder
- **WHEN** a stall reminder is due on T-1042 while both parties owe, and binary.bin was suggested to send first
- **THEN** binary.bin's bell shows it, and the user's bell shows nothing new for T-1042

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

When a post's own list goes back on Trade, it SHALL alert as Want-list alerts and Reverse-direction alerts say for entries other accounts add from then on. An entry added while it was off SHALL NOT alert for it, except one the alert job had not yet read, one so new that the job still reads it again for a late save, and one on another account's list that goes on Trade later. A match that was already waiting when the list left Trade SHALL wait on, within the same 24 hours (see Only a match already waiting can alert later). But a want list, source list and collection that alerted either person in an earlier run, as Post again can, SHALL NOT alert again.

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

A notification already sent for a post's list SHALL stay as it is, read or unread, after the list's side leaves Trade or the post is deleted. Activating it SHALL open what A list alert opens the other person's post says; where that is For you and the list is no longer a Compare with choice, For you SHALL compare all of the user's lists that take part, with no error.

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

A want-list or reverse-direction alert SHALL show the label of the match that leads it (see A Can swap match leads an unread alert) on its row, beside its objekts when it lists any: For sale on a want-list alert's sale match, Wants to buy on a reverse-direction alert's sale match, Can swap, or none. An alert whose headline already says the user can swap SHALL NOT repeat it as a label. For sale and Wants to buy SHALL show only when every match the row lists has that label, since it stands beside all their objekts. An alert with several matches SHALL call them matches in both directions, since one objekt can match several people. A notification made before labels existed SHALL show none. Activating the row SHALL open what A list alert opens the other person's post says.

#### Scenario: A sale alert

- **WHEN** the user opens the bell and a want-list alert for "bulk buys" names one match from a sale list
- **THEN** its row names the objekt in the headline and shows For sale, and activating it opens the seller's post

#### Scenario: A buyer alert

- **WHEN** the user opens the bell and a reverse-direction alert for sale list "for sale" names one match from a want list open to buying
- **THEN** its row names the objekt in the headline and shows Wants to buy, not For sale, and activating it opens the buyer's post

#### Scenario: A Can swap alert

- **WHEN** the one match of an alert for "binary hunt" passed the Can swap test
- **THEN** the row shows Can swap, and activating it opens the other person's post

#### Scenario: The latest match leads

- **WHEN** an unread alert for "binary hunt" counted a match with no label from rin.trades this morning, and a For sale match for it from sodalove arrives in the afternoon
- **THEN** the user has one notification for "binary hunt" counting two matches, showing no label since one of the two is not for sale, and opening `/trade/for-you?match=any&list=binary-hunt`

#### Scenario: An alert from before

- **WHEN** the user opens an alert made under Can swap before this change
- **THEN** its row shows no label, and activating it opens `/trade/for-you?match=mutual&list=<slug>`

#### Scenario: Labels follow the language

- **WHEN** the user switches the site to 한국어 and opens the bell
- **THEN** the labels read 판매 중, 구매 희망 and 교환 가능

#### Scenario: Several matches, said once
- **WHEN** the alert for have list "binary hunt" counts 14 matches led by one that passed the Can swap test, for SeoYeon 204Z with rin.trades
- **THEN** its row reads "14 matches for your list “binary hunt”, can swap SeoYeon 204Z with rin.trades", lists the other matched objekts without SeoYeon 204Z, and shows neither a Can swap label nor See matches

### Requirement: A list alert opens the other person's post

A want-list or reverse-direction alert whose every match came from one post of one other account SHALL open that post's page (see `web-trade-person-pages` Post page), not the For you target that Want-list alerts and Reverse-direction alerts give, while the post is on Trade and not idle and its owner is not hidden, blocking, blocked or trade-blocked. Otherwise, and for an alert made before this, it SHALL open that For you target.

#### Scenario: Someone has what you want, from one post

- **WHEN** the user's want list "binary hunt" holds SeoYeon 204Z, and rin.trades lists SeoYeon 204Z on the Has of their post `#P-017`, on Trade
- **THEN** activating the user's alert for "binary hunt" opens `/trade/@rin.trades/<#P-017's slug>` with only `#P-017` shown, outlined, and SeoYeon 204Z ringed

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

### Requirement: One unread alert per list

A list SHALL have at most one unread want-list or reverse-direction alert. While it is unread, every further match SHALL join it, on later days too, and move it to the top of the bell. When a match arrives for a list that already has several unread alerts, the newest SHALL take it and the others SHALL be marked read. None SHALL be deleted.

#### Scenario: Unread across days

- **WHEN** the alert for "binary hunt" has been unread since yesterday with 4 matches, and rin.trades lists another collection on "binary hunt" today
- **THEN** the user still has one unread alert for "binary hunt", now counting 5 matches, under Today

#### Scenario: Several unread alerts from before

- **WHEN** "binary hunt" has unread alerts from three days made before this change, and a new match arrives
- **THEN** the newest of them counts the match and stays unread, the other two show as read, and the bell's count falls by two

#### Scenario: No new match

- **WHEN** "wishlist" has unread alerts from three days made before this change, and no match arrives for it
- **THEN** all three stay unread until the user reads them

### Requirement: A list alerts once a day

Once a list's alert is read, further matches the same UTC day SHALL NOT make another alert or turn it unread, except as Can swap alerts again the same day says. A list has alerted on a day when its alert was made that day, or was updated that day while unread. On a later day, the next match SHALL make a new alert that counts from one, and the read one SHALL stay as it was.

#### Scenario: Read, then more matches

- **WHEN** the user reads the alert for "wishlist", a want list in no post, at 10:00 UTC, and rin.trades lists two collections on it at 11:00 UTC on a have list on Trade
- **THEN** no new alert appears, the bell shows no dot for them, and they join the read alert

#### Scenario: Read today, last updated yesterday

- **WHEN** the alert for "wishlist" was last updated yesterday, the user reads it at 12:00 UTC today, and a match arrives at 13:00 UTC
- **THEN** the user has a new unread alert for "wishlist" counting one match, and the earlier one stays read

#### Scenario: The next day

- **WHEN** the user reads the alert for "wishlist" at 22:00 UTC, a match arrives at 23:00 UTC, and another at 01:00 UTC
- **THEN** the first joins the read alert, and the second makes a new unread alert counting one match

#### Scenario: Two lists

- **WHEN** the user has read today's alert for "wishlist", and a match arrives for "bulk buys", which has not alerted today
- **THEN** the user has an unread alert for "bulk buys"

### Requirement: Can swap alerts again the same day

When a match that passed the Can swap test arrives for a list that has already alerted that UTC day and whose alert is read, that alert SHALL turn unread again, move to the top of the bell and count the match, and no second alert SHALL be made. This SHALL happen each time such a match arrives, with no limit per day. A For sale, Wants to buy or unlabelled match SHALL not do so.

#### Scenario: A swap after reading

- **WHEN** the user read the alert for "binary hunt" with 9 matches at 10:00 UTC, and a Can swap match from rin.trades arrives at 11:00 UTC
- **THEN** the same alert is unread at the top of the bell, counts 10 matches and leads with rin.trades's objekt, which its headline says the user can swap for

#### Scenario: A sale after reading

- **WHEN** the user read the alert for "bulk buys" at 10:00 UTC, and a For sale match for it arrives at 11:00 UTC
- **THEN** the alert stays read

### Requirement: Quiet matches update a read alert

A match that joins a read alert SHALL update its total, its objekts and its link, with the new matches in front of those it already showed, and SHALL leave it read, in its place and with its time. The alert SHALL then say how many matches joined since it was read, for example "5 more since you read it". That text SHALL go when the alert turns unread, and count from zero after it is read again.

#### Scenario: Five more

- **WHEN** the user read the alert for "wishlist" with 9 matches, and 5 more arrive the same UTC day with no Can swap among them
- **THEN** its row is still dimmed and in its place, says 14 matches and "5 more since you read it", and leads with the newest of them

#### Scenario: Read again

- **WHEN** a Can swap match then turns that alert unread, the user reads it, and 2 more matches arrive the same day
- **THEN** the row says "2 more since you read it"

### Requirement: A Can swap match leads an unread alert

An unread alert that counts a match that passed the Can swap test SHALL lead with the newest such match until it is read: its objekt first, its person in the headline, its label, and its target. With more than one match, the headline SHALL say the user can swap for it, not that it is the latest. An alert that counts none SHALL lead with its newest match. A read alert SHALL keep its lead until another match joins it.

#### Scenario: A swap under later matches

- **WHEN** the unread alert for "binary hunt" counts a Can swap match for SeoYeon 204Z from rin.trades, and 13 matches that are not Can swap arrive over the next two days from other people
- **THEN** its row reads "14 matches for your want list “binary hunt”, can swap for SeoYeon 204Z with rin.trades" with no Can swap label, and opens `/trade/for-you?match=mutual&list=binary-hunt`

#### Scenario: Two swaps

- **WHEN** a second Can swap match, from sodalove, then arrives
- **THEN** the row leads with sodalove's objekt

### Requirement: Left-out matches wait 24 hours

A match left out only because the offering side cannot trade it yet, because it waits on the Can swap test, or because its copy is too new to be marked, SHALL wait 24 hours from the run that first left it out. The 24 hours SHALL run once: no later test, change or restart of the job SHALL extend them. No limit on how many matches wait SHALL drop one. An entry on a list that goes on Trade SHALL count as new at that moment.

#### Scenario: Many matches wait at once

- **WHEN** rin.trades's SeoYeon 204Z is left out for the user's want list "Binary hunt" because it waits on the Can swap test, 70,000 other entries are added to lists on Trade in the next 20 hours, and rin.trades then adds to their want list a collection the user holds on the linked have list "spares"
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming SeoYeon 204Z, labelled Can swap

#### Scenario: Waiting on both in turn

- **WHEN** an entry is first left out because its owner does not hold the objekt, the objekt arrives 20 hours later, the entry then waits on the Can swap test, and that test would first pass 25 hours after the entry was first left out
- **THEN** no alert is created for it

#### Scenario: A list put on Trade with old entries

- **WHEN** rin.trades puts on Trade a have list whose SeoYeon 204Z was added five days ago, it is left out for the user's want list "Binary hunt" because it waits on the Can swap test, and the test passes 10 hours later
- **THEN** the user has an alert for "Binary hunt" naming SeoYeon 204Z

#### Scenario: A want added before the list goes on Trade

- **WHEN** rin.trades, who holds SeoYeon 204Z, adds it to a sale list that is off Trade at 12:00, the user adds SeoYeon 204Z to "Binary hunt", open to buying, at 12:05, and rin.trades puts the list on Trade at 12:08
- **THEN** within 10 minutes of 12:08 the user has an alert for "Binary hunt" naming SeoYeon 204Z, labelled For sale

#### Scenario: Waiting for the mark, then for Can swap
- **WHEN** rin.trades's new JiWoo 107Z is left out at 12:00 for a want of RS because it is not marked yet, is marked as a reprint at 12:20, then waits on the Can swap test, and that test first passes at 13:00 the next day
- **THEN** no alert is created for it

### Requirement: A change tests a waiting match again

A waiting match SHALL be tested again within 10 minutes of a change to either person that can let it pass: a change to their lists, posts, hides, blocks, trade block or Cosmo links; an alert turned on; or an objekt whose collection is on one of their have or sale lists reaching a linked address, or becoming transferable. For an objekt, the 10 minutes SHALL run from when the transfer or the change is indexed. A trade block that reaches its end date SHALL count as a change.

#### Scenario: The user receives what the other person wants

- **WHEN** a match for "Binary hunt" waits on the Can swap test, rin.trades wants Nien 205Z, Nien 205Z is on the user's linked have list "spares" but the user no longer holds a copy, and a copy then reaches the user's linked address
- **THEN** within 10 minutes of the transfer being indexed the user has an alert for "Binary hunt", labelled Can swap

#### Scenario: The objekt becomes transferable

- **WHEN** a sale listing matches "Binary hunt", open to buying, but waits because rin.trades's copy is not transferable, and the copy becomes transferable 5 hours later
- **THEN** within 10 minutes of that being indexed the user has an alert for "Binary hunt", labelled For sale

#### Scenario: A trade block runs out

- **WHEN** a match between the user and rin.trades waits on the Can swap test, rin.trades is given a trade block that ends 6 hours later, and meanwhile rin.trades's want list gains a collection the user holds on "spares"
- **THEN** no alert is created while the trade block is active, and within 10 minutes of its end the user has the alert

#### Scenario: A bump brings back an idle post

- **WHEN** a match between the user and rin.trades waits on the Can swap test only because the post holding rin.trades's want list is idle, and rin.trades bumps their posts
- **THEN** within 10 minutes the user has an alert for "Binary hunt", labelled Can swap

### Requirement: Every waiting match is tested every 6 hours

Every waiting match SHALL be tested at least once every 6 hours whether or not a change was seen. A match whose change the system missed SHALL alert within 6 hours of the change, unless its 24 hours end first.

#### Scenario: A missed change

- **WHEN** a match waits on the Can swap test, the cache server is down while rin.trades adds to their want list a collection the user holds on "spares", and 8 of the match's 24 hours have passed
- **THEN** within 6 hours of that edit the user has the alert, labelled Can swap

#### Scenario: A missed change near the end

- **WHEN** the same edit is missed after 23 of the match's 24 hours, and no test runs for the match before the 24 hours end
- **THEN** no alert is created for it

### Requirement: Only a match already waiting can alert later

A match left out for any other reason SHALL not alert later, in either direction: the user's own entry is newer than the other person's, their alert was off, their list was off Trade or not open to it, or either had blocked the other. A match already waiting SHALL wait on through such a change, within the same 24 hours. While the job still reads a new entry again for a late save, for about 20 minutes, a changed setting, list or block SHALL count as made before it.

#### Scenario: A want added later

- **WHEN** rin.trades lists SeoYeon 204Z, which rin.trades holds, on a sale list on Trade at 12:00, and the user adds SeoYeon 204Z to "Binary hunt", on Trade and open to buying, at 17:00
- **THEN** the user gets no alert for that listing, For you counts the match, and rin.trades gets "Someone wants what you have" if they have that alert on

#### Scenario: Alert turned on later

- **WHEN** the user has "Someone has what you want" off, rin.trades lists SeoYeon 204Z, which is on "Binary hunt", at 12:00, and the user turns the alert on at 17:00
- **THEN** no alert is created for that listing, and a SeoYeon 204Z that another account lists after 17:00 alerts as usual

#### Scenario: Unblocked later

- **WHEN** the user has blocked rin.trades, rin.trades lists SeoYeon 204Z, which is on "Binary hunt", at 12:00, and the user unblocks them at 17:00
- **THEN** no alert is created for that listing

#### Scenario: Blocked while waiting

- **WHEN** a match between the user and rin.trades has waited 2 hours on the Can swap test, the user blocks rin.trades for an hour and unblocks them, and rin.trades then adds to their want list a collection the user holds on "spares"
- **THEN** within 10 minutes the user has the alert, and the match would have stopped waiting 24 hours after it was first left out

### Requirement: A busy run carries tests over

One run SHALL make at most 1,000 Can swap tests. The tests left SHALL be made first in the runs after it, oldest first, and none SHALL be dropped, so an alert that waits on one can take longer than 10 minutes. A match's 24 hours SHALL not stop while its test is carried over.

#### Scenario: More tests than one run makes

- **WHEN** changes and new entries in one run call for 1,400 Can swap tests
- **THEN** that run makes 1,000 of them, and the next run makes the other 400 before any newer one

### Requirement: Whose transfer a verified note names
A notification that a transfer was verified SHALL name its sender from the reader's side: "{partner}'s transfer is verified", or "Your transfer to {partner} is verified". When one check verified transfers of both, or the notification was written before the sender was recorded, it SHALL read "A transfer in your trade with {partner} is verified". A different copy the receiver accepts SHALL count as its sender's transfer.

#### Scenario: The user sent first
- **WHEN** the user's transfer to binary.bin is verified and binary.bin has sent nothing
- **THEN** the user's bell reads "Your transfer to binary.bin is verified" with "1 of 2", and binary.bin's reads that the user's transfer is verified

#### Scenario: Both in one check
- **WHEN** one check verifies a transfer of the user's and one of binary.bin's, and the trade still waits on others
- **THEN** both bells read that a transfer in the trade is verified, naming neither as the sender

#### Scenario: An older notification
- **WHEN** the bell shows a verified note written before the sender was recorded
- **THEN** it reads "A transfer in your trade with binary.bin is verified"

#### Scenario: An accepted different copy
- **WHEN** the user accepts the different copy binary.bin sent, and the trade still waits on others
- **THEN** binary.bin's bell reads "Your transfer to" the user "is verified", and the user's reads "binary.bin's transfer is verified"

### Requirement: What a stall reminder says
A stall reminder SHALL read "{partner} is waiting for your transfer". When the trade carries a top-up that the reader is paid, it SHALL read "Your trade with {partner} is waiting. Agree on payment before you send" instead, since the site cannot see payments. A reminder written before this rule SHALL keep the first wording.

#### Scenario: Swap
- **WHEN** the user is reminded about a trade with binary.bin that carries no top-up
- **THEN** the row reads "binary.bin is waiting for your transfer"

#### Scenario: Seller
- **WHEN** the user is reminded about a trade in which binary.bin pays them
- **THEN** the row reads "Your trade with binary.bin is waiting. Agree on payment before you send"

#### Scenario: Payer who also gives
- **WHEN** the user pays a top-up, also gives an objekt, and it is their turn
- **THEN** the row reads "binary.bin is waiting for your transfer"

### Requirement: An exact want waits for the mark
Where a want asks for Original or RS and the copy is too new for its version to be known (see `web-want-versions` A copy too new to be marked), no alert SHALL be sent yet, in either direction, and the match SHALL wait as Left-out matches wait 24 hours says. Within 10 minutes of the version being known, it SHALL alert once if the version fits, and not at all if it does not. A match whose Can swap test needs such a copy SHALL be tested again at the same moment.

#### Scenario: The version fits
- **WHEN** mia wants JiWoo 107Z as RS, open to buying, and rin.trades lists a copy for sale 5 minutes after it was minted
- **THEN** mia has no alert at first, and has one, labelled For sale, within 10 minutes of the copy being marked as a reprint

#### Scenario: The version does not fit
- **WHEN** mia wants the Original instead
- **THEN** no alert is created for that copy, before or after

#### Scenario: Any
- **WHEN** mia wants it as Any
- **THEN** the alert comes within 10 minutes of the listing, and none follows when the copy is marked

#### Scenario: Someone wants what you have
- **WHEN** rin.trades's have list holds such a new copy, open to alerts, and mia adds a want of RS for it
- **THEN** rin.trades is alerted once, after the copy is marked as a reprint

#### Scenario: What the other side needs is new
- **WHEN** a match for mia waits on the Can swap test only because mia's own copy that rin.trades wants as RS is not marked yet
- **THEN** within 10 minutes of it being marked mia has the alert, labelled Can swap

#### Scenario: The marking stops for an hour
- **WHEN** marking is delayed by an hour while such a match waits
- **THEN** the alert comes within 10 minutes of the copy being marked, once

### Requirement: One alert per version
As an exception to the limit in Want-list alerts and Reverse-direction alerts, a want list that asks for Original and RS of a collection SHALL alert at most once for each version from a given source list. When both arrive in one run they SHALL be one match in the notification. A version already alerted while the want was Any SHALL not alert again after the owner chooses it.

#### Scenario: The second version later
- **WHEN** mia wants both versions, was alerted about rin.trades's #12, and rin.trades adds the reprint #1270 to the same list two days later
- **THEN** mia is alerted about it

#### Scenario: Another copy of the same version
- **WHEN** rin.trades then adds the reprint #1301
- **THEN** no alert is created for it

#### Scenario: Any, then RS
- **WHEN** mia was alerted about the reprint #1270 while the want was Any, sets it to RS, and rin.trades removes #1270 and adds it again
- **THEN** no new alert is created for it

### Requirement: Alerts after a rule's version changes
When the owner changes a rule's version, an objekt the rule wanted before and still wants SHALL not count as newly wanted: nobody SHALL be alerted about copies already listed, and no one again about a match they were told of. An objekt the rule wants only since the change SHALL alert as Alerts from rules says. A copy listed after the change SHALL alert by the new version (see `web-want-versions` Every match follows the version).

#### Scenario: Any to RS
- **WHEN** mia changes the rule First, Binary01 from Any to RS, and rin.trades was alerted for the reprint of JiWoo 107Z before
- **THEN** neither mia nor rin.trades is alerted again for it

#### Scenario: Already listed
- **WHEN** mia changes that rule from Original to RS, and spares has listed a reprint of JiWoo 107Z since the day before
- **THEN** the match shows on Trade, and no alert is sent for it

#### Scenario: Listed after the change
- **WHEN** seulgi.ch then lists another reprint and an original of JiWoo 107Z
- **THEN** mia is alerted once, for the reprint

#### Scenario: Listed just before the change
- **WHEN** spares lists a reprint of JiWoo 107Z, mia changes that rule from Original to RS some minutes later, and the job still reads the new entry again for a late save
- **THEN** the copy counts as listed after the change, and mia is alerted once

#### Scenario: Wanted only since the change
- **WHEN** the rule skipped JiWoo 107Z as Any because mia holds an original, and mia changes it to RS
- **THEN** the rule wants the RS of it, and rin.trades, who lists a reprint and has that alert on, is alerted once

### Requirement: An empty side of a post holds no alert back
For Which matches alert and the Can swap test, a side of a post that holds no objekt and no rule SHALL count as no side. A swap match on the post's other list SHALL then alert as one on a list in no pair does: without waiting on the Can swap test, with no label, and opening For you under Any. Once the empty side holds something, later matches SHALL wait on the test again. A side whose objekts are listed but no longer held is not empty.

#### Scenario: Nothing on Wants
- **WHEN** the user's have list "spares" is in a Swap post whose Wants side is empty, and sodalove, who has nothing the user wants, adds Nien 205Z, which is on "spares" and which the user holds, to a want list open to swaps
- **THEN** within 10 minutes the user has a "Someone wants what you have" alert for "spares" with no label, linking to `/trade/for-you?match=any&list=spares`

#### Scenario: Everything on Has traded away
- **WHEN** the user's want list "binary hunt", open to swaps only, is in a Swap post whose have list "spares" is empty, and rin.trades adds SeoYeon 204Z, which is on "binary hunt" and which rin.trades holds, to a have list on Trade
- **THEN** within 10 minutes the user has an alert for "binary hunt" with no label

#### Scenario: Only a rule on Wants
- **WHEN** the Wants side of the "spares" post holds one rule and no objekt, and sodalove, who has nothing the rule takes, wants Nien 205Z
- **THEN** no alert is created until the Can swap test passes

#### Scenario: A side emptied while a match waits
- **WHEN** a match for "binary hunt" has waited 5 hours on the Can swap test, and the last objekt then leaves "spares"
- **THEN** the match alerts with no label on the next run that reads it, and at most once

#### Scenario: Still once a day
- **WHEN** four people add objekts from "binary hunt" on one day while "spares" is empty
- **THEN** the user gets one alert for "binary hunt" that day, as for any list

### Requirement: A cancelled offer's notification names the objekt
The notification of an offer cancelled because an objekt in it went SHALL say who traded which objekt, whose wallet it left, or whose can no longer be transferred, in the words of the offer card (see `web-trade-offers` Who ended a cancelled offer), beside the partner's name. It SHALL name one objekt for each person and count the rest. When the card names nobody, the notification SHALL give the general reason.

#### Scenario: The partner's objekt
- **WHEN** jinsoul.blue trades Lynn 312Z #301, which their open offer to the user gives
- **THEN** the user's bell shows "Your offer with jinsoul.blue was cancelled: jinsoul.blue traded Lynn 312Z #301" with the chip O-881

#### Scenario: The reader's own
- **WHEN** the user trades HeeJin 101Z #80 and two more objekts that jinsoul.blue asked for
- **THEN** the user's bell shows "Your offer with jinsoul.blue was cancelled: You traded HeeJin 101Z #80 and 2 more"

#### Scenario: Left the wallet
- **WHEN** Lynn 312Z #301, which jinsoul.blue's offer gives, leaves their wallet outside an offer
- **THEN** the user's bell shows "Your offer with jinsoul.blue was cancelled: Lynn 312Z #301 left jinsoul.blue's wallet", and jinsoul.blue's ends with "Lynn 312Z #301 left your wallet"

#### Scenario: Both people's objekts
- **WHEN** the offer is cancelled because one objekt left each of their wallets
- **THEN** the notification names both, the reader's own first

#### Scenario: Written earlier
- **WHEN** the bell lists a cancelled offer's notification from before objekts were recorded
- **THEN** it reads as it did, with the general reason

#### Scenario: Cancelled by a block
- **WHEN** an offer is cancelled by a block
- **THEN** the notification says only that the offer was cancelled, and its response names no reason, person or objekt
