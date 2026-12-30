# Spec Delta

## ADDED Requirements

### Requirement: Collections already on a want list in Add objekts
On a want side, the tile of a collection the list holds by hand, in any version and any count, SHALL read "On this list", stay focusable and not be tickable, as the list stands when the sheet loads it. A collection the list wants only through a rule SHALL have no mark and stay tickable. A tick made before the mark appeared SHALL stay in the tray, and adding it SHALL skip it.

#### Scenario: Marked
- **WHEN** want list "binary hunt" holds SeoYeon 204Z, and the viewer opens Add objekts on it and activates the SeoYeon 204Z tile
- **THEN** the tile reads "On this list", nothing is ticked, and Add stays disabled

#### Scenario: Wanted three times
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times
- **THEN** its one tile reads "On this list", and the count is still changed with Set count on the side

#### Scenario: Wanted as RS
- **WHEN** "binary hunt" wants JiWoo 107Z only as RS
- **THEN** the JiWoo 107Z tile reads "On this list", since adding it here would add nothing

#### Scenario: Only a rule wants it
- **WHEN** "binary hunt" has an any-FCO rule that takes HeeJin 101Z, and nobody added HeeJin 101Z by hand
- **THEN** the HeeJin 101Z tile has no mark and can be ticked

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the SeoYeon 204Z tile
- **THEN** it hears the collection's name, "On this list", and that the tile is unavailable

### Requirement: Hide ones I have in Add objekts
On a want side, Add objekts SHALL offer a **Hide ones I have** switch that leaves out every collection of which the viewer holds a copy on any linked Cosmo profile. Any copy SHALL count: either version, one that can't be transferred, and one on a list, in an offer or in a trade in progress. The switch applies on top of the search and filters. A viewer with no linked profile SHALL see no switch and the whole catalogue.

#### Scenario: Held on another profile
- **WHEN** the viewer's linked profiles are "rin" and "rin.box", only "rin.box" holds HyeRin 301Z, and the viewer turns the switch on
- **THEN** HyeRin 301Z has no tile

#### Scenario: Only the Original held
- **WHEN** the viewer holds JiWoo 107Z as an Original and not as RS, and the switch is on
- **THEN** JiWoo 107Z has no tile

#### Scenario: Not held
- **WHEN** the viewer holds no SeoYeon 204Z, SeoYeon 204Z is on "binary hunt", and the switch is on
- **THEN** SeoYeon 204Z still shows, reading "On this list"

#### Scenario: No linked profile
- **WHEN** a viewer with no linked Cosmo profile opens Add objekts on Wants
- **THEN** the filter bar has no Hide ones I have

### Requirement: Hide ones I have keeps ticks and is remembered
Turning Hide ones I have on or off SHALL keep every tick, and a ticked collection it leaves out SHALL stay in the tray and be added. The switch SHALL start off, and this browser SHALL remember it once changed. Reset SHALL leave it as it is. Below `sm` it SHALL sit behind the Filters button, which counts it while it is on.

#### Scenario: Ticked before the switch
- **WHEN** the viewer ticks Lynn 101Z, which they hold, turns the switch on and activates Add
- **THEN** Lynn 101Z left the grid, stayed in the tray, and is on the list

#### Scenario: Phone
- **WHEN** the viewer opens Add objekts on Wants at 390 px with the switch on and no filter set
- **THEN** the button reads "Filters 1", and choosing it shows the filters and the switch, with no Sort

#### Scenario: Next time
- **WHEN** the viewer turns the switch on, reloads the page and opens Add objekts on another want side
- **THEN** the switch is on

### Requirement: Nothing left under Hide ones I have
When the search and filters match collections and Hide ones I have leaves out all of them, the sheet SHALL read "You have all of these" with Turn off, which turns the switch off. When they match none, it SHALL read "Nothing matches these filters". Until the viewer's holdings have loaded, the sheet SHALL show its loading state, never a collection it is about to hide. When they fail to load, it SHALL offer to try again.

#### Scenario: All held
- **WHEN** the switch is on, the viewer searches "Lynn 101Z" and holds the only collection found
- **THEN** the sheet reads "You have all of these", and Turn off shows Lynn 101Z

#### Scenario: Nothing found
- **WHEN** the switch is on and the viewer searches "999Z"
- **THEN** the sheet reads "Nothing matches these filters" with no Turn off

### Requirement: What counts as an extra
A collection SHALL be an extra when the viewer holds two or more copies of it that can be transferred, counted over all their linked Cosmo profiles, Original and RS together. A copy SHALL count for as long as a profile holds it, also while it is on a list, in a post, in an open offer or in a trade in progress. The list a picker adds to, its filters and its other switches SHALL not change the count.

#### Scenario: One on each profile
- **WHEN** "rin" and "rin.box" are the viewer's linked profiles and each holds one SeoYeon 204Z that can be transferred
- **THEN** SeoYeon 204Z is an extra

#### Scenario: One can't be transferred
- **WHEN** the viewer holds two Kaede 301Z, and one of them can't be transferred
- **THEN** Kaede 301Z is not an extra

#### Scenario: One Original and one RS
- **WHEN** the viewer holds one Original and one RS of JiWoo 107Z
- **THEN** JiWoo 107Z is an extra

#### Scenario: One in a trade in progress
- **WHEN** the viewer holds two HeeJin 101Z, and one is in a trade in progress
- **THEN** HeeJin 101Z is an extra until that copy leaves the profile

### Requirement: Only extras in Add objekts
On a have or sale side, Add objekts SHALL offer an **Only extras** switch that leaves out every collection that is not an extra (see What counts as an extra) before the sheet pages, so no page comes back short. A tile left SHALL still stand for every copy the list's own profile holds, with its marks, and Select all SHALL still check each one that can be added. The switch SHALL be off each time the sheet opens, and SHALL not show on a want side or for a list bound to no Cosmo profile.

#### Scenario: The only copy is left out
- **WHEN** "spares" is bound to "rin", the viewer's one linked profile, which holds one HyeRin 301Z and five SeoYeon 204Z, all transferable, and the switch is on
- **THEN** SeoYeon 204Z reads "Choose from 5 serials", and HyeRin 301Z has no tile

#### Scenario: The other copy is on another profile
- **WHEN** "rin" holds SeoYeon 204Z #537, "rin.box" holds #812, and the viewer turns the switch on in Add objekts on "spares", bound to "rin"
- **THEN** the SeoYeon 204Z tile reads "#537", and #812 is not offered

#### Scenario: One of two already on the list
- **WHEN** "rin" holds two Mayu 210Z, and one is on "spares"
- **THEN** with the switch on the tile reads "Choose from 1 serial" and "1 on this list"

#### Scenario: Pages stay full
- **WHEN** "rin" holds one copy each of 500 collections and two each of 150 others, and the switch is on
- **THEN** the first page holds 100 of the 150 collections, and the next page the other 50

### Requirement: Only extras keeps ticks in Add objekts
Turning Only extras on or off SHALL show the first page again and keep every tick. A ticked copy whose collection it leaves out SHALL stay in the tray and be added.

#### Scenario: Ticked before the switch
- **WHEN** the viewer ticks HyeRin 301Z #1203, the only one they hold, and turns the switch on
- **THEN** its tile leaves the grid, the tray and Add still count it, and Add puts it on the list

### Requirement: Nothing left under Only extras in Add objekts
When Only extras is on and the sheet has nothing to show, whatever the search, filters and Hide not transferable are, it SHALL read "No extras to show", say that an extra is a collection held two or more times that can be transferred, over all linked profiles, and offer Turn off, which turns only this switch off.

#### Scenario: No extras
- **WHEN** the viewer holds one copy of each of their collections and Only extras is on
- **THEN** the sheet reads "No extras to show", and Turn off shows their objekts

#### Scenario: Searching for a single
- **WHEN** Only extras is on and the viewer searches "HyeRin 301Z", of which they hold one
- **THEN** the sheet reads "No extras to show" with Turn off, and after Turn off the search stays and HyeRin 301Z shows

## MODIFIED Requirements

### Requirement: Add objekts in the composer
Every side of the preview SHALL start its thumbnails with an Add objekts tile, a side that holds nothing yet included, opening a page-wide sheet from the bottom where the viewer ticks several objekts or collections. Adding SHALL save them to the side at once, skipping what is already on it, then close the sheet, keep the composer's choices and show them on the side; leaving keeps them. A refused add SHALL say why and keep the sheet open with its ticks.

#### Scenario: Add while posting
- **WHEN** the viewer picks Swap, activates Has's Add objekts tile, ticks Lynn SCO #12 and Lynn SCO #30 and adds them
- **THEN** the sheet closes, the kind is as before, and Has shows the tile followed by both objekts

#### Scenario: Already on the list
- **WHEN** the viewer ticks Lynn SCO and SeoYeon 204Z in Add objekts on Wants, adds Lynn SCO to that side in another tab, and then activates Add
- **THEN** Wants holds Lynn SCO once and SeoYeon 204Z once

#### Scenario: Leave without posting
- **WHEN** the viewer adds objekts to Has on New post, then leaves without posting
- **THEN** the post waits in Your posts as Not posted yet with them, and nothing is on Trade

#### Scenario: Nothing ticked
- **WHEN** the viewer opens Add objekts and ticks nothing
- **THEN** Add is disabled

### Requirement: What Add objekts offers
For a have or sale list, Add objekts SHALL offer what the Cosmo profile the list is bound to holds, one tile per collection, less what its switches leave out. For a want list it SHALL offer every collection of the artists the viewer has selected, less what Hide ones I have leaves out. Both SHALL search and filter like the offer picker, a have or sale list also sort. For a sale list it SHALL also take an optional price, QYOP and note for what it adds; an objekt already on the list keeps its own.

#### Scenario: Have list offers its profile's holdings
- **WHEN** have list "spares" is bound to "rin" and the viewer opens Add objekts on it
- **THEN** the sheet shows the objekts "rin" holds and none from the viewer's other profiles

#### Scenario: Want list offers the catalogue
- **WHEN** the viewer has selected tripleS, opens Add objekts on want list "binary hunt" with Hide ones I have off, and searches "204Z"
- **THEN** the sheet shows every tripleS collection numbered 204Z, whether or not the viewer owns one

#### Scenario: Sale price on add
- **WHEN** the viewer opens Add objekts on sale list "binary sale", ticks two objekts, enters price 5 in the tray and adds them
- **THEN** both are on "binary sale" priced 5

#### Scenario: Profile holds nothing
- **WHEN** the profile "spares" is bound to holds no objekts, and Only extras is off
- **THEN** the sheet says the profile holds no objekts

### Requirement: Add objekts leaves out what can't be transferred
On a have or sale side, Add objekts SHALL show Not transferable on a copy that can't be transferred, on its tile when the tile stands for it alone and on its row in the serial dialog, and SHALL not let it be ticked. A tile for several copies SHALL count such copies on a line of their own. The side SHALL not take such a copy whatever is sent (see `web-lists` Bound lists take transferable copies only).

#### Scenario: A gridded copy in the grid
- **WHEN** the viewer opens Add objekts on have side "spares", bound to "rin", which holds SeoYeon 204Z #7 that can't be transferred and no other SeoYeon 204Z
- **THEN** the SeoYeon 204Z tile reads "#7" and Not transferable, and activating it ticks nothing and leaves Add as it was

#### Scenario: Want side
- **WHEN** the viewer opens Add objekts on a want side
- **THEN** no collection has a Not transferable mark, and every one not yet on the list can be ticked

#### Scenario: A gridded copy among several
- **WHEN** "rin" holds SeoYeon 204Z #7, which can't be transferred, and #31 and #90
- **THEN** the tile reads "Choose from 2 serials" and "1 not transferable", and in its serial dialog the row for #7 reads Not transferable and can't be checked

### Requirement: Hide not transferable in Add objekts
On a have or sale side, Add objekts SHALL offer a Hide not transferable switch that leaves out every copy that can't be transferred before the sheet pages, so tiles, their counts and the serial dialog cover only the copies left, and a collection with none left has no tile. When it leaves nothing to show and Only extras is off, the sheet SHALL read "Nothing transferable to show" with Turn off. A want side SHALL show no such switch.

#### Scenario: Copies left out of a tile
- **WHEN** "rin" holds SeoYeon 204Z #7, which can't be transferred, and #31 and #90, and the viewer turns on Hide not transferable
- **THEN** the SeoYeon 204Z tile reads "Choose from 2 serials" with no "not transferable" line, and its serial dialog lists #31 and #90 only

#### Scenario: Nothing transferable left
- **WHEN** every copy "rin" holds can't be transferred and Hide not transferable is on
- **THEN** the sheet reads "Nothing transferable to show", and Turn off turns the switch off and shows the copies again

### Requirement: Sort and Hide not transferable shared with the offer pickers
Add objekts' Sort and Hide not transferable SHALL be the offer pickers' own settings: a choice made in Add objekts or in an offer picker SHALL apply in both and be kept for next time. Only extras SHALL be neither shared nor kept. Below `sm` all three SHALL sit behind the Filters button, which counts each switch that is on and not Sort.

#### Scenario: Shared with the offer pickers
- **WHEN** the viewer turns on Hide not transferable in Add objekts, then opens You give's picker in the offer builder
- **THEN** Hide not transferable is on there too

#### Scenario: Phone filters
- **WHEN** the viewer opens Add objekts on "spares" at 390 px with Hide not transferable on and no filter set
- **THEN** the search field and "Filters 1" sit on one row above the grid, and choosing Filters shows the filters, Sort, Hide not transferable and Only extras

#### Scenario: Only extras not kept
- **WHEN** the viewer turns on Only extras in Add objekts on "spares", closes the sheet and opens it again, or opens You give's picker
- **THEN** Only extras is off

#### Scenario: Both switches on a phone
- **WHEN** the viewer opens Add objekts on "spares" at 390 px with Hide not transferable and Only extras on and no filter set
- **THEN** the Filters button reads "Filters 2"
