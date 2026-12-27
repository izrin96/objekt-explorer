# web-admin Specification

## Purpose
The staff area of `apps/web` under `/mod`: one place, split into tabs by role, where moderators and admins handle reports, look up addresses, review profile banners and fix collection data the source gets wrong.

## Requirements

### Requirement: Staff area
`/mod` SHALL be one area with a tab strip. The strip SHALL list, in the order this spec defines them, every tab (each a "… tab" requirement here) that the viewer's role may open, and mark the current one. Each tab names its route and the roles that may open it. Opening `/mod` SHALL go to the first tab the viewer may open. A later change adds a tab by adding a "… tab" requirement.

#### Scenario: Moderator's tabs
- **WHEN** a moderator opens `/mod`
- **THEN** the URL becomes `/mod/reports`, and the strip includes Reports, Addresses and Banners, has no Collections, and marks Reports as current

#### Scenario: Admin's tabs
- **WHEN** an admin opens `/mod/banners`
- **THEN** the strip includes Reports, Addresses, Banners and Collections, and marks Banners as current

### Requirement: Staff area is not found for everyone else
Every route under `/mod` SHALL show the not-found surface to a visitor who is signed out or has neither the moderator nor the admin role, before any data of the area is requested. Every staff request from such a visitor SHALL be refused as not found, so the area's existence is not confirmed.

#### Scenario: Signed-in user
- **WHEN** a signed-in user without a staff role opens `/mod`, `/mod/banners` or `/mod/collections`
- **THEN** the not-found surface is shown and no banner, collection or report data is requested

#### Scenario: Signed out
- **WHEN** a visitor without a session opens `/mod/collections/atom01-heejin-322z`
- **THEN** the not-found surface is shown

### Requirement: Tabs the role cannot open
A tab the viewer's role may not open SHALL be left out of the strip. Opening its route SHALL show the not-found surface without requesting its data, and the server SHALL refuse that tab's requests from the viewer, changing nothing.

#### Scenario: Moderator on Collections
- **WHEN** a moderator who isn't an admin opens `/mod/collections`
- **THEN** the not-found surface is shown, no collection colour data is requested, and the strip they see elsewhere has no Collections tab

#### Scenario: Moderator's request
- **WHEN** a moderator sends a colour save or a Refresh collection list request
- **THEN** it is refused, and no collection colour, audit entry or list timestamp changes

### Requirement: Account menu entry
The account menu SHALL show a Moderation item to staff only, opening `/mod`. Anyone else SHALL see no such item.

#### Scenario: Staff menu
- **WHEN** a moderator opens the account menu and activates Moderation
- **THEN** the URL is `/mod/reports`

#### Scenario: User menu
- **WHEN** a signed-in user without a staff role opens the account menu
- **THEN** it has no Moderation item

### Requirement: Reports tab
The Reports tab SHALL be `/mod/reports` and its account pages, the Moderator console of `web-moderation`, unchanged apart from the tab strip above it. Moderators and admins SHALL see it.

#### Scenario: Console under the strip
- **WHEN** a moderator opens `/mod/reports/` for spam.seller22
- **THEN** the tab strip shows Reports as current above the console, and the console shows spam.seller22 as before

### Requirement: Addresses tab
The Addresses tab SHALL be `/mod/addresses`: a field that takes a Cosmo address and opens its lookup at `/mod/addresses/$address` (see `web-moderation`). A value that isn't an address SHALL be refused in place, with nothing requested. The lookup page SHALL show the strip with Addresses current. Moderators and admins SHALL see it.

#### Scenario: Look up an address
- **WHEN** a moderator enters an address rin.trades once held on `/mod/addresses`
- **THEN** the URL is `/mod/addresses/` with that address, and its link history shows rin.trades

#### Scenario: Not an address
- **WHEN** a moderator enters "rin.trades" in the field
- **THEN** the field says it needs an address, and no lookup is requested

### Requirement: Banners tab
The Banners tab SHALL be `/mod/banners`, holding the banner feed. Moderators and admins SHALL see it.

#### Scenario: Open the feed
- **WHEN** a moderator activates Banners in the strip
- **THEN** the URL is `/mod/banners` and the banner feed is shown

### Requirement: Collections tab
The Collections tab SHALL be `/mod/collections`, holding the collections table, Refresh collection list and the collection history. Only admins SHALL see it.

#### Scenario: Open Collections
- **WHEN** an admin activates Collections in the strip
- **THEN** the URL is `/mod/collections`, showing a search field, an Overrides only filter, the table of collections, Refresh collection list and the recent history

### Requirement: Colour overrides win over the source
A collection MAY have a staff override for its text colour, its background colour, or both, each pinned or a fill. An override SHALL be stored on the collection's indexed data in place of the source's colour, with the source's colour and the pin kept beside it, so every response that carries a collection's colours (the collection list, profiles, lists, Trade, activity and the live feed) carries the override and the source's colour where there is none. The indexer saving the collection again SHALL keep the override and its pin.

#### Scenario: Text colour override
- **WHEN** atom01-heejin-322z's source text colour is #000000 and an admin has set it to #FFFFFF
- **THEN** its card shows white text on the collection page, on profiles that hold it and in lists naming it, and its background stays the source colour

#### Scenario: Reindexed collection
- **WHEN** the indexer saves atom01-heejin-322z again after its metadata changed
- **THEN** its text colour override and its pin still apply

#### Scenario: Saved while the indexer saves
- **WHEN** an admin saves atom01-heejin-322z's text colour while the indexer is saving that collection after a metadata change
- **THEN** once both finish, the collection carries the admin's text colour and pin and the indexer's new metadata

#### Scenario: Reindexed from scratch
- **WHEN** the indexer database is rebuilt from the chain and the colour replay is then run
- **THEN** each collection whose latest history entry sets a colour carries that colour again with the rebuilt colour as its source, and a collection whose latest entry reset a colour shows the rebuilt source colour

#### Scenario: Before the replay
- **WHEN** the indexer database was rebuilt and the colour replay has not run yet
- **THEN** every collection shows the source's colours and Overrides only lists none

### Requirement: Collections table
`/mod/collections` SHALL be one table of every collection, one row each, with a search field that filters it by member, collection number or slug. Each row SHALL show a small card in the collection's current colours, its slug with its artist, season and class, its text and background colour, and who last changed its override and when, or that its colours are the source's. Each overridden colour SHALL show its source value struck through beside it, Cosmo's colour when it is known and differs from the source, and whether it is pinned. When Cosmo last changed it, the row SHALL name Cosmo instead of an admin.

#### Scenario: Find a collection
- **WHEN** ever01-seoyeon-338z has the pinned text colour #07328d and an admin types "seoyeon 338" in the search field
- **THEN** the table shows its row, with its text colour #07328d, the source #7328D struck through beside it, and its pin mark

#### Scenario: Cosmo's colour on the row
- **WHEN** an admin finds cream02-jiwoo-373z, whose staff text colour #000000 replaced the source #ffffff and whose recorded text colour is #2d1f17
- **THEN** the row shows #000000, #ffffff struck through, and #2d1f17 as Cosmo's colour

### Requirement: Edit a collection's colours
In the collections table, Edit SHALL turn that row's two colours into hex fields, each with a Pin checkbox, one row at a time, and the row's card SHALL follow what the fields hold, before saving. A Pin checkbox SHALL start as the colour's pin when it is overridden, otherwise checked when Cosmo's colour is known. Save SHALL store the colours and pins as they read in the row and write an audit entry naming the slug and the old and new values and pins; a save whose audit entry cannot be written SHALL store nothing. A Pin checkbox for a colour that is not overridden after the save SHALL store no pin. Cancel SHALL leave the row as it was.

#### Scenario: Preview before saving
- **WHEN** an admin edits ever01-seoyeon-338z's row and types #07328D as its text colour
- **THEN** the row's card shows that text colour and nothing is stored until Save

#### Scenario: Save
- **WHEN** the admin saves it
- **THEN** the override and its pin are stored, the row names the admin and the time and shows the source colour struck through, and the history lists the change with the old and new colour

#### Scenario: Pin ahead of a Cosmo read
- **WHEN** an admin pins atom01-heejin-322z's text colour #ffffff before any text colour is recorded for it, and a read later records #000000
- **THEN** its cards keep showing #ffffff and Differs from Cosmo does not list it

#### Scenario: Unknown collection
- **WHEN** a save names a slug no collection has
- **THEN** the save is refused with nothing stored

#### Scenario: History unavailable
- **WHEN** an admin saves a colour while the collection history cannot be written
- **THEN** the page says the save failed, and the collection keeps the colours it had

### Requirement: Colour values
A colour staff set SHALL be a hex value of 6 digits after `#`, in any letter case, and SHALL be stored and shown in one case. Any other value SHALL be refused, by the page before sending and by the server, and nothing SHALL be stored. A source colour SHALL be kept as the source gave it, so Reset restores it unchanged.

#### Scenario: Three digits
- **WHEN** an admin enters #fff as a text colour in a row
- **THEN** the field says the colour needs 6 hex digits, the row's Save is unavailable, and a request carrying it is refused

#### Scenario: Letter case
- **WHEN** an admin saves #b400ff and later opens the collection again
- **THEN** the colour reads the same as #B400FF would

#### Scenario: Malformed source
- **WHEN** a collection's source text colour reads #7328D and an admin sets it to #07328d
- **THEN** the row shows #07328d with the source colour struck through beside it, and after a Reset the collection list carries #7328D again

### Requirement: Reset to the source colour
Each overridden colour in a row SHALL offer Reset, which puts back Cosmo's colour when it is known, otherwise the source colour kept when staff first changed it, removes its pin, and writes an audit entry. Resetting the last colour of a collection SHALL leave it with no override, so Overrides only no longer shows it.

#### Scenario: Reset the text colour
- **WHEN** an admin resets atom01-heejin-322z's text colour override of #FFFFFF, whose source is #000000 and for which no text colour is recorded
- **THEN** its cards show black text again on their next load, and Overrides only no longer shows it

#### Scenario: Reset to Cosmo's text colour
- **WHEN** an admin resets cream02-jiwoo-373z's text colour, whose source is #ffffff and whose recorded text colour is #2d1f17
- **THEN** its cards show #2d1f17 on their next load

#### Scenario: Reset one of two
- **WHEN** a collection overrides both colours and an admin resets only its background
- **THEN** the text colour override stays, and the background shows the source colour

#### Scenario: Reset after two saves
- **WHEN** divine01-seoyeon-317z's source background is #FF7477, an admin saves #b400ff, then #df2e37, then resets the background
- **THEN** its background is #FF7477 again

### Requirement: Overrides only
The collections table SHALL offer Overrides only, which narrows it to the collections with an override, newest change first. A collection with an override but no history entry SHALL come last, with no one named. With nothing overridden it SHALL say every collection shows the source's colours.

#### Scenario: Seeded overrides
- **WHEN** an admin turns on Overrides only right after this change is deployed
- **THEN** the table holds the 16 overrides the site applied before, with no one named as the last to change them

#### Scenario: After a save
- **WHEN** an admin saves the background of divine01-seoyeon-317z and turns on Overrides only
- **THEN** divine01-seoyeon-317z comes first, naming that admin and the time of the save

### Requirement: A colour change reaches browsers on their next load
Saving or resetting a colour SHALL refresh the collection list as Refresh collection list does, after the change is stored. A browser holding the earlier list SHALL get the new one on its next page load instead of being told its copy is current. Every other page that shows the collection SHALL show the change on its next load. A tab already open keeps its colours until it is loaded again.

#### Scenario: Browser holding the old list
- **WHEN** a visitor loaded the collection list, an admin then saves a background colour, and the visitor reloads
- **THEN** the visitor's browser gets the full list again, with the new background

#### Scenario: Other pages
- **WHEN** an admin saves the background of divine01-seoyeon-317z, and a visitor then loads a profile that holds it, a list naming it and the activity page
- **THEN** each shows the new background

#### Scenario: Refresh fails after the save
- **WHEN** a colour is stored but the list cannot be refreshed
- **THEN** the page says the colour was saved and the list was not refreshed, and offers Refresh collection list

### Requirement: Refresh collection list
The Collections tab SHALL offer Refresh collection list, showing when the list last changed. It SHALL mark the list as changed now, later than any time a browser was given, so every browser's next load gets the list again. It SHALL write an audit entry. It SHALL change no collection data.

#### Scenario: Refresh
- **WHEN** an admin activates Refresh collection list
- **THEN** the shown time becomes now, the history lists the refresh, and a browser holding the list gets it again on its next load

#### Scenario: Twice in one second
- **WHEN** a refresh lands in the same second as the last change a browser was given
- **THEN** that browser still gets the list again on its next load

### Requirement: Collection history
The Collections tab SHALL show the latest 50 collection audit entries, newest first: colour saves, pins, resets, applied suggestions, refreshes and overrides Cosmo resolved, each with the admin or Cosmo, the time, and for a colour the slug, the old and new values, the pin and, for a suggestion, the member it came from. These entries name no account, so no account's audit log shows them.

#### Scenario: History
- **WHEN** an admin saves a text colour and another admin then refreshes the list
- **THEN** the history shows the refresh above the save, each with its admin and time

#### Scenario: Override Cosmo resolved
- **WHEN** the worker drops cream02-jiwoo-372z's background fill because it equals the source
- **THEN** the history lists the change with Cosmo in place of an admin, the old value #e07b36 and the new value #e07b36 with no override

### Requirement: Banner feed
The banner feed SHALL be a grid of tiles, one per profile that has a banner now, newest change first, 30 at a time with a control to load more. Banners set before their time was recorded SHALL come last. The feed shows only current banners: a replaced or removed banner's file is gone.

#### Scenario: Replaced banner
- **WHEN** rin.trades replaces his banner
- **THEN** the feed shows only the new one, at the top

### Requirement: Banner tile
The banner SHALL fill the tile's width at its own shape. Each tile SHALL show the banner (an image, or a muted looping video), the profile's nickname or address linked to its profile page, when it was set, and, when an account holds the profile, that account linked to its console page.

#### Scenario: New upload on top
- **WHEN** kaede.k sets a video banner on her profile and a moderator opens `/mod/banners`
- **THEN** the first tile plays it muted and looping, links to `/@kaede.k` and to kaede.k's console page

#### Scenario: Profile with no account
- **WHEN** a profile unlinked from its account still has a banner
- **THEN** its tile shows the banner and the profile link, and says no account holds it

### Requirement: Banner video playback
A video banner SHALL play only while its tile is on screen and pause when the tile leaves it, loading no more than its metadata before it first plays. Each video tile SHALL offer Play and Pause. Under a reduced-motion preference a video SHALL start still until Play is pressed.

#### Scenario: Scrolling the feed
- **WHEN** a moderator scrolls `/mod/banners` past a video tile
- **THEN** that video plays while its tile is on screen and pauses once it has scrolled away

#### Scenario: Pause
- **WHEN** a moderator presses Pause on a playing video tile
- **THEN** that video stays still, on screen or off, until Play is pressed

#### Scenario: Reduced motion
- **WHEN** a moderator whose system asks for reduced motion opens `/mod/banners`
- **THEN** every video tile shows its banner still, and pressing a tile's Play plays that video muted and looping

### Requirement: Remove a banner
Each tile SHALL offer Remove, which opens a reason field under that tile; the reason, up to 500 characters, is shown to the account. Removal SHALL clear the profile's banner, delete its file, and write an audit entry on the holding account naming the profile, the banner and the reason. It SHALL not be a sanction: it resolves no report and adds nothing to the account's sanctions. A moderator SHALL not remove a staff account's banner; an admin may remove anyone's.

#### Scenario: Remove
- **WHEN** a moderator removes spam.seller22's banner with the reason "explicit image"
- **THEN** the profile shows no banner, the file is deleted, the tile leaves the feed, and spam.seller22's audit log shows a banner removal by that moderator with the reason

#### Scenario: Banner changed meanwhile
- **WHEN** a moderator removes a banner that its owner replaced after the feed loaded
- **THEN** the removal is refused saying the banner changed, and the new banner stays

#### Scenario: Staff account
- **WHEN** a moderator who isn't an admin tries to remove an admin's or another moderator's banner
- **THEN** the removal is refused and the banner stays

#### Scenario: No account
- **WHEN** a moderator removes the banner of a profile no account holds
- **THEN** the banner and its file are gone, the audit entry names the profile, and no one is notified

### Requirement: Banner removal notice
Removing a banner from a profile an account holds SHALL notify that account in the bell, naming the profile and the reason. Like a sanction notice (see `web-notifications`) it SHALL lead with the shield tile, be listed under All, not be grouped, and have no setting to turn it off. Opening it SHALL go to that profile. A deleted account SHALL get no notice.

#### Scenario: Notified
- **WHEN** a moderator removes kaede.k's banner with the reason "someone else's artwork"
- **THEN** kaede.k's bell shows a shield row saying the banner of her profile was removed, with that reason, under All and not Trades or Lists

#### Scenario: Open the notice
- **WHEN** kaede.k opens that notification
- **THEN** it is read and the browser is at her profile page

### Requirement: Trade tracking tab
The Trade tracking tab SHALL be `/mod/trades` and its staff trade views at `/mod/trades/$tradeId`. Moderators and admins SHALL see it. Anyone else gets what Staff area is not found for everyone else says: the not-found surface, with no totals, trade or health data requested, and every read behind the tab refused as not found.

#### Scenario: Not staff
- **WHEN** a signed-in user without a moderator or admin role opens `/mod/trades` or `/mod/trades/1042`
- **THEN** the not-found surface is shown, and no totals, trade or health data is requested

#### Scenario: Server refuses others
- **WHEN** an account without a staff role calls a read behind Trade tracking directly
- **THEN** it is refused as not found and returns no data

#### Scenario: Moderator's strip
- **WHEN** a moderator opens `/mod/trades`
- **THEN** the strip includes Trade tracking and Message totals, with Trade tracking marked as current

### Requirement: Message totals tab
The Message totals tab SHALL be `/mod/messages`. Moderators and admins SHALL see it. Anyone else gets what Staff area is not found for everyone else says: the not-found surface, with no totals requested, and every read behind the tab refused as not found.

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/mod/messages`
- **THEN** the not-found surface is shown, and no totals are requested

#### Scenario: Not staff
- **WHEN** a signed-in user without a moderator or admin role opens `/mod/messages`
- **THEN** the not-found surface is shown, and no totals are requested

### Requirement: Totals range
Both tabs SHALL count per UTC day over the last 7, 30 or 90 days, today included, chosen on the page and kept in the URL. The default and the answer to any other value SHALL be 30 days. Each tab SHALL show its range's sum beside the days, and the time its totals were counted. Totals SHALL be at most 5 minutes old. A day with nothing in it SHALL show 0, not be left out.

#### Scenario: Range in the link
- **WHEN** a moderator picks 7 days on Trade tracking and reloads
- **THEN** the page still counts 7 days, ending with today in UTC

#### Scenario: Unknown range
- **WHEN** a link asks for 365 days
- **THEN** the tab counts 30 days

#### Scenario: Quiet day
- **WHEN** no offer was created on Oct 12 (UTC) within the range
- **THEN** Oct 12 shows 0 offers created

### Requirement: Offer totals
Trade tracking SHALL count offers per day: created, by the day sent; and accepted, declined, withdrawn, countered, expired and cancelled, by the day the offer reached that state. Cancelled offers SHALL also be split by cancel reason, including those cancelled by a block or a sanction. Staff are not parties, so the Block rule that hides this reason from the two accounts (see `web-moderation`) does not apply here.

#### Scenario: Totals for a range
- **WHEN** in the last 7 days 120 offers were sent, and 40 were accepted, 25 declined, 10 withdrawn, 15 countered, 20 expired and 6 cancelled, 2 of them by a block
- **THEN** the range's sums read 120 created, 40 accepted, 25 declined, 10 withdrawn, 15 countered, 20 expired and 6 cancelled, with 2 under the block reason

#### Scenario: Sent one day, answered the next
- **WHEN** an offer is sent on Oct 20 and declined on Oct 21 (UTC)
- **THEN** it counts as created on Oct 20 and declined on Oct 21

### Requirement: Trade totals
Trade tracking SHALL count trades per day: started, by the day accepted (the same events as offers accepted, so shown once), and completed, cancelled and failed, by the day each ended. Cancelled SHALL be split by reason: by a party, by agreement, an objekt left the wallet, an objekt can't be transferred, and expired. Failed SHALL be split into broken and expired.

#### Scenario: Cancel reasons
- **WHEN** on Oct 22 one trade is cancelled by a party, one by agreement and one because an objekt left the wallet
- **THEN** Oct 22 shows 3 cancelled: 1 by a party, 1 by agreement and 1 objekt left the wallet

#### Scenario: Failed two ways
- **WHEN** in the range one trade failed when a leg broke and two failed at their expiry
- **THEN** the range shows 3 failed: 1 broken and 2 expired

### Requirement: Time to complete
Trade tracking SHALL show, for the trades completed in the range, the time from accept to completed as a median and a 90th percentile, and how many trades they cover. A trade that completed with a confirmed leg (see `web-verified-trades`) SHALL count. With no completed trade in the range, both SHALL read as no data, not 0.

#### Scenario: Median and 90th percentile
- **WHEN** 10 trades completed in the range, taking 1, 2, 2, 3, 4, 5, 6, 8, 20 and 30 hours from accept
- **THEN** the tab shows a median of 4.5 hours and a 90th percentile of 21 hours, over 10 trades

#### Scenario: None completed
- **WHEN** no trade completed in the range
- **THEN** both values read as no data

### Requirement: Needs attention
Trade tracking SHALL list each trade that needs a look, once, with every reason that applies:
- in progress 7 or more days after accept;
- failed in the range;
- a waiting leg whose objekt left the giver, with when it breaks;
- a waiting leg whose objekt can't be transferred;
- a wrong copy waiting on the receiver;
- a request to cancel waiting on an answer.

The last four count only while the trade is in progress. Oldest accept first; each row opens its staff trade view.

#### Scenario: Stalled trade appears
- **WHEN** T-1042 was accepted 8 days ago and is still in progress
- **THEN** it is in the list marked stalled, and selecting it opens `/mod/trades/1042`

#### Scenario: Not stalled yet
- **WHEN** T-1050 was accepted 6 days ago, is in progress and has nothing else pending
- **THEN** it is not in the list

#### Scenario: One row, several reasons
- **WHEN** T-1042 is stalled and a wrong copy waits on its receiver
- **THEN** T-1042 shows once, marked stalled and wrong copy waiting

#### Scenario: Request the trade outlived
- **WHEN** T-516 completed while a request to cancel it was still pending
- **THEN** T-516 is not in the list for that request

#### Scenario: Away leg
- **WHEN** a leg of in-progress T-1060 has an objekt that left the giver 30 hours ago
- **THEN** T-1060 is listed with the objekt away and the time it breaks, 42 hours from now

### Requirement: Repeat breakers
Trade tracking SHALL list the accounts at fault in two or more trades that failed in the range, most first. Fault SHALL follow the rule behind the unfinished count in `web-verified-trades` (Reputation, and Fault in a failed money trade), so the two never disagree. A trade cancelled with nothing sent harms no one and SHALL not count. Each row SHALL link to the account's console page.

#### Scenario: Two failures
- **WHEN** rin.trades was at fault in two failed trades in the range
- **THEN** rin.trades is listed with 2, linked to `/mod/reports/` for that account

#### Scenario: The other side is not listed
- **WHEN** kaede.k delivered everything in two trades that failed because the partner never sent
- **THEN** kaede.k is not listed

#### Scenario: Cancelled before anything was sent
- **WHEN** yyn_shop sold reserved objekts in two trades that were then cancelled because an objekt left the wallet, before either side sent anything
- **THEN** yyn_shop is not listed for them

#### Scenario: Once is not repeat
- **WHEN** yyn_shop was at fault in one trade in the range
- **THEN** yyn_shop is not listed

#### Scenario: Stopped sending in a money trade
- **WHEN** yyn_shop was to be paid in two trades that failed while only yyn_shop still owed an objekt
- **THEN** yyn_shop is not listed for them

### Requirement: Tracker health
Trade tracking SHALL show how far the indexer has read the chain and whether it is behind, as the trade verifier already records and judges it (see Indexer delay in `web-verified-trades`), and when the verifier last ran. When the stored reading can't be read, the section SHALL say the state is unknown. It SHALL never show a time it did not read.

#### Scenario: Indexer behind
- **WHEN** the indexer has recorded nothing past 14:02 and it is now 15:30
- **THEN** the section shows the indexer as behind, read up to 14:02, about 1 hour 28 minutes ago

#### Scenario: Caught up
- **WHEN** the indexer has read the chain to 40 seconds ago
- **THEN** the section shows it as caught up

#### Scenario: Reading unavailable
- **WHEN** the stored reading can't be read
- **THEN** the section says the indexer state is unknown, with no time

### Requirement: Go to trade
Trade tracking SHALL offer a field that opens a trade's staff view by its number, written as `T-1042` or `1042`. A number with no trade SHALL say no trade has that number and stay on the tab.

#### Scenario: Open by number
- **WHEN** a moderator enters "T-1042"
- **THEN** `/mod/trades/1042` opens

#### Scenario: No such trade
- **WHEN** a moderator enters "T-99999" and no such trade exists
- **THEN** the tab says no trade has that number, and stays on Trade tracking

### Requirement: Staff trade view
`/mod/trades/$tradeId` SHALL show a trade to staff: its number, status and cancel reason; both accounts, each linked to its console page; each leg's objekt, giver, receiver, state, and for a verified leg its transaction hash linked to the chain explorer and time; each wrong copy with its serial, state and how it was decided; each request to cancel with who asked, when and its answer; and a dated timeline. A trade that doesn't exist SHALL show not found.

#### Scenario: Failed trade
- **WHEN** a moderator opens failed T-1042, where binary.bin's leg verified and the user's broke
- **THEN** the view shows both accounts linked to their console pages, binary.bin's leg Verified with its hash linking to the explorer, the other leg broken, and a timeline from Accepted to Failed

#### Scenario: Unknown trade
- **WHEN** a moderator opens `/mod/trades/99999`
- **THEN** the not-found surface is shown

### Requirement: Trade tracking layout
Trade tracking SHALL read top to bottom: Tracker health as one strip; the range's figures as tiles; offers sent and trades completed per day as two bar charts; why offers were cancelled; Needs attention as a table; Repeat breakers. Its header SHALL hold the range control, Go to trade and when the totals were counted. Each chart SHALL also give its days and counts to a screen reader.

#### Scenario: Opening the tab
- **WHEN** a moderator opens `/mod/trades` while the indexer is behind
- **THEN** the behind strip comes first, then the tiles, the two charts, the cancel reasons, Needs attention and Repeat breakers

### Requirement: Staff trade view layout
The staff trade view SHALL show its header (number, status, when accepted, both accounts with any active sanction), a line saying offer notes and chat are not shown, then the legs as a table, and the timeline beside the legs on a wide screen and below them on a narrow one.

#### Scenario: Narrow screen
- **WHEN** a moderator opens a trade on a phone
- **THEN** the legs come first and the timeline follows them

### Requirement: Staff trade view carries no user-written text
The staff trade view and its read SHALL carry no offer note, no message text and no excerpt content, for any trade and any staff role. A note the reporter wrote stays on the report in the console.

#### Scenario: Offer note hidden
- **WHEN** a moderator opens T-1042, whose offer was sent with the note "send first pls"
- **THEN** neither the page nor its response carries that note or any message of the conversation

### Requirement: Attached trades link to the staff view
On a console account page, each trade attached to a report SHALL link from its number to its staff trade view.

#### Scenario: From a report
- **WHEN** a moderator opens spam.seller22's page, where a report carries T-1042, and selects T-1042
- **THEN** `/mod/trades/1042` opens

### Requirement: Message totals
Message totals SHALL count per day: messages sent (text and cards; offers are counted on Trade tracking), conversations started (by their first message or offer), scam-phrase flags by category, reports filed against an account by reason, and sanctions issued by type. Each SHALL show its range's sum.

#### Scenario: Totals for a range
- **WHEN** in the last 30 days 4,200 messages were sent, 310 conversations started, 18 send-first and 7 outside-payment flags were recorded, 12 reports filed and 3 sanctions issued
- **THEN** the range's sums show those numbers

#### Scenario: Conversation opened but never used
- **WHEN** a user opens a conversation with Message and sends nothing
- **THEN** no conversation is counted as started

### Requirement: Most-flagged accounts
Message totals SHALL list up to 20 accounts with the most scam-phrase flags in the range, most first, each with its count per category and a link to its console page.

#### Scenario: Top account
- **WHEN** spam.seller22 has 9 send-first and 4 outside-payment flags in the range, more than anyone else
- **THEN** spam.seller22 heads the list with 9 and 4, linked to its console page

### Requirement: Message totals carry no text
Message totals and its reads SHALL return counts, categories, reasons, sanction types and account names only. They SHALL carry no message text, card contents, offer notes, report notes, excerpt content or sanction reasons. This keeps the Roles rule in `web-moderation`: no role reads a conversation except through a shared excerpt.

#### Scenario: Message tab returns no text
- **WHEN** an admin opens Message totals over a range in which spam.seller22 sent "send first pls, pay to wise"
- **THEN** the page and every response behind it hold the flag counts for spam.seller22, and no part of that message's text

### Requirement: Message totals layout
Message totals SHALL show one tile per measure (messages, conversations started, scam-phrase flags, reports filed, sanctions issued), each with its range sum and a bar chart per day, a tile with flags by category, and the most-flagged accounts below them as a table. Each chart SHALL also give its days and counts to a screen reader.

#### Scenario: Reading the tiles
- **WHEN** a moderator opens `/mod/messages` for 30 days
- **THEN** each tile shows its 30-day sum and 30 bars, and a screen reader can read each day's count

### Requirement: Cosmo media summary
The Collections tab SHALL show one line about the Cosmo sessions users connected (see `web-cosmo-session`): how many are live, how many are signed out, when the latest sync finished, and how many collections have recorded media. It SHALL carry counts and that one time only, never a nickname, address or user. Only admins SHALL see it.

#### Scenario: Summary
- **WHEN** 12 sessions are live, 2 are signed out, the latest sync finished 5 minutes ago and 840 collections have recorded media, and an admin opens `/mod/collections`
- **THEN** the tab reads 12 connected · 2 signed out · last sync 5 minutes ago · 840 collections with media

#### Scenario: None connected
- **WHEN** no user has connected a Cosmo account
- **THEN** the line says no Cosmo account is connected

#### Scenario: Moderator's request
- **WHEN** a moderator who isn't an admin sends a request for the summary
- **THEN** it is refused, and no count is returned

### Requirement: Cosmo's colour
Cosmo's text colour for a collection SHALL be the one recorded from connected accounts' reads, unknown while none is recorded. Cosmo's background colour SHALL be the source's background.

#### Scenario: Text colour not yet read
- **WHEN** no connected account's read has recorded a text colour for atom01-heejin-322z
- **THEN** its Cosmo text colour is unknown, and its row shows none

### Requirement: Pinned and fill colours
Each staff colour, text or background, SHALL be either pinned or a fill, and a pin SHALL exist only on an overridden colour. A pinned colour SHALL be shown whatever Cosmo's colour is, and only staff SHALL change it. A fill equal to Cosmo's colour, ignoring letter case and surrounding spaces, SHALL be dropped, showing Cosmo's colour as 6 lowercase hex digits after `#`. A fill that differs SHALL stay shown, and Differs from Cosmo SHALL list its collection.

#### Scenario: Fill that Cosmo confirms
- **WHEN** cream02-jiwoo-372z has the unpinned staff background #e07b36 over the source "#E07B36 "
- **THEN** within 10 minutes its override is gone, its cards show #e07b36, and Overrides only no longer lists it

#### Scenario: Fill that Cosmo contradicts
- **WHEN** cream02-jiwoo-373z has the unpinned staff text colour #000000 and Cosmo's recorded text colour is #2d1f17
- **THEN** its cards keep showing #000000 and Differs from Cosmo lists it

#### Scenario: Pinned colour
- **WHEN** divine01-seoyeon-317z has the pinned staff background #df2e37 over the source #FF7477
- **THEN** its cards show #df2e37, and Differs from Cosmo does not list it

#### Scenario: Fill with no Cosmo read
- **WHEN** atom01-heejin-322z has the unpinned staff text colour #ffffff and no text colour is recorded for it
- **THEN** its cards show #ffffff and Differs from Cosmo does not list it, until a read records one

### Requirement: Differs from Cosmo
The collections table SHALL offer Differs from Cosmo, which narrows it to the collections with a fill that differs from Cosmo's colour, and shows how many collections there are. Each listed colour SHALL offer Pin (keep the staff colour) and Reset (take Cosmo's colour); either SHALL remove it from the filter and write an audit entry. With none left it SHALL say staff and Cosmo agree on every unpinned colour.

#### Scenario: Nothing left
- **WHEN** every unpinned staff colour equals Cosmo's colour or has none recorded
- **THEN** Differs from Cosmo lists nothing and says staff and Cosmo agree

### Requirement: Differs from Cosmo groups
Differs from Cosmo SHALL group, per colour, the collections of one collection number (same artist, season and number) that share both the staff colour and Cosmo's colour, showing each group once with its members. Pin or Reset on a group SHALL apply to every member, each writing its own audit entry. A member that changed since the list loaded SHALL be left as it is and named as skipped. A member decided apart from its group is changed with Edit or Reset on its own row.

#### Scenario: Keep mine
- **WHEN** ten Cream02 373Z members have the unpinned staff text colour #000000, each with the recorded text colour #2d1f17, and an admin pins that group
- **THEN** all ten keep #000000, the group leaves the filter, and the history lists ten pins with the admin and the time

#### Scenario: Use Cosmo
- **WHEN** ten Cream02 373Z members have the unpinned staff text colour #000000, each with the recorded text colour #2d1f17, and an admin resets that group
- **THEN** all ten show #2d1f17 on their next load, the filter no longer lists the group, and the history holds ten resets

#### Scenario: Members that differ inside one number
- **WHEN** some Cream02 376Z members have a fill of #000000 against Cosmo's #ffffff, and others a fill of #ffffff against Cosmo's #000000
- **THEN** Differs from Cosmo shows two 376Z groups, and pinning one leaves the other listed

#### Scenario: Member changed meanwhile
- **WHEN** an admin resets a group while another admin has already pinned one of its members
- **THEN** that member keeps its pinned colour, the result names it as skipped, and the other members are reset

### Requirement: Suggested colour for unread members
The collections table SHALL offer Suggestions, with its count, listing each collection number where every member with a recorded text colour agrees on it (ignoring letter case) and some unread member shows a different text colour. An unread member has no recorded text colour and no staff text colour. Each suggestion SHALL name the read members, the colour and the unread members it would change. Nothing SHALL change for an unread member until an admin applies a suggestion.

#### Scenario: One member read
- **WHEN** atom02-kimlip-369z has the recorded text colour #2d1f17, and atom02-haseul-369z has none recorded, shows #ffffff and has no staff colour
- **THEN** Suggestions offers #2d1f17 for atom02-haseul-369z, naming atom02-kimlip-369z, and atom02-haseul-369z keeps #ffffff until an admin applies it

### Requirement: Apply a suggestion
Apply SHALL store the suggested colour as an unpinned staff text colour on each unread member it names, each with an audit entry naming the admin and the read members the colour came from. A member that is no longer unread SHALL be skipped and named.

#### Scenario: Apply
- **WHEN** an admin applies #2d1f17 suggested from atom02-kimlip-369z to atom02-haseul-369z
- **THEN** atom02-haseul-369z shows #2d1f17 as an unpinned staff colour over #ffffff, and the history lists the save with the admin and atom02-kimlip-369z as its origin

#### Scenario: Read arrives before Apply
- **WHEN** a read records a text colour for atom02-haseul-369z after the suggestion loaded, and an admin then applies it
- **THEN** atom02-haseul-369z is skipped and named, and nothing is stored for it

#### Scenario: Applied, then a read agrees
- **WHEN** atom02-haseul-369z has the unpinned staff text colour #2d1f17 from a suggestion and a read records #2D1F17 for it
- **THEN** within 10 minutes its override is gone, its cards still show #2d1f17, and the history names Cosmo

#### Scenario: Applied, then a read disagrees
- **WHEN** atom02-haseul-369z has the unpinned staff text colour #2d1f17 from a suggestion and a read records #000000 for it
- **THEN** its cards keep showing #2d1f17 and Differs from Cosmo lists it

#### Scenario: Read members disagree
- **WHEN** Cream02 376Z members recorded both #000000 and #ffffff
- **THEN** Suggestions offers nothing for 376Z
