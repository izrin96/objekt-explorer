## MODIFIED Requirements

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

### Requirement: Alerts sent before a list went quiet

A notification already sent for a post's list SHALL stay as it is, read or unread, after the list's side leaves Trade or the post is deleted. Activating it SHALL open what A list alert opens the other person's post says; where that is For you and the list is no longer a Compare with choice, For you SHALL compare all of the user's lists that take part, with no error.

#### Scenario: Opening an earlier alert

- **WHEN** the user takes `#P-017` off Trade, then opens an earlier alert for `#P-017` made under Can swap, whose matches came from two posts
- **THEN** For you opens with Can swap on and Compare with on All my lists, and the alert stays in the bell

#### Scenario: After Delete post

- **WHEN** the user deletes `#P-017`, then opens an earlier alert for it made under Any, whose matches came from two posts
- **THEN** For you opens on Any with Compare with on All my lists

### Requirement: Can swap alerts again the same day

When a match that passed the Can swap test arrives for a list that has already alerted that UTC day and whose alert is read, that alert SHALL turn unread again, move to the top of the bell and count the match, and no second alert SHALL be made. This SHALL happen each time such a match arrives, with no limit per day. A For sale, Wants to buy or unlabelled match SHALL not do so.

#### Scenario: A swap after reading

- **WHEN** the user read the alert for "binary hunt" with 9 matches at 10:00 UTC, and a Can swap match from rin.trades arrives at 11:00 UTC
- **THEN** the same alert is unread at the top of the bell, counts 10 matches and leads with rin.trades's objekt, which its headline says the user can swap for

#### Scenario: A sale after reading

- **WHEN** the user read the alert for "bulk buys" at 10:00 UTC, and a For sale match for it arrives at 11:00 UTC
- **THEN** the alert stays read

### Requirement: A Can swap match leads an unread alert

An unread alert that counts a match that passed the Can swap test SHALL lead with the newest such match until it is read: its objekt first, its person in the headline, its label, and its target. With more than one match, the headline SHALL say the user can swap for it, not that it is the latest. An alert that counts none SHALL lead with its newest match. A read alert SHALL keep its lead until another match joins it.

#### Scenario: A swap under later matches

- **WHEN** the unread alert for "binary hunt" counts a Can swap match for SeoYeon 204Z from rin.trades, and 13 matches that are not Can swap arrive over the next two days from other people
- **THEN** its row reads "14 matches for your want list “binary hunt”, can swap for SeoYeon 204Z with rin.trades" with no Can swap label, and opens `/trade/for-you?match=mutual&list=binary-hunt`

#### Scenario: Two swaps

- **WHEN** a second Can swap match, from sodalove, then arrives
- **THEN** the row leads with sodalove's objekt
