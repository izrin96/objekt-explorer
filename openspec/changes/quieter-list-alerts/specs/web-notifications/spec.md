# Spec Delta

## ADDED Requirements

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
- **THEN** the same alert is unread at the top of the bell, counts 10 matches and leads with rin.trades's objekt, labelled Can swap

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
- **THEN** its row reads "14 matches for your want list “binary hunt”, can swap for SeoYeon 204Z with rin.trades", shows Can swap, and opens `/trade/for-you?match=mutual&list=binary-hunt`

#### Scenario: Two swaps

- **WHEN** a second Can swap match, from sodalove, then arrives
- **THEN** the row leads with sodalove's objekt

## MODIFIED Requirements

### Requirement: Notification bell and popover
A signed-in visitor SHALL see a bell in the frame with a dot while any notification is unread, and none at zero; the bell's label carries the count, and the popover's header shows it as "N new". Activating the bell SHALL open a popover that lists the user's notifications newest first, a list alert by when it was last unread and updated (see Quiet matches update a read alert), 20 rows at a time with a control to load more. Each row shows:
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
For each of a user's want lists, whether or not it is on Trade, except a post's own list while its side is off Trade (see Alerts leave out a post's lists off Trade), the system SHALL notify the user when an entry for a collection on that want list is newly added to another account's discoverable have list bound to a Cosmo profile, or to such a sale list set to Sell or swap, when the want list is open to swaps, or to such a sale list when the want list is open to buying (see `web-lists` Want list match option and Sale list Open to), as Which matches alert says. Which of another account's lists take part SHALL follow the same rules as For you (see `web-trade-for-you` Account-wide matches): an idle list does not alert, and neither does a hidden, blocking, blocked or trade-blocked account's list. It SHALL also notify when such a list becomes discoverable. The alert SHALL arrive within 10 minutes, including when entries are committed out of order. An entry SHALL still alert when its save commits up to 10 minutes after it began. A stop of the alert job SHALL delay alerts, not drop them: once the job runs again, every entry added in the meantime SHALL alert, each at most once. Losing the cache server SHALL neither skip nor repeat an alert. Alerts SHALL be grouped per want list, as One unread alert per list and A list alerts once a day say. While a list's notification is unread, further matches SHALL update its count and objekts instead of creating new ones. A given want list, source list and collection SHALL alert at most once, even if the entry is removed and added again.

No want-list alert SHALL be created while the user has "Someone has what you want" off (see Notification settings).

**Can swap.** The Can swap test applies to a swap match whose want list is in a post with a have list of the user's, or a sale list of the user's set to Sell or swap, that it can swap with. It SHALL be the one For you applies on the page the alert opens: Compare with naming the alert's want list, which compares that list and its linked list (see `web-trade-browse` Matches and Compare with). It passes when one of the other account's posts can swap with that pair: it holds a collection on the alert's want list, and its want list, open to swaps, wants a collection the user still owns on the list linked to that want list (see `web-trade-browse` Matches to the signed-in viewer). The post holding the new match need not be that post.

The alert's target SHALL be For you with Compare with naming that want list (see `web-trade-browse`): `/trade/for-you?match=mutual&list=<want-list-slug>` for a Can swap alert, and `/trade/for-you?match=any&list=<want-list-slug>` for any other. A grouped notification SHALL lead to the target of the match that leads it (see A Can swap match leads an unread alert). A notification made before the Any or Can swap choice existed SHALL lead to `match=any`, and one made under that choice SHALL keep its target.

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

### Requirement: Alert reasons in the bell

A want-list or reverse-direction alert SHALL show the label of the match that leads it (see A Can swap match leads an unread alert) beside its objekts: For sale on a want-list alert's sale match, Wants to buy on a reverse-direction alert's sale match, Can swap, or none. A notification made before labels existed SHALL show none. See matches SHALL open what A list alert opens the other person's post says.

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

- **WHEN** an unread alert for "binary hunt" counted a match with no label from rin.trades this morning, and a For sale match for it from sodalove arrives in the afternoon
- **THEN** the user has one notification for "binary hunt" counting two matches, showing For sale and opening `/trade/for-you?match=any&list=binary-hunt`

#### Scenario: An alert from before

- **WHEN** the user opens an alert made under Can swap before this change
- **THEN** its row shows no label, and activating it opens `/trade/for-you?match=mutual&list=<slug>`

#### Scenario: Labels follow the language

- **WHEN** the user switches the site to 한국어 and opens the bell
- **THEN** the labels read 판매 중, 구매 희망 and 교환 가능
