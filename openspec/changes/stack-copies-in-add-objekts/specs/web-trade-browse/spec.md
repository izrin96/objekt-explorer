## MODIFIED Requirements

### Requirement: Ticked tray
Beside the sheet's grid, a Ticked tray SHALL show how many are ticked and one thumbnail for each ticked collection, reading "×{count}" when more than one of its copies is ticked, untickable there, with Clear, disabled while nothing is ticked, and Cancel and Add with the count. Unticking a thumbnail SHALL untick every ticked copy of its collection. Unticking or clearing SHALL keep focus in the tray: on the next thumbnail, else its heading. Below the width where the tray fits beside the grid, one row under the grid SHALL hold the count, which opens the tray, a sale list's price and note, and Add, leaving the grid the rest of the sheet.

#### Scenario: Untick from the tray
- **WHEN** the viewer has ticked one copy each of three collections and removes one from the tray
- **THEN** the tray and Add show two, and that collection is unticked in the grid

#### Scenario: Clear
- **WHEN** the viewer activates Clear
- **THEN** nothing is ticked, Clear and Add are disabled, and focus is on the tray's heading

#### Scenario: Untick by keyboard
- **WHEN** a keyboard user unticks the first of three thumbnails from the tray
- **THEN** focus moves to the untick control of the next thumbnail

#### Scenario: Phone
- **WHEN** the viewer opens Add objekts on sale list "binary sale" on a phone and ticks two objekts
- **THEN** the row under the grid shows 2, Price & note and Add 2, and the sheet's close button stands in for Cancel

#### Scenario: Several copies of one collection
- **WHEN** the viewer picks SeoYeon 204Z #537, #812 and #904 in its serial dialog
- **THEN** the tray shows one SeoYeon 204Z thumbnail reading "×3", Add reads "Add 3", and unticking that thumbnail unticks all three and leaves the tile reading "Choose from 5 serials"

### Requirement: What Add objekts offers
For a have or sale list, Add objekts SHALL offer the objekts the Cosmo profile the list is bound to holds, one tile per collection (see Copies stacked in Add objekts). For a want list it SHALL offer every collection of the artists the viewer has selected, as the index does. Both SHALL search and filter like the offer picker, and a have or sale list SHALL also sort and hide like it (see Sort and Hide not transferable in Add objekts). For a sale list Add objekts SHALL also take an optional price, QYOP and note, set on what it adds; an objekt already on the list keeps its own.

#### Scenario: Have list offers its profile's holdings
- **WHEN** have list "spares" is bound to "rin" and the viewer opens Add objekts on it
- **THEN** the sheet shows the objekts "rin" holds and none from the viewer's other profiles

#### Scenario: Want list offers the catalogue
- **WHEN** the viewer has selected tripleS, opens Add objekts on want list "binary hunt" and searches "204Z"
- **THEN** the sheet shows every tripleS collection numbered 204Z, whether or not the viewer owns one

#### Scenario: Sale price on add
- **WHEN** the viewer opens Add objekts on sale list "binary sale", ticks two objekts, enters price 5 in the tray and adds them
- **THEN** both are on "binary sale" priced 5

#### Scenario: Profile holds nothing
- **WHEN** the profile "spares" is bound to holds no objekts
- **THEN** the sheet says the profile holds no objekts

### Requirement: Add objekts leaves out what can't be transferred
On a have or sale side, Add objekts SHALL show Not transferable on a copy that can't be transferred, on its tile when the tile stands for it alone and on its row in the serial dialog, and SHALL not let it be ticked. A tile for several copies SHALL count such copies on a line of their own. The side SHALL not take such a copy whatever is sent (see `web-lists` Bound lists take transferable copies only).

#### Scenario: A gridded copy in the grid
- **WHEN** the viewer opens Add objekts on have side "spares", bound to "rin", which holds SeoYeon 204Z #7 that can't be transferred and no other SeoYeon 204Z
- **THEN** the SeoYeon 204Z tile reads "#7" and Not transferable, and activating it ticks nothing and leaves Add as it was

#### Scenario: Want side
- **WHEN** the viewer opens Add objekts on a want side
- **THEN** every collection can be ticked as before, with no Not transferable mark

#### Scenario: A gridded copy among several
- **WHEN** "rin" holds SeoYeon 204Z #7, which can't be transferred, and #31 and #90
- **THEN** the tile reads "Choose from 2 serials" and "1 not transferable", and in its serial dialog the row for #7 reads Not transferable and can't be checked

## ADDED Requirements

### Requirement: Copies stacked in Add objekts
On a have or sale side, Add objekts SHALL show one tile per collection, standing for every copy of it the sheet shows, and a page SHALL end where a collection ends, so no collection's copies are split across pages. A tile standing for exactly one copy SHALL show its serial and tick or untick that copy at once. A tile standing for more than one SHALL open the serial dialog over the sheet (see Serial dialog in Add objekts).

#### Scenario: Several copies
- **WHEN** have list "spares" is bound to "rin", which holds SeoYeon 204Z #537, #612, #812, #904 and #1200, none on "spares", and the viewer opens Add objekts on it
- **THEN** SeoYeon 204Z is one tile reading "Choose from 5 serials", and choosing it opens its serial dialog

#### Scenario: One copy
- **WHEN** "rin" holds HyeRin 301Z #1203 and no other HyeRin 301Z, and the viewer chooses its tile
- **THEN** the tile reads "#1203", #1203 is ticked with a check on the card, and choosing the tile again unticks it

#### Scenario: A large collection is never split
- **WHEN** "rin" holds 150 copies of HeeJin 101Z and one copy each of 120 other collections
- **THEN** HeeJin 101Z's tile reads "Choose from 150 serials" as soon as it shows, and loading more never adds copies to it

### Requirement: What a stacked tile reads in Add objekts
A tile standing for several copies SHALL read "Choose from {count} serials", counting copies that can be added, then "{picked} of {count} picked", or "All {count} picked", plus "{count} on this list" and "{count} not transferable" for the rest. A tile with nothing to add SHALL read "On this list" or "Not transferable" when all its copies share that reason, else both counts, stay focusable, and do nothing when chosen.

#### Scenario: Some copies ticked
- **WHEN** the viewer picks #537 and #812 of the five SeoYeon 204Z in its serial dialog
- **THEN** the tile reads "2 of 5 picked", and after the viewer picks the other three it reads "All 5 picked"

#### Scenario: Nothing left to add
- **WHEN** "rin" holds Kaede 301Z #9, #40 and #77, and all three are on "spares"
- **THEN** the Kaede 301Z tile reads "On this list", and choosing it opens nothing and leaves Add as it was

### Requirement: Serial dialog in Add objekts
The serial dialog SHALL be a modal over the sheet, titled with the collection, its artist and season under it. It SHALL list each copy of that collection the sheet shows as a checkbox row in ascending serial order, with its serial and any "On this list" or "Not transferable" mark, such a row unable to be checked. It SHALL open with the sheet's ticks of those copies checked and focus on the first row that can be checked. It SHALL take no ratio or price and set no limit.

#### Scenario: Opening
- **WHEN** the viewer chooses the SeoYeon 204Z tile, whose five copies "rin" holds
- **THEN** the dialog is titled "SeoYeon 204Z", reads "tripleS · Binary01", lists #537 to #1200 in ascending order, and focus is on the first row

#### Scenario: Reopening
- **WHEN** the viewer has ticked SeoYeon 204Z #537 and #904 and chooses its tile again
- **THEN** the dialog opens with #537 and #904 checked

### Requirement: Select all and Clear in Add objekts
The serial dialog SHALL offer "Select all", which checks every row that can be checked and is disabled once each is, and "Clear", which unchecks every row and is disabled while none is checked.

#### Scenario: Select all
- **WHEN** #537 of the five SeoYeon 204Z is on "spares" and the viewer chooses "Select all"
- **THEN** the other four rows are checked, #537 stays unchecked reading "On this list", and "Select all" is disabled

#### Scenario: Clear
- **WHEN** the dialog has two rows checked and the viewer chooses "Clear"
- **THEN** nothing is checked and "Clear" is disabled

### Requirement: Confirming or leaving the serial dialog in Add objekts
The serial dialog's footer SHALL read "{picked} of {count} picked", with Cancel and a confirm button reading "Pick 1 copy" or "Pick {count} copies"; with nothing checked, "Remove all" when the collection had ticks, else a disabled "Pick copies". Confirming SHALL set the sheet's ticks of those copies, close the dialog and put focus on its tile; leaving any other way SHALL drop what changed in the dialog. Escape SHALL close only the dialog. Enter SHALL never confirm: Space checks a row.

#### Scenario: Confirm
- **WHEN** the viewer checks #537 and #812 and chooses "Pick 2 copies"
- **THEN** the dialog closes, focus is on the SeoYeon 204Z tile, which reads "2 of 5 picked", and the tray and Add count the two

#### Scenario: Remove all
- **WHEN** the viewer opens the dialog with #537 and #812 ticked, unchecks both, and chooses "Remove all"
- **THEN** SeoYeon 204Z has no ticks, and its tile reads "Choose from 5 serials"

#### Scenario: Dismissed
- **WHEN** the viewer checks #904 and then presses Escape, chooses Cancel or Close, or clicks outside the dialog
- **THEN** the dialog closes without #904, the sheet stays open, and focus is on the tile that opened it

#### Scenario: Escape with the dialog open
- **WHEN** the serial dialog is open over the sheet and the viewer presses Escape once
- **THEN** only the dialog closes

### Requirement: Copies already on the list in Add objekts
On a have or sale side, a copy the list already holds SHALL read "On this list", on its tile when the tile stands for it alone and on its row in the serial dialog, and SHALL not be tickable, as the list stands when the sheet loads its holdings.

#### Scenario: One of several on the list
- **WHEN** "spares" holds SeoYeon 204Z #537, and "rin" holds #537 and #812
- **THEN** the tile reads "Choose from 1 serial" and "1 on this list", and in its serial dialog the row for #537 reads "On this list" and can't be checked

#### Scenario: A single copy on the list
- **WHEN** "spares" holds HyeRin 301Z #1203, the only HyeRin 301Z "rin" holds
- **THEN** the tile reads "#1203" and "On this list", and choosing it ticks nothing

### Requirement: Sort in Add objekts
On a have or sale side, Add objekts SHALL offer Sort, labelled "Sort by", reading "Newest received" (collections by their most recently received copy, newest first) until the viewer picks "Collection No." (ordered as `web-trade-offers` Collection number order). Changing Sort, the search or a filter SHALL show the first page again and keep every tick. A want side SHALL show no Sort.

#### Scenario: Collection No.
- **WHEN** "rin" holds HeeJin 110Z received today, JiWoo 207Z received yesterday and SeoYeon 101Z received last month, and the viewer picks "Collection No." in Add objekts on "spares"
- **THEN** the tiles read SeoYeon 101Z, HeeJin 110Z, JiWoo 207Z, where they read HeeJin 110Z, JiWoo 207Z, SeoYeon 101Z under "Newest received"

#### Scenario: Ticks survive Sort
- **WHEN** the viewer has ticked HyeRin 301Z #1203 and SeoYeon 204Z #537 and changes Sort
- **THEN** the sheet shows its first page in the new order, and both stay ticked and counted in the tray

#### Scenario: No Sort on a want side
- **WHEN** the viewer opens Add objekts on want list "binary hunt"
- **THEN** the filter bar has no Sort and no Hide not transferable

### Requirement: Hide not transferable in Add objekts
On a have or sale side, Add objekts SHALL offer a Hide not transferable switch that leaves out every copy that can't be transferred before the sheet pages, so tiles, their counts and the serial dialog cover only the copies left, and a collection with none left has no tile. When it leaves nothing to show, the sheet SHALL read "Nothing transferable to show" with Turn off. A want side SHALL show no such switch.

#### Scenario: Copies left out of a tile
- **WHEN** "rin" holds SeoYeon 204Z #7, which can't be transferred, and #31 and #90, and the viewer turns on Hide not transferable
- **THEN** the SeoYeon 204Z tile reads "Choose from 2 serials" with no "not transferable" line, and its serial dialog lists #31 and #90 only

#### Scenario: Nothing transferable left
- **WHEN** every copy "rin" holds can't be transferred and Hide not transferable is on
- **THEN** the sheet reads "Nothing transferable to show", and Turn off turns the switch off and shows the copies again

### Requirement: Sort and Hide not transferable shared with the offer pickers
Add objekts' Sort and Hide not transferable SHALL be the offer pickers' own settings: a choice made in Add objekts or in an offer picker SHALL apply in both and be kept for next time. Below `sm` both SHALL sit behind the Filters button, which counts Hide not transferable and not Sort.

#### Scenario: Shared with the offer pickers
- **WHEN** the viewer turns on Hide not transferable in Add objekts, then opens You give's picker in the offer builder
- **THEN** Hide not transferable is on there too

#### Scenario: Phone filters
- **WHEN** the viewer opens Add objekts on "spares" at 390 px with Hide not transferable on and no filter set
- **THEN** the search field and "Filters 1" sit on one row above the grid, and choosing Filters shows the filters, Sort and Hide not transferable
