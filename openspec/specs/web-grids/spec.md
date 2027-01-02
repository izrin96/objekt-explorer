# web-grids Specification

## Purpose

The Grids tab of a profile, for its owner: which Special Grids their copies can complete now, which numbers the next one needs, which copies are spare, adding the missing numbers to a want list, and drafting a post from the spares and the missing numbers.

## Requirements

### Requirement: Grids tab for the owner
On a profile linked to the signed-in user's account, the tabs SHALL include Grids, between Progress and Lists, at `/@<nickname>/grids`. No other visitor SHALL see the tab, signed in or not.

#### Scenario: Own profile
- **WHEN** rin.trades opens their linked profile "rin"
- **THEN** the tabs are Collection, Activity history, Progress, Grids and Lists

#### Scenario: Second linked profile
- **WHEN** rin.trades opens "rin.box", also linked to their account
- **THEN** the tabs include Grids

#### Scenario: Another visitor
- **WHEN** mia opens the profile "rin"
- **THEN** the tabs are Collection, Activity history, Progress and Lists

### Requirement: Grids address for anyone else
Opening a profile's Grids address without being its owner SHALL show that only the profile's owner can see its grids, with a link to the profile's Collection tab, and no grid, count or trade. A signed-out visitor SHALL also be offered Sign in.

#### Scenario: Shared link
- **WHEN** mia opens `/@rin/grids`, which rin.trades sent them
- **THEN** the page says only the owner can see it and links to rin's Collection tab

#### Scenario: Owner signed out
- **WHEN** rin.trades opens `/@rin/grids` while signed out
- **THEN** the page offers Sign in, and after signing in the grids show

### Requirement: What a grid is
For each member and season of tripleS and ARTMS there SHALL be one grid per edition of their First objekts: 101 to 108 (1st), 109 to 116 (2nd) and 117 to 120 (3rd). For each member and season of idntt there SHALL be one grid, of their Basic objekts 101 to 108, with no edition named. idntt's Units SHALL have no grid. A grid SHALL be listed only once every one of its numbers exists.

#### Scenario: Three editions
- **WHEN** SeoYeon has First objekts 101Z to 120Z in Cream01
- **THEN** SeoYeon Cream01 has three grids, of 8, 8 and 4 numbers

#### Scenario: idntt
- **WHEN** an idntt member has Basic objekts 101Z to 108Z in Summer26
- **THEN** that member has one Summer26 grid of 8 numbers, and no edition is named

#### Scenario: An edition not out yet
- **WHEN** an ARTMS member has First objekts 101Z to 116Z in Atom02 and none from 117Z
- **THEN** their Atom02 has the 1st and 2nd edition grids and no 3rd

### Requirement: Copies that count
A copy SHALL be usable for a grid when the opened profile holds it, it can be transferred, and it is not promised in a trade in progress. Everything the tab counts SHALL be counted from usable copies, except where a requirement says otherwise. A copy on a list, in a post or in an open offer SHALL stay usable.

#### Scenario: Already used in a grid
- **WHEN** the profile holds three SeoYeon Cream01 101Z, one of them used in a grid and no longer transferable
- **THEN** 101 counts 2

#### Scenario: In an open offer
- **WHEN** one of two 102Z is in an offer nobody has accepted
- **THEN** 102 counts 2

### Requirement: Physical and online together
A number SHALL count its online and its physical copies together. When some of its copies are physical, it SHALL say how many.

#### Scenario: A physical card covers a number
- **WHEN** the profile holds no SeoYeon Atom01 104Z and one 104A that can be transferred
- **THEN** 104 counts 1, says 1 is physical, and is not missing from the first grid

### Requirement: Each profile counts alone
The tab SHALL count only the copies of the profile it is opened on, never those of another linked profile.

#### Scenario: Half on each profile
- **WHEN** "rin" holds 101 to 104 and "rin.box" holds 105 to 108 of one edition, both linked to one account
- **THEN** each profile's tab says that no grid can be completed and that four numbers are missing

### Requirement: Promised copies
A copy the owner has yet to send in a trade in progress SHALL count neither for a grid nor as a spare, and its number SHALL say how many are in a trade. A trade that promises any copy of an objekt SHALL take one copy of it out of the count. When such a promise could be met from several of the owner's linked profiles, it SHALL take one out on each that holds a copy.

#### Scenario: A named copy
- **WHEN** the profile holds two 103Z, and #412 is to be sent in a trade in progress
- **THEN** 103 counts 1 and says +1 in a trade

#### Scenario: Any copy
- **WHEN** the profile holds two 103Z, and a trade in progress promises any copy of 103Z
- **THEN** 103 counts 1 and says +1 in a trade

#### Scenario: The trade is cancelled
- **WHEN** that trade is cancelled, whether the tab is open or is opened later
- **THEN** 103 counts 2

### Requirement: Locked copies
A copy the owner locked on the site SHALL count for a grid and SHALL never be a spare. Locked copies SHALL be the first taken to fill planned grids, so they make no other copy less of a spare than it is.

#### Scenario: Locked and planned
- **WHEN** the profile holds three 101Z, one locked, and one grid is planned
- **THEN** 2 of them are spare, since the locked one fills the grid

#### Scenario: All locked
- **WHEN** the profile holds three 101Z, all locked, and one grid is planned
- **THEN** none is spare, and 101 still counts 3

### Requirement: Grids that can be completed now
Each grid SHALL say how many times it can be completed now, which is the count of its number with the fewest usable copies.

#### Scenario: Two now
- **WHEN** every number of an edition has 2 or more usable copies, and 104 has exactly 2
- **THEN** the grid says 2 can be completed now

#### Scenario: None yet
- **WHEN** one number has no usable copy
- **THEN** the grid doesn't say that any can be completed now

### Requirement: Grids to plan
An open grid SHALL offer "Grids to plan", a number that starts at one more than can be completed now. The owner SHALL lower it to 1, or raise it to 20 more than can be completed now. It SHALL not be saved: it starts over after a reload, and when Leave RS out is turned on or off.

#### Scenario: Start
- **WHEN** 2 grids can be completed now and the owner opens the grid
- **THEN** Grids to plan reads 3

#### Scenario: Only one wanted
- **WHEN** the owner lowers it to 1
- **THEN** no number is missing, and every copy beyond one of each number is spare, locked ones left out

### Requirement: Missing numbers
In an open grid, a number with fewer usable copies than the grids planned SHALL be marked missing and SHALL say how many more are needed. The mark SHALL not rely on colour alone.

#### Scenario: First grid
- **WHEN** one grid is planned and the numbers 101 to 108 count 3, 1, 2, 0, 1, 4, 0 and 1
- **THEN** 104 and 107 are marked missing, each needing 1

#### Scenario: Two planned
- **WHEN** the owner then plans 2
- **THEN** 102, 105 and 108 need 1, and 104 and 107 need 2

### Requirement: Spare copies
In an open grid, each number SHALL say how many of its copies are spare: the usable, unlocked copies left once the grids planned are filled. The tab SHALL not say which serials are the spare ones.

#### Scenario: Left over
- **WHEN** one grid is planned and the numbers 101 to 108 count 3, 1, 2, 0, 1, 4, 0 and 1, none locked
- **THEN** 2 of 101, 1 of 103 and 3 of 106 are spare, and no other number has a spare

#### Scenario: Differs from Only extras
- **WHEN** the profile holds two 105Z, one promised in a trade in progress, and one grid is planned
- **THEN** 105 has no spare here, while Only extras in a picker still shows 105Z

### Requirement: RS copies in a grid
RS and original copies SHALL count together. A number with RS copies SHALL say how many are RS. Where the grids that can be completed now need an RS copy, the grid SHALL say so, and that the Special will then be an RS.

#### Scenario: Only with an RS copy
- **WHEN** 1 grid can be completed now, and the only usable copy of 107 is an RS
- **THEN** the grid says it needs an RS copy and that its Special will be an RS

#### Scenario: Some without
- **WHEN** 3 grids can be completed now, and 1 of them with originals alone
- **THEN** the grid says that 1 can be completed without an RS copy, and that one RS copy makes the Special an RS

#### Scenario: Enough originals
- **WHEN** every grid that can be completed now can be filled with originals
- **THEN** numbers with RS copies still say so, and the grid gives no warning

### Requirement: Leave RS out
The tab SHALL offer a switch, Leave RS out, off each time the tab opens. While it is on, an RS copy SHALL count neither for a grid nor as a spare, in every grid and in the order of the list. Grids that can have no RS copy SHALL not change.

#### Scenario: Turned on
- **WHEN** 1 grid can be completed now, the only usable copy of 107 is an RS, and the owner turns the switch on
- **THEN** no grid can be completed now, and 107 is missing

#### Scenario: Another season
- **WHEN** the switch is on
- **THEN** the grids of Atom02 and of idntt read as before

### Requirement: A copy too new to have a mark
While Leave RS out is on, a copy that can be a reprint and is too new to have been marked SHALL not count, until it is known to be an original. With the switch off it SHALL count like any other.

#### Scenario: Just bought
- **WHEN** a Cream01 107Z was minted 5 minutes ago and the switch is on
- **THEN** it doesn't count yet, and it counts with the switch off

### Requirement: On the way
A number that a trade in progress will bring to this profile SHALL say how many are on the way. Such a copy SHALL still count as missing. Where the owner has chosen the profile to receive on, only that profile SHALL show it; with no choice, each linked profile the trade may send to SHALL. While Leave RS out is on, only a copy known to be an original SHALL be shown.

#### Scenario: One coming
- **WHEN** 104 is missing, and the partner in a trade in progress has yet to send 104Z
- **THEN** 104 is marked missing, needing 1, and says 1 is on the way

#### Scenario: Received on the other profile
- **WHEN** the owner chose "rin.box" to receive that trade on
- **THEN** the tab of "rin" says nothing about it

### Requirement: The Specials a grid gives
An open grid SHALL show the two Specials of its edition, say that a grid gives one of the two at random, and say how many of each the profile holds, those that can't be transferred included. They are 201Z and 202Z, 203Z and 204Z, and 205Z and 206Z for the three editions; in tripleS Atom01 the 2nd gives 216Z and 217Z and the 3rd 218Z and 219Z; idntt's grid gives 301Z and 302Z.

#### Scenario: Cream01, 1st edition
- **WHEN** the owner opens SeoYeon Cream01, 1st edition, and holds one 201Z and no 202Z
- **THEN** it shows 201Z with 1 and 202Z with 0

#### Scenario: tripleS Atom01, 2nd edition
- **WHEN** the owner opens a tripleS member's Atom01 2nd edition grid
- **THEN** it shows 216Z and 217Z

### Requirement: Easiest first
The list SHALL hold the grids that can be completed now first, those that can be completed the most times leading, and then the others, those missing the fewest numbers leading. Grids level on that SHALL go newest season first, then by member order, then by edition. The two parts SHALL each have a heading.

#### Scenario: Order
- **WHEN** one grid can be completed twice, one once, one lacks 1 number and one lacks 5
- **THEN** they are listed in that order, the first two under the heading for what is ready

#### Scenario: After a plan
- **WHEN** the owner changes Grids to plan in an open grid
- **THEN** the list keeps its order

### Requirement: A grid's row
Each row SHALL name the member, the season and the edition, and SHALL say how many grids can be completed now, if any, and how many numbers the next one is missing. Pressing it SHALL open the grid under it, and pressing it again SHALL close it. At most one grid SHALL be open.

#### Scenario: Ready row
- **WHEN** SeoYeon Cream01, 1st edition, can be completed twice, and a third time needs 104 and 107
- **THEN** its row says 2 are ready and that the next is missing 2

#### Scenario: Another row
- **WHEN** one grid is open and the owner presses another row
- **THEN** the first closes, the other opens, and the pressed row has not moved on the screen

### Requirement: Open grid on the address
The address SHALL name the open grid, so that a reload, or coming back with Back, shows it open. Opening and closing SHALL add no history entry. An address that names a grid with nothing usable SHALL show those grids on arrival, with that one open. An address that names no grid there is SHALL open none, with no error.

#### Scenario: Back
- **WHEN** the owner opens a grid, goes to the Collection tab and presses Back once
- **THEN** the same grid is open

### Requirement: Grids with nothing usable
A grid none of whose numbers has a usable copy SHALL be left out of the list at first. A line at the end SHALL say how many there are, and its Show button SHALL add them after the others. The line SHALL follow the filters and Leave RS out.

#### Scenario: Most members untouched
- **WHEN** the owner has usable copies in 12 grids of the 667 there are
- **THEN** 12 rows show, and the line at the end counts 655 more

#### Scenario: Shown
- **WHEN** the owner presses Show
- **THEN** the 655 follow the 12 rows, each missing all its numbers

### Requirement: Filters on the Grids tab
The tab SHALL offer the Member, Season and Edition filters, which work as on the Progress tab, and SHALL follow the site's artist choice. No other filter on the address SHALL change a count. The tab SHALL show what the profile holds now, whatever date the address names.

#### Scenario: One member
- **WHEN** the owner picks SeoYeon
- **THEN** only SeoYeon's grids show, and the line at the end counts only SeoYeon's

#### Scenario: A filter of another tab
- **WHEN** the address carries a class filter for Double
- **THEN** the grids and their counts are as without it

### Requirement: Objekts of a number
Pressing a number or a Special in an open grid SHALL open the usual objekt view, with the profile's own copies. For a number held both online and as physical cards, its copies SHALL be reachable for each.

#### Scenario: Open a number
- **WHEN** the owner presses 101, held three times
- **THEN** the objekt view opens on 101Z and lists the three serials

#### Scenario: Both kinds
- **WHEN** the profile holds 104Z twice and 104A once
- **THEN** the owner can open the two serials of 104Z and the one of 104A

### Requirement: Nothing to show on the Grids tab
When no grid is left to list, the tab SHALL say why: with filters set, that nothing matches them, with a way to reset them; otherwise that the profile has nothing usable for a grid. The line that counts the grids with nothing usable SHALL stay.

#### Scenario: New collector
- **WHEN** the profile holds no First and no Basic objekt
- **THEN** the tab says there is nothing to use for a grid yet, and Show lists every grid

### Requirement: Grids tab while loading or failing
Until the profile's copies, its locks and the owner's trades in progress are all there, the tab SHALL show a loading state and no count. If one of them fails to load, it SHALL say so and offer to try again, rather than count copies that may be promised or locked.

#### Scenario: Trades fail to load
- **WHEN** the trades in progress can't be read
- **THEN** no count shows, and Try again reads them once more

### Requirement: Add missing to want list
An open grid with a missing number SHALL offer Add missing to want list, which opens the Add to list dialog with the missing numbers as online objekts, each with the count still needed after what is on the way. Only the owner's want lists SHALL be offered, and a way to create one when there is none. Nothing SHALL be added before the owner confirms.

#### Scenario: Two missing
- **WHEN** one grid is planned, 104 and 107 are missing, and the owner presses the button
- **THEN** the dialog lists 104Z and 107Z, each once, and offers want lists only

#### Scenario: One on the way
- **WHEN** 104 and 107 each need 1, and a 104Z is on the way
- **THEN** the dialog lists 107Z only

#### Scenario: All on the way
- **WHEN** everything missing is on the way
- **THEN** the button can't be pressed, and the grid says that all of it is on the way

#### Scenario: No want list
- **WHEN** the owner has no want list
- **THEN** the dialog says so and offers to create one

### Requirement: Raise wants to what the plan needs
As an exception to Adding a collection a want list already holds in `web-lists`, Add missing to want list SHALL raise each want to the count the plan needs, up to 20, and SHALL never lower one. The dialog SHALL say so in place of Skip duplicates. Where the list already holds an exact version and Any is added, nothing SHALL be added, as Adding beside a version already there in `web-want-versions` says.

#### Scenario: Wanted once, two needed
- **WHEN** "binary hunt" wants 104Z once and the plan needs 2
- **THEN** it wants 104Z twice

#### Scenario: Pressed again
- **WHEN** the owner adds the same missing numbers to the same list again
- **THEN** nothing changes, and the message says they are already in the list

#### Scenario: More wanted than needed
- **WHEN** the list wants 104Z five times and the plan needs 1
- **THEN** it still wants it five times

#### Scenario: Two tabs
- **WHEN** two tabs add the same 104Z, needed once, to the same list at the same moment
- **THEN** the list wants it once

### Requirement: Version of wants from the Grids tab
As an exception to Choosing a version while adding in `web-want-versions`, the version in the dialog SHALL start at Original when Leave RS out is on, and at Any when it is off. The owner SHALL be able to change it before adding.

#### Scenario: RS left out
- **WHEN** Leave RS out is on, and the owner adds the missing 107Z of Cream01
- **THEN** the dialog opens on Original

#### Scenario: A season without reprints
- **WHEN** Leave RS out is on, and the owner adds a missing 107Z of Atom02
- **THEN** no version is offered, and it is added as Any

### Requirement: Draft a post from a grid
An open grid with at least one spare copy and at least one number to ask for, after what is on the way, SHALL offer Draft a post beside Add missing to want list. Without either, it SHALL not show. Pressing it SHALL make a post not yet posted, from that one grid as it stands, and open the post composer on it (see Post composer in `web-trade-browse`). Nothing SHALL be on Trade before the owner posts it.

#### Scenario: Spares for missing numbers
- **WHEN** one grid is planned, the numbers 101 to 108 count 3, 1, 2, 0, 1, 4, 0 and 1, none locked, and the owner presses Draft a post
- **THEN** the composer opens on Swap with two 101Z, one 103Z and three 106Z on Has and 104Z and 107Z on Wants, and nothing is on Trade

#### Scenario: Only missing numbers
- **WHEN** a grid misses 104 and has no spare
- **THEN** it offers Add missing to want list and no Draft a post

#### Scenario: Nothing missing
- **WHEN** the owner lowers Grids to plan until no number is missing
- **THEN** Draft a post does not show, whatever is spare

#### Scenario: All on the way
- **WHEN** a grid has spares, and everything missing is on the way
- **THEN** Draft a post does not show

### Requirement: The post a grid drafts
The draft SHALL be a Swap post with a Has and a Wants side, its Has bound to the profile the tab is open on. It SHALL have no name, description or ratio. The owner SHALL be able to change anything in the composer first, and posting or Cancel SHALL return to the grid.

#### Scenario: Second linked profile
- **WHEN** rin.trades presses it on the tab of "rin.box"
- **THEN** Has is bound to "rin.box" and holds copies of that profile only

#### Scenario: Back to the grid
- **WHEN** the owner posts, or presses Cancel in the composer
- **THEN** they are back on the Grids tab as they left it, with the same grid open

### Requirement: Which copies a draft offers
For each number, Has SHALL hold exactly as many copies as the grid says are spare, taken from the copies that count for it and never a locked one. Copies marked RS SHALL go first, then known originals, then copies too new to have a mark; within each, the highest serial first. While Leave RS out is on, only known originals SHALL be taken.

#### Scenario: Highest serials
- **WHEN** one grid is planned and the profile holds 101Z #12, #340 and #7, all originals
- **THEN** Has holds #340 and #12

#### Scenario: RS first
- **WHEN** one grid is planned and the profile holds an original 107Z #900 and an RS 107Z #4
- **THEN** Has holds #4

#### Scenario: RS left out
- **WHEN** Leave RS out is on, one grid is planned, and the profile holds original 107Z #900 and #30 and an RS #4
- **THEN** Has holds #900 only

#### Scenario: Too new to have a mark
- **WHEN** one grid is planned, and the profile holds an original Cream01 107Z #30 and a 107Z #2000 minted 5 minutes ago
- **THEN** Has holds #30

#### Scenario: Locked
- **WHEN** one grid is planned and the profile holds 101Z #7, #12 and #340, with #340 locked
- **THEN** Has holds #12 and #7

### Requirement: Any-copy promises stay off a draft
Where a trade in progress promises any copy of an objekt, as many copies of that objekt as it promises SHALL stay off Has.

#### Scenario: Any copy is promised
- **WHEN** one grid is planned, the profile holds 103Z #10, #20 and #30, and a trade in progress promises any copy of 103Z
- **THEN** Has holds #30 only

#### Scenario: Promised online, held as physical too
- **WHEN** one grid is planned, the profile holds 103Z #900 and #800 and 103A #20 and #10, and a trade in progress promises any copy of 103Z
- **THEN** Has holds 103Z #900 and 103A #20, and 103Z #800 stays for that trade

### Requirement: Wants of a draft from a grid
Wants SHALL hold what Add missing to want list would ask for: each missing number as its online objekt, with the count still needed after what is on the way, as Original while Leave RS out is on and the objekt can be a reprint, else as Any.

#### Scenario: One on the way
- **WHEN** two grids are planned, 104 and 107 each need 2, and one 104Z is on the way
- **THEN** Wants asks for 104Z once and 107Z twice

#### Scenario: RS left out
- **WHEN** Leave RS out is on and 107Z of Cream01 is missing
- **THEN** Wants asks for an Original 107Z

### Requirement: Draft a post again
Each press that succeeds SHALL make a new post not yet posted, and SHALL never change an earlier one. One left without posting SHALL wait in Your posts under Not on Trade, with Continue and Delete post, as any other (see Not on Trade in Your posts in `web-trade-browse`). From the press until the composer shows, the button SHALL show it is busy and take no second press.

#### Scenario: Double press
- **WHEN** the owner presses the button twice in quick succession
- **THEN** one draft is made

#### Scenario: Pressed again later
- **WHEN** the owner presses Cancel in the composer, and a day later presses Draft a post on the same grid
- **THEN** the composer opens on a second draft with what the grid counts now, and Your posts lists the first one unchanged

#### Scenario: Left the tab meanwhile
- **WHEN** the owner goes to the Collection tab while the draft is being made
- **THEN** the composer does not open over that tab, and the draft waits in Your posts

### Requirement: A draft that can't be made
When any step of making the draft fails or is refused, the composer SHALL not open, what was made of the draft SHALL be removed, and a message SHALL say that the post couldn't be drafted and, where known, why. Pressing the button again SHALL start afresh. If removing it fails as well, what was made SHALL wait in Your posts, where Delete post removes it.

#### Scenario: Fails halfway
- **WHEN** Has is filled and making Wants fails
- **THEN** a message says the post couldn't be drafted, the Grids tab stays as it was, and Your posts lists no new draft

#### Scenario: Too many lists this hour
- **WHEN** the owner has used up the hour's limit for making lists
- **THEN** the message says there were too many requests, and no draft is left

#### Scenario: Connection lost halfway
- **WHEN** the connection is lost after Has was made and does not come back
- **THEN** the message shows, and Your posts later lists what was made, with Delete post

### Requirement: Spares that left the profile meanwhile
A spare that the profile no longer holds, or that can no longer be transferred, when the button is pressed SHALL be left out of Has. The composer SHALL open with the rest, and a message SHALL say how many were left out. When none is left, no draft SHALL be made and the message SHALL say so. In both cases the tab's counts SHALL be read again.

#### Scenario: One sold
- **WHEN** the grid shows 6 spares, one of which was sent away since the tab read the copies, and the owner presses the button
- **THEN** the composer opens with 5 on Has, and a message says 1 was left out

#### Scenario: Used in a grid in Cosmo
- **WHEN** the only spare was used in a grid in Cosmo since the tab read the copies
- **THEN** no composer opens, the message says 1 was left out, Your posts lists no new draft, and the grid's counts follow

### Requirement: Draft a post under a trade block
An owner under a trade block SHALL be able to draft a post. The composer SHALL warn of the block as it does for any post (see Trade block in the composer in `web-trade-browse`).

#### Scenario: Blocked owner
- **WHEN** an owner with a trade block presses Draft a post
- **THEN** the composer opens on the draft, with the warning at its top

### Requirement: Draft a post by keyboard and on a phone
Draft a post SHALL follow Add missing to want list in reading and focus order. After a failure, focus SHALL be on the button, or on the grid's row when none of the spares was left. Messages SHALL be announced to a screen reader. Where both buttons don't fit side by side, the second SHALL go under the first, each whole, with no sideways scroll of the page at 320 px in any language.

#### Scenario: Keyboard after a failure
- **WHEN** a keyboard user presses Enter on Draft a post and making it fails
- **THEN** the message is announced, and Enter tries again

#### Scenario: Small phone
- **WHEN** the owner opens a grid at 320 px in Japanese
- **THEN** both buttons show in full, one under the other, and neither takes the other's tap
