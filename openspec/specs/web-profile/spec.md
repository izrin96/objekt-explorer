# web-profile Specification

## Purpose
A Cosmo profile on `apps/web`: what an address owns, pinned and locked, at any date, plus
its trades and collection progress.

## Requirements

### Requirement: Profile layout and privacy
`/@<nickname>` SHALL resolve a nickname or address to a profile, show its banner, identity,
linked socials when the owner allows, four summary counts and tabs for Collection, Activity
History (at `/@<nickname>/trades`), Progress and Lists, and for its owner Grids (see `web-grids`). Every profile SHALL show in full to every visitor, Grids aside. The owner SHALL see an Edit action opening the profile edit dialog.
An unknown nickname SHALL show the not-found surface.

#### Scenario: Private profile
- **WHEN** a visitor opens a profile that was marked private before this change
- **THEN** the full profile shows, with its objekts, pins and transfers

#### Scenario: Tabs
- **WHEN** a visitor opens any page of a profile that is not their own
- **THEN** the tabs are Collection, Activity history, Progress and Lists, and there is no Statistics tab

### Requirement: Owned collection with pins and locks
The Collection tab SHALL list owned objekts with serials, loading more as the user scrolls,
in the profile's configured column count when set. Pinned objekts SHALL appear first in the
grid in the owner's order; the owner SHALL reorder them by drag in place and by Move up /
Move down in the card menu, and pin, unpin, lock and unlock objekts singly and in batch from
the selection bar. Locked objekts SHALL carry a lock mark; the lock filter SHALL cycle all,
only locked, only unlocked. Visitors SHALL see pins and locks but no actions.

#### Scenario: Reorder persists
- **WHEN** the owner drags the third pin to the first position and reloads
- **THEN** it is still first

#### Scenario: Lock tri-state
- **WHEN** the user cycles the lock filter twice from all
- **THEN** the URL is `locked=false` and only unlocked objekts show

### Requirement: Checkpoint view
The toolbar SHALL offer a date; choosing one SHALL put `at=<date>` on the URL and show the
objekts the address held at the end of that day, hide every mutating action and every pin
and lock mark, and keep the date across filter changes until cleared.

#### Scenario: Checkpoint hides actions
- **WHEN** the owner sets a checkpoint
- **THEN** pins no longer lead the grid, cards carry no pin or lock marks, and selecting cards offers no actions

### Requirement: Message from a profile
A profile whose address is linked to an account other than the viewer's SHALL offer Message in its header, under the rules in `web-chat`. A conversation started here carries no card, so it lands in the recipient's Requests. A profile with no linked account, and the viewer's own profile, SHALL show no Message.

#### Scenario: Unlinked address
- **WHEN** a visitor opens the profile of an address no account has linked
- **THEN** the header shows no Message action

### Requirement: Reputation on a profile
A profile whose header shows the linked account SHALL show that account's reputation line (see `web-verified-trades`). A profile whose address no account has linked SHALL show none.

#### Scenario: Unlinked address
- **WHEN** a visitor opens the profile of an address no account has linked
- **THEN** no reputation line is shown

### Requirement: Show my matches on a profile
On someone else's profile, a signed-in viewer SHALL have a Show my matches toggle in the Collection filter bar, off by default. On, the grid SHALL keep only the transferable objekts the profile holds whose collection is on any of the viewer's want lists, whatever each list's Open to, together with the filters. The shown count, selection bar, Add to list and Discord format SHALL read only those. The matches SHALL load only while the toggle is on.

#### Scenario: Turn it on
- **WHEN** a signed-in viewer opens a profile holding 1,200 objekts, 40 transferable ones in 12 collections on the viewer's want list "binary hunt", and turns on Show my matches
- **THEN** the grid shows only those 40 objekts and the count beside the toggle reads "12 you want"

#### Scenario: Not transferable
- **WHEN** the profile holds a copy of a wanted collection that cannot be transferred
- **THEN** that copy is not among the matches

#### Scenario: Buying-only want list
- **WHEN** the viewer's only want list holding a collection is open to buying only
- **THEN** the profile's transferable copies of that collection still match

### Requirement: Profile matches count
Beside the toggle, "N you want" SHALL count the matched collections and open "Matched with your lists", naming each want list behind them.

#### Scenario: Lists behind the count
- **WHEN** the matches come from want lists "binary hunt" and "SSS wants" and the viewer opens the count
- **THEN** the popover names both lists

### Requirement: Profile matches while loading or refused
While the matches load, the toggle SHALL show a spinner and the grid its loading skeleton. A refusal SHALL show its reason beside the toggle, and the grid SHALL stay hidden while the refusal stands, rather than show the collection unnarrowed.

#### Scenario: Loading
- **WHEN** the viewer turns the toggle on and the matches have not arrived
- **THEN** the grid shows its loading skeleton, not the whole collection

#### Scenario: Refused
- **WHEN** the matches request is refused for too many requests
- **THEN** the reason shows beside the toggle and no grid shows

### Requirement: Nothing matches on a profile
When no objekt matches, the page SHALL read "Nothing here matches your lists" with Show all, which turns the toggle off. It SHALL wait until every page of the collection has loaded before saying so.

#### Scenario: Nothing matches
- **WHEN** the viewer turns it on and, with every page loaded, none of the profile's objekts match
- **THEN** the page reads "Nothing here matches your lists" and Show all brings the whole collection back

#### Scenario: Pages still loading
- **WHEN** the first page holds no match and later pages are still loading
- **THEN** the grid shows its loading skeleton until the last page is in

### Requirement: Where profile matches show
The toggle SHALL NOT show on any of the viewer's own profiles, to a signed-out visitor, at a checkpoint (`at=<date>`), or on the Spin address.

#### Scenario: Own profile
- **WHEN** a signed-in user opens a profile at an address linked to their account
- **THEN** the Collection filter bar has no Show my matches toggle

#### Scenario: Checkpoint
- **WHEN** the viewer sets a checkpoint on someone else's profile
- **THEN** the toggle is gone and the grid shows the past state unnarrowed

### Requirement: Edit a profile bio
The profile edit dialog SHALL offer a Bio field for that Cosmo profile, holding at most 160 characters, with a counter as the limit nears. On save, the bio SHALL be stored as plain text, cleaned as Bio text as typed says. A bio left empty, or holding only spaces or invisible characters, SHALL be removed. Each linked profile SHALL keep its own bio. A save that leaves the field untouched SHALL keep the stored bio.

#### Scenario: Set a bio
- **WHEN** the owner of kaede.k types "WTT Wonder Season only\nDMs open after 6pm KST" in Bio and saves
- **THEN** the profile's bio is those two lines

#### Scenario: Clear a bio
- **WHEN** the owner deletes all the text in Bio and saves
- **THEN** the profile has no bio

#### Scenario: Over the limit
- **WHEN** the owner pastes 200 characters into Bio
- **THEN** the field holds the first 160, and a save stores no more than 160

#### Scenario: Banner change keeps the bio
- **WHEN** the owner saves a new banner without touching Bio
- **THEN** the bio is unchanged

#### Scenario: A stale tab keeps the newer bio
- **WHEN** the owner changes the bio in one tab, then saves only a new banner from a dialog opened earlier in another tab
- **THEN** the bio is the one saved in the first tab

#### Scenario: Invisible text is no bio
- **WHEN** the owner saves a bio holding only zero-width spaces
- **THEN** the profile has no bio

#### Scenario: Two profiles, two bios
- **WHEN** an account links kaede.k and kaede.alt and sets a bio only on kaede.k
- **THEN** kaede.alt shows no bio

### Requirement: Bio text as typed
A saved bio SHALL keep indentation, the first line's included, runs of blank lines and rows of filler characters (such as the blank Braille cell U+2800 or the Hangul filler U+3164) as typed, since owners decorate with them. Saving SHALL remove only spaces at line ends, blank lines at the very start and end, control characters and text-direction marks, and SHALL turn a tab into a space.

#### Scenario: Decoration kept
- **WHEN** the owner saves a bio whose first line is indented, with three blank lines and a row of blank Braille cells between two lines of text
- **THEN** the stored bio is that text unchanged, and the header shows its indentation, blank lines and filler row

#### Scenario: Text-direction marks removed
- **WHEN** the owner saves a bio holding a right-to-left override mark (U+202E)
- **THEN** the stored bio has the mark removed and the rest unchanged

### Requirement: Show a profile bio
A profile with a bio SHALL show it in the header, under the identity, to every visitor, while the profile shows its account. Line breaks SHALL show as written. The text SHALL show as plain text: markup is not rendered, a URL is not a link, and the bio is never translated. A profile whose address no account has linked SHALL show no bio. A profile with no bio SHALL show nothing in its place.

#### Scenario: Visitor sees the bio
- **WHEN** a signed-out visitor opens `/@kaede.k`, whose bio is set
- **THEN** the header shows the bio under the identity, line breaks intact

#### Scenario: URL stays text
- **WHEN** a bio holds "see https://example.com"
- **THEN** the URL shows as text and is not a link

#### Scenario: Unlinked address
- **WHEN** a visitor opens the profile of an address whose account unlinked it after setting a bio
- **THEN** the header shows no bio

#### Scenario: Markup stays text
- **WHEN** a bio holds "<b>hi</b> **bold**"
- **THEN** the header shows those characters as typed

### Requirement: A bio leaves with its account
A profile's bio SHALL be removed whenever its address leaves the account that holds it: when the owner unlinks it, when staff unlink it or move it to another account, and when the account is deleted. An account that links the address afterwards SHALL start with no bio.

#### Scenario: Unlink, then delete
- **WHEN** rin.trades sets a bio on rin.t, unlinks rin.t, deletes the account, and another account links rin.t once it may
- **THEN** rin.t shows no bio under the new account

#### Scenario: Staff move
- **WHEN** an admin moves kaede.k from kaede.k's old account to the new one
- **THEN** kaede.k has no bio until the new account sets one

### Requirement: Spin outcomes in Activity history
The Activity history tab SHALL show each spin's outcome in its spin rows and, in the All view, fold a spin's reward into its spin row, as `web-spin-results` describes, in either sort order and at a checkpoint. A reward minted after the checkpoint date SHALL still show, since the outcome belongs to the spin.

#### Scenario: Oldest first
- **WHEN** the tab is sorted oldest first and holds a spin and its reward
- **THEN** one row shows the spin and its reward

#### Scenario: Checkpoint just after a spin
- **WHEN** the checkpoint date ends between a spin and its reward
- **THEN** the spin row shows the reward, while the reward's own mint row is not listed

### Requirement: Activity history tab
The Activity history tab SHALL list the profile's transfers by type (all, mint, received, sent, spin)
with paging, to every visitor.

#### Scenario: Hidden transfers
- **WHEN** a visitor opens Activity history of a profile that hid its transfers before this change
- **THEN** the tab lists its transfers

### Requirement: Old Statistics links
`/@<nickname>/stats` SHALL lead to `/@<nickname>/progress` with every filter and the checkpoint of the link kept. The old address SHALL NOT stay behind in the history, so Back returns to the page before it.

#### Scenario: Link with filters
- **WHEN** a visitor opens `/@kaede.k/stats?member=SeoYeon&season=Atom01`
- **THEN** they land on `/@kaede.k/progress?member=SeoYeon&season=Atom01` with SeoYeon's table open, holding only Atom01

#### Scenario: Welcome picked on the old tab
- **WHEN** a visitor opens an old link with `class=Welcome`
- **THEN** the Progress tab shows a Class: Welcome chip that can be removed, and the empty state of "Nothing to measure" in place of the member list

#### Scenario: Unknown nickname
- **WHEN** a visitor opens `/@<nickname>/stats` for a nickname that does not exist
- **THEN** the not-found surface shows

### Requirement: Collected count
On the Progress tab, collected SHALL count each collection once, however many copies the profile holds, out of the collections in scope of the filters. The Welcome and Zero classes and collections marked unobtainable SHALL NOT count, on either side.

#### Scenario: Progress excludes Welcome
- **WHEN** an address owns Welcome-class objekts
- **THEN** Progress totals do not count them

#### Scenario: Three copies
- **WHEN** a profile holds three copies of one collection
- **THEN** it adds 1 to collected and 3 to objekts held

### Requirement: Held count
On the Progress tab, objekts held SHALL count every copy the profile holds that the filters let through, of every class, Welcome and Zero included.

#### Scenario: Same as the header
- **WHEN** no filter is set
- **THEN** the overall objekts held equals the "objekts owned" count in the profile's header

#### Scenario: Only transferable
- **WHEN** Transferable is on and the profile's only copy of a collection cannot be transferred
- **THEN** that copy adds to neither held nor collected, and the collection still counts as one to collect

### Requirement: Objekts with several members
An objekt with two or more members SHALL count once in the row of each of its members, in collected and in held, and once in every overall count. So the rows can add up to more than the overall count.

#### Scenario: A unit objekt
- **WHEN** a profile's only objekt is one copy of a unit objekt of three members
- **THEN** each of the three rows shows 1 collected and 1 held, and the overall counts show 1 collected and 1 held

### Requirement: Rounding a percent
Every percent on the Progress tab SHALL round down, so 100% shows only when nothing that counts is left to collect. Where nothing counts, a dash SHALL show in place of the percent.

#### Scenario: One left
- **WHEN** a member has 2,999 of 3,000 collected
- **THEN** their row reads 99.9%, not 100.0%

#### Scenario: An exact percent
- **WHEN** a member has 23 of 40 collected, and 29 of 50 in one season
- **THEN** their row reads 57.5%, not 57.4%, and that season's Total reads 58%, not 57%

### Requirement: Overall row
The member list SHALL open with an Overall row in the columns of the members: the percent collected, larger than a member's, with a thicker neutral bar, collected out of total, and held. All SHALL follow the filters. With exactly one member picked, whose row says the same, there SHALL be no Overall row.

#### Scenario: One season
- **WHEN** the visitor picks season Binary02
- **THEN** the Overall row shows the percent, collected and held of Binary02 only

#### Scenario: One member picked
- **WHEN** the visitor picks only SeoYeon in the Member filter
- **THEN** the list holds SeoYeon's row and no Overall row

### Requirement: Overall by season and by class
Pressing the Overall row SHALL open two lists directly under it, "By season" and "By class", and pressing it again SHALL close them. Each line SHALL show the name, a neutral bar, the percent collected, and collected out of total, over every collection in scope. Each list SHALL add up to the Overall row. Overall and the members SHALL share one open row: opening one closes the other. The address SHALL name it as `open=Overall`, with the same rules as an open member.

#### Scenario: Open Overall
- **WHEN** a visitor presses the Overall row, which reads 7,066/17,440
- **THEN** both lists show under it, the collected counts of each add up to 7,066 and the totals to 17,440, and the row has not moved on the screen

#### Scenario: Then a member
- **WHEN** Overall is open and the visitor presses Kotone
- **THEN** the two lists close and Kotone's table opens

#### Scenario: Shared link with one member picked
- **WHEN** a visitor opens a link with `open=Overall` and `member=Kotone`
- **THEN** there is no Overall row, and Kotone's table is open

### Requirement: Held by season in Overall
Each line of "By season" SHALL also show the objekts held of that season, and these SHALL add up to the Overall row's held. A season in which the profile holds only objekts that do not count, such as Welcome, SHALL be listed too, with a dash for the percent. "By class" SHALL show no held count.

#### Scenario: Several copies
- **WHEN** a profile's only objekts of Atom01 are three copies of one collection
- **THEN** the Atom01 line adds 1 to collected and reads 3 held

#### Scenario: Two seasons
- **WHEN** a profile holds 300 objekts of Atom01 and 100 of Binary01, and none of another season
- **THEN** those lines read 300 held and 100 held, every other line reads 0 held, and the Overall row reads 400 held

### Requirement: Order of seasons and classes in Overall
"By season" SHALL go by artist in the site's order, the newest season of each first. "By class" SHALL go in the order of the Class filter.

#### Scenario: Every artist at once
- **WHEN** Overall is open with no artist picked
- **THEN** "By season" goes from the newest season of tripleS and ARTMS, which share season names, to Atom01, and then from idntt's newest to its oldest

### Requirement: Member list
Below the filters, the Progress tab SHALL list every member that has a collection in scope, highest percent first; members on the same percent go by the larger total, then by member order. Each row SHALL show the member's name and colour, a thin bar, the percent, collected out of total, and held. A former member SHALL be listed only when picked in the Member filter.

#### Scenario: Best first
- **WHEN** a profile has 61.0% of Kaede, 90.0% of Kotone and 0% of Lynn
- **THEN** Kotone is above Kaede, and Lynn is listed at 0.0% below both

#### Scenario: A member with nothing in scope
- **WHEN** the visitor picks season Atom01, in which SeoAh has no collection
- **THEN** SeoAh has no row

### Requirement: Member filter narrows the list
The Member filter SHALL only choose which members are listed. With exactly one member picked, that member's table SHALL be open, whatever member the address names, and the row SHALL offer no way to close it. With several picked, no table SHALL open by itself.

#### Scenario: One picked
- **WHEN** a visitor opens `/@kaede.k/progress?member=SeoYeon`
- **THEN** the list holds SeoYeon only, with their table open

#### Scenario: Several picked
- **WHEN** a visitor picks SeoYeon and JiWoo
- **THEN** the list holds those two rows, both closed, and an objekt of both counts once in the overall count

#### Scenario: Filter cleared
- **WHEN** a visitor on `?member=SeoYeon` opens no cell and clears the Member filter
- **THEN** every member is listed and no table is open

### Requirement: One open member
Pressing a member's row SHALL open that member's table directly under it, and pressing it again SHALL close it. At most one table SHALL be open: opening another closes the first and any open cell. The pressed row SHALL stay where it is on the screen.

#### Scenario: Another member
- **WHEN** Kotone's table is open with a cell's objekts showing, and the visitor presses Lynn, further down
- **THEN** Kotone's table and objekts close, Lynn's table opens with no cell open, and Lynn's row has not moved on the screen

### Requirement: Season and class table
A member's table SHALL have a row per season, newest first, and a column per class, holding only the seasons and classes in which the member has a collection in scope. Welcome and Zero SHALL have no column. A Total column and a Total row SHALL show the percent over collected out of total, and only they show a percent. The table's overall total SHALL equal the member's row.

#### Scenario: A class filter
- **WHEN** the visitor picks class First with a table open
- **THEN** the table keeps the First and Total columns, and its totals are the member's row under that filter

### Requirement: Table cell
A cell SHALL show collected out of total with a thin bar under it, or a check in the bar's place once all that count are collected. The check SHALL NOT be green, which means verified. Where the member has no collection in scope of that class and season, a dash SHALL show, and it SHALL NOT be pressable.

#### Scenario: Only unobtainable ones missing
- **WHEN** a profile holds 7 of the 8 collections of a cell and the eighth is unobtainable
- **THEN** the cell reads 7/7 with the check

#### Scenario: Nothing but unobtainable ones
- **WHEN** every collection of a cell is unobtainable
- **THEN** the cell reads 0/0 with no bar and no check, and can still be opened

#### Scenario: No such class
- **WHEN** a member has Premier objekts in Cream02 but none in Atom01
- **THEN** their Atom01 row shows a dash under Premier

### Requirement: Objekts of a cell
Pressing a cell SHALL show the objekts of that season and class below the table, by collection number, and mark the cell; pressing it again SHALL hide them. Objekts the profile does not hold SHALL be faded, a held one SHALL carry its number of copies when more than one, and an unobtainable one SHALL say so. While a table is open with no cell open, a line under it SHALL say to pick a cell.

#### Scenario: Open a cell
- **WHEN** the visitor presses Binary02 First, which reads 12/20
- **THEN** 20 cards show below the table under the heading "Binary02 First", 8 of them faded

#### Scenario: Another cell
- **WHEN** the visitor then presses Atom02 Double
- **THEN** its objekts take the place of the first ones, and only Atom02 Double is marked

### Requirement: Missing only
Above the cards of an open cell, a Missing only switch, off by default, SHALL hide the objekts the profile holds. It SHALL keep unobtainable ones the profile lacks, marked as such. It SHALL stay as set while the visitor moves between cells and members, and SHALL be off again after a reload.

#### Scenario: Complete cell
- **WHEN** Missing only is on and the visitor opens a cell in which the profile holds every objekt
- **THEN** "Nothing missing here." shows in place of the cards, and the switch stays in reach

#### Scenario: Only unobtainable ones missing
- **WHEN** Missing only is on and a complete cell lacks one unobtainable objekt
- **THEN** that one card shows, marked Unobtainable, and the cell keeps its check

### Requirement: Open member and cell on the address
The address SHALL name the open member and the open cell, so opening it again, or coming back to it with Back, SHALL show the same table and objekts. Opening and closing SHALL NOT add history entries, as with filters. Changing or resetting the filters SHALL keep both on the address.

#### Scenario: Shared link
- **WHEN** a visitor opens SeoYeon and then Binary02 First, and sends the address to someone
- **THEN** that person sees SeoYeon's table open with the Binary02 First objekts below it

#### Scenario: Back
- **WHEN** a visitor with a cell open goes to the Collection tab and presses Back once
- **THEN** the same table and objekts are open

### Requirement: A shared link scrolls to the open member
When a page loads from an address whose `open` names a listed member, that member's row SHALL be brought to just under the top bar, once, as soon as the list shows. The page SHALL NOT be moved when there is an earlier scroll position to return to, or when the visitor has already scrolled. Focus SHALL NOT move.

#### Scenario: Shared link to a member low in the list
- **WHEN** a visitor opens a link with `open=Lynn`, and Lynn is the last of 24 members
- **THEN** the page shows Lynn's row just under the top bar with their table below it, with no scrolling by the visitor

#### Scenario: Link with only the Member filter
- **WHEN** a visitor opens a link with `member=SeoYeon` and no `open`
- **THEN** the page opens at its top, with SeoYeon's table open in the list

#### Scenario: Coming back after scrolling
- **WHEN** a visitor scrolls to an open cell's objekts, goes to the Collection tab and presses Back
- **THEN** the page is at the scroll position they left, not at the member's row

### Requirement: An address that names something not shown
A member or a cell on the address that the list or the table does not hold SHALL be ignored with no error, and SHALL show once the filters let it. A cell SHALL count only for the member the address names beside it.

#### Scenario: Member hidden by a filter
- **WHEN** the address names SeoYeon as open and the visitor picks JiWoo and Kaede in the Member filter
- **THEN** both rows show closed, and clearing the filter shows SeoYeon's table open again

#### Scenario: Cell hidden by a filter
- **WHEN** the address names Binary02 First and the season filter holds only Atom02
- **THEN** the member's table is open with the Atom02 row, and no objekts show under it

#### Scenario: Names that do not exist
- **WHEN** the address names a member "Nobody", or a cell "Atom99-First"
- **THEN** no table is open in the first case, and the member's table is open with no cell in the second

#### Scenario: Another member picked
- **WHEN** the address names SeoYeon and Binary02 First, and the visitor picks only JiWoo
- **THEN** JiWoo's table is open and no cell is

### Requirement: Progress filters
The Progress tab SHALL offer the same filters as before, with Transferable, the edition and the checkpoint date, and SHALL NOT offer Welcome or Zero under Class, since neither can be collected toward a total.

#### Scenario: Class choices
- **WHEN** the visitor opens the Class filter on the Progress tab
- **THEN** Welcome and Zero are not among the choices

### Requirement: Progress at a checkpoint
At a checkpoint (`at=<date>`), every count, bar, table and card of the Progress tab SHALL show what the address held at that date, out of the collections that existed then. Cards SHALL offer no Add to list.

#### Scenario: Before a member's first objekt
- **WHEN** the checkpoint is a date before JiYeon had any collection
- **THEN** JiYeon has no row

#### Scenario: Open cell at a checkpoint
- **WHEN** a visitor with a cell open sets a checkpoint
- **THEN** the same cell stays open and shows the objekts as held at that date, or no cell is open when it did not exist then

### Requirement: Progress of the Spin address
On the Spin address, the Progress tab SHALL show the same list, table, objekts and held counts, and SHALL offer no checkpoint. An `at` on the address SHALL be ignored.

#### Scenario: Held by the Spin address
- **WHEN** the Spin address holds 900 copies of one collection
- **THEN** it adds 900 to objekts held and 1 to collected

### Requirement: Nothing to measure
When no member has a collection in scope, the member list SHALL give way to "Nothing to measure" with a way to reset the filters, and there SHALL be no Overall row. A profile that holds nothing SHALL still list its members at 0.0%.

#### Scenario: Filters that match nothing
- **WHEN** the filters let no collection through
- **THEN** "Nothing to measure" shows with Reset, and there is no Overall row

#### Scenario: New profile
- **WHEN** a visitor opens the Progress tab of an address that holds no objekt, with no filter
- **THEN** every member is listed at 0.0% with 0 held, and a table opened there shows 0 collected in every cell

### Requirement: Progress by keyboard and screen reader
Every member row that can open and every cell SHALL be a button reached with Tab and pressed with Enter or Space, SHALL say whether it is open, and SHALL keep focus when pressed. A row's name SHALL give the member, percent, collected and held; a cell's name SHALL give the season, class, collected, total and whether it is complete. The table SHALL be a table with season and class headers. No fact SHALL rest on a bar or a colour alone.

#### Scenario: A complete cell read out
- **WHEN** a screen reader reaches the cell of Atom01 Special, 13 of 13
- **THEN** it reads the season, the class, 13 of 13, complete, and that it is a closed button

#### Scenario: Keyboard only
- **WHEN** a visitor presses Enter on a member's row, moves with Tab to a cell and presses Space
- **THEN** the cell's objekts show, focus is still on the cell, and the next Tab stops lead through the table to the switch and the cards

#### Scenario: A class that does not exist
- **WHEN** a screen reader reads a dash in the table
- **THEN** it says there is no such class in that season, and Tab passes it by

### Requirement: Progress on a phone
At 390 px the table with all six classes SHALL fit without scrolling sideways, with at least 8 px between column headings. On a narrower screen the table SHALL scroll sideways within itself with the season names in view, fading its right edge while a column is hidden there, and the page SHALL NOT.

#### Scenario: Six classes at 390 px
- **WHEN** a visitor at 390 px opens a member with First, Special, Double, Premier, Motion and Unit
- **THEN** every column and the Total column are in view, and the Premier and Motion headings are at least 8 px apart

#### Scenario: 360 px
- **WHEN** the same table opens at 360 px and the visitor scrolls it sideways
- **THEN** the season names stay in view and the page does not move sideways
