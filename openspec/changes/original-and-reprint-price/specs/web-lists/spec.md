# Spec Delta

## ADDED Requirements

### Requirement: Version of an entry
On an unbound sale list, an entry of a collection that Cosmo has sold again SHALL be Original, RS or not said. Those collections are the online tripleS and ARTMS objekts of Atom01, Binary01, Cream01, Divine01 and Ever01. Every other entry, on any list, SHALL have no version, and a request to give it one SHALL be refused, with nothing written. An entry SHALL never be given a version because of its note.

#### Scenario: Not a season sold again
- **WHEN** the owner of unbound sale list "season one" opens Set price on Lynn CC366, a Cream02 objekt
- **THEN** there is one price, with no choice of Original or RS

#### Scenario: A bound list
- **WHEN** a request marks an entry of a bound sale list as RS
- **THEN** it is refused, and the list is unchanged

#### Scenario: An old entry
- **WHEN** "season one" has held JiWoo 107Z at 5 with the note "Reprint" since before versions
- **THEN** it has no version, and keeps its price and note

### Requirement: One ask per version
On an unbound sale list, all copies of one version of a collection SHALL share one ask: a price or quote-your-own-price, and a note. A collection SHALL have an Original ask and an RS ask at most. Copies with no version SHALL count with Original, and become Original once the collection has an Original copy. Entries from before this requirement SHALL keep the asks they have until their owner sets the price of that collection, adds it or imports it again.

#### Scenario: Several copies
- **WHEN** "season one" holds three RS copies of JiWoo 107Z at 5, and the owner sets the RS price to 6
- **THEN** all three are at 6

#### Scenario: Old asks that differ
- **WHEN** the list has held two copies of SeoYeon 104Z with no version, at 12 and at 5, since before this requirement
- **THEN** both prices still show

### Requirement: Set price by version
When everything Set price is about to change on an unbound sale list is one collection that can have a version, it SHALL show an Original box and an RS box, each with price, quote-your-own-price and note, starting from the asks the list has. An ask with no version SHALL start in the Original box. It SHALL cover every copy of the collection on the list, whichever tile or price it was opened from, while comparing too.

#### Scenario: A price with no version
- **WHEN** JiWoo 107Z is on "season one" at 12 with no version, and the owner opens Set price on it
- **THEN** the Original box holds 12 and the RS box is empty

#### Scenario: From the RS tile
- **WHEN** duplicates are not combined and the owner opens Set price on the RS tile of JiWoo 107Z
- **THEN** both boxes show, with the asks of both versions

#### Scenario: A visitor
- **WHEN** a visitor opens the menu of JiWoo 107Z on "season one"
- **THEN** there is no Set price

### Requirement: Saving prices by version
A box SHALL be filled when it has a price above 0, quote-your-own-price or a note. On Save, copies with no version SHALL become Original when the Original box is filled, and RS when only the RS box is and the list has no RS copy of it. A filled version that then has no copy on the list SHALL be added once. Each version's copies SHALL take their box's ask. A version whose box was emptied SHALL keep its copies, with no price and no note.

#### Scenario: Both filled
- **WHEN** two copies of JiWoo 107Z have no version, and the owner fills Original with 12 and RS with 5 and saves
- **THEN** the two copies are Original at 12, and one RS copy at 5 is added

#### Scenario: Only RS filled
- **WHEN** the two copies have no version, and the owner empties Original, fills RS with 5 and saves
- **THEN** the two copies are RS at 5, and nothing is added

#### Scenario: Original emptied beside an RS copy
- **WHEN** the list holds a copy with no version at 12 and an RS copy at 5, and the owner empties Original and saves
- **THEN** the first copy stays with no version and no price, and only the other is RS

#### Scenario: Emptied
- **WHEN** the list holds JiWoo 107Z as Original at 12 and RS at 5, and the owner empties the RS box and saves
- **THEN** the RS copy stays on the list with no price, and the Original stays at 12

#### Scenario: Both emptied
- **WHEN** a copy has no version, and the owner empties both boxes and saves
- **THEN** it stays on the list with no version and no price

### Requirement: Set price says what saving does
Before Save, Set price SHALL say when copies with no version will become Original or RS, and when a copy will be added, and update this as the boxes change.

#### Scenario: Filling RS
- **WHEN** JiWoo 107Z is on the list once with no version, at 12, and the owner types 5 in the RS box
- **THEN** the dialog says that copies with no version become Original, and that one RS copy will be added

#### Scenario: Both versions there
- **WHEN** both versions are on the list
- **THEN** no such line shows

### Requirement: Set price on several collections
When Set price on an unbound sale list is about to change more than one collection, or one that can't have a version, it SHALL ask for one ask. It SHALL give it to every copy of each version ticked, change no version and add nothing.

#### Scenario: Two collections with versions
- **WHEN** duplicates are combined, and the owner ticks JiWoo 107Z, Original at 12 and RS at 5, and SeoYeon 104Z, and sets 8
- **THEN** all of them are at 8, and the Original and RS copies of JiWoo 107Z are still Original and RS

#### Scenario: Only one version ticked
- **WHEN** duplicates are not combined, and the owner ticks the RS copy of JiWoo 107Z and SeoYeon 104Z, and sets 8
- **THEN** every RS copy of JiWoo 107Z is at 8 and its Original copies stay at 12

#### Scenario: One copy of a collection with no versions
- **WHEN** the list holds Lynn CC366 three times at 5, and the owner sets one of the three tiles to 6
- **THEN** the dialog says it changes 3 objekts, and all three are at 6

### Requirement: Set price on a bound list
On a sale list bound to a profile, Set price SHALL change only the copies it was opened for. When they are all one collection, it SHALL say that each copy has its own price on this list. It SHALL offer no version.

#### Scenario: One copy
- **WHEN** a bound sale list holds JiWoo 107Z #12 and the reprint #1270, and the owner sets #1270 to 5
- **THEN** #12 keeps its price
- **AND** the dialog said that each copy has its own price on this list

### Requirement: Adding a version already there
On an unbound sale list, with Skip duplicates off, adding a copy of a version already there SHALL add an entry and give all copies of that version the new ask. A price or note left blank SHALL be taken from the copy of that version added last. With both left blank, the entries already there SHALL not change. When two adds happen at once, the later one's ask SHALL hold for all copies. The dialog SHALL say that copies already there change too.

#### Scenario: Another price
- **WHEN** "season one" holds JiWoo 107Z as RS at 5, and the owner adds it from a tile that shows RS, at 6, with Skip duplicates off
- **THEN** the list holds two RS copies, both at 6

#### Scenario: No price entered
- **WHEN** the owner adds it with no price and no note
- **THEN** the new copy is at 5, and the one already there is unchanged

#### Scenario: Only a price entered
- **WHEN** the RS copy is at 5 with the note "mint", and the owner adds another at 6 with no note
- **THEN** both are at 6 with the note "mint"

#### Scenario: Two tabs at once
- **WHEN** two tabs add an RS copy at the same moment, one at 6 and one at 7
- **THEN** all RS copies have one price, 6 or 7

### Requirement: Adding from a tile that shows RS
Adding to an unbound sale list from a tile that shows RS SHALL add an RS entry when the collection can have a version. From any other tile the entry SHALL have no version of its own, and join the Original copies when there are some. Other lists SHALL take what they take today.

#### Scenario: A reprint on a profile
- **WHEN** rin.t adds the reprint JiWoo 107Z #1270 from a profile to "season one"
- **THEN** the list gains JiWoo 107Z as RS

#### Scenario: An original, or the collection
- **WHEN** rin.t adds JiWoo 107Z #12, or JiWoo 107Z from the home page, to a list without it
- **THEN** the entry has no version

#### Scenario: Combined tile with both versions
- **WHEN** duplicates are combined on a profile, and rin.t adds the tile that stands for an original and a reprint
- **THEN** one entry is added, with no version

#### Scenario: To a want list
- **WHEN** rin.t adds the reprint #1270 to a want list
- **THEN** it is added with no version

### Requirement: Duplicates by version
With Skip duplicates on, adding to an unbound sale list SHALL skip an objekt with no version when any copy of the collection is on the list, and an RS one only when an RS copy is. A skipped objekt SHALL change nothing on the list.

#### Scenario: RS beside an Original
- **WHEN** "season one" holds JiWoo 107Z as Original only, and rin.t adds the reprint #1270 with Skip duplicates on
- **THEN** an RS copy is added

#### Scenario: RS already there
- **WHEN** the list holds an RS copy at 5, and rin.t adds the reprint #1270 at 6 with Skip duplicates on
- **THEN** it is counted as already in the list, and the RS copy stays at 5

#### Scenario: The collection
- **WHEN** the list holds only an RS copy, and rin.t adds JiWoo 107Z from the home page with Skip duplicates on
- **THEN** it is skipped

### Requirement: Versions in copies
As an exception to Copied entries, a version SHALL go along from one unbound sale list to another, and to no other list. A bound list copied to an unbound sale list SHALL give each collection once with no version for its originals, and once as RS for its reprints. An unbound sale list copied to a bound list SHALL bring only copies of the versions it names of a collection, or every copy when one of its entries has no version.

#### Scenario: Between unbound sale lists
- **WHEN** the owner copies unbound sale list "season one", with JiWoo 107Z as Original at 12 and as RS at 5, as an unbound sale list
- **THEN** the new list holds both, with their versions and prices

#### Scenario: To another type
- **WHEN** the owner copies "season one" as a general list or a want list
- **THEN** the new list holds JiWoo 107Z twice, with no version

#### Scenario: From a bound list
- **WHEN** the owner copies a bound sale list with JiWoo 107Z #12, #40 and the reprint #1270 as an unbound sale list
- **THEN** the new list holds JiWoo 107Z once with no version and once as RS, with no prices

#### Scenario: RS only, to a bound list
- **WHEN** the owner copies an unbound sale list that holds JiWoo 107Z only as RS as a sale list on a profile that owns #12 and the reprint #1270
- **THEN** the new list holds #1270 and not #12

### Requirement: Import version
Import into an unbound sale list SHALL read a `version` column: `original`, `reprint` or `rs`, in any case. An empty cell, or a file without the column, SHALL mean no version. Any other list SHALL ignore the column, and name it once in the preview when it is filled.

#### Scenario: Old file
- **WHEN** the owner imports a file exported before versions
- **THEN** it imports with no version on any entry

#### Scenario: Both versions
- **WHEN** a file has JiWoo 107Z as `original` at 12 and as `reprint` at 5, and the list is empty
- **THEN** the list holds an Original at 12 and an RS at 5

#### Scenario: Version on an objekt with one version
- **WHEN** a row gives Lynn CC366 the version `reprint`
- **THEN** the row is left out, and the preview says that this objekt has only one version

#### Scenario: Unreadable version
- **WHEN** a row's version is "first"
- **THEN** the row is left out, and the preview says what the column takes

### Requirement: Import changes asks
A row for a version an unbound sale list already holds SHALL add nothing. Its ask SHALL replace the ask of all copies of that version, unless a copy has that ask, or the file only says what the copies say. Of several rows for one version, the last SHALL win. A blank price or note SHALL be taken from the rows before it, then from the list. The preview SHALL list each version whose ask changes, with its new price, and each row whose own ask is not used.

#### Scenario: New price in the file
- **WHEN** "season one" holds two RS copies of JiWoo 107Z at 5, and the owner imports a row of it as `reprint` at 6
- **THEN** the preview lists the row as one that changes the list, with 6, and after Import both copies are at 6 and none is added

#### Scenario: Blank price
- **WHEN** the row has no price and no note
- **THEN** it is counted as already on the list, and nothing changes

#### Scenario: Old prices exported and imported again
- **WHEN** a list holds SeoYeon 104Z twice with no version, at 12 with the note "mint" and at 5 with none, and the owner imports that list's own export into it
- **THEN** nothing changes

#### Scenario: Cancel
- **WHEN** the owner reads the preview and presses Cancel
- **THEN** no price on the list has changed

#### Scenario: A tab from before the release
- **WHEN** a tab whose preview can't show a price change imports a file that has one
- **THEN** the price stays, and the row counts as already on the list

### Requirement: Version in the CSV
The CSV export SHALL have a `version` column, last, holding `original` or `reprint` where an entry's owner has said it, and empty otherwise. It SHALL be in English in every language.

#### Scenario: Export and import again
- **WHEN** the owner exports "season one", with JiWoo 107Z as Original at 12 and as RS at 5, and imports the file into an empty unbound sale list
- **THEN** the second list has the same two entries, with their versions, prices and notes

#### Scenario: A bound list
- **WHEN** the owner exports a bound sale list that holds a reprint
- **THEN** the column is there and empty

### Requirement: Version in the Discord format
The Discord format SHALL write "(Original)" or "(RS)" after a collection whose entries have that version, before its quantity, and give each version of a collection its own item. Entries with no version SHALL read as today. The words SHALL be in English in every language, and keep their capitals when the collection is in lower case.

#### Scenario: Both versions
- **WHEN** the owner formats a list with JiWoo 107Z once as Original and twice as RS, with quantities on
- **THEN** the text has "A107Z (Original)" and "A107Z (RS) (x2)"

#### Scenario: No version
- **WHEN** a list holds JiWoo 107Z twice with no version
- **THEN** the text has "A107Z (x2)"

## MODIFIED Requirements

### Requirement: Price on a combined card
On a sale list with duplicates combined, a card that stands for several entries SHALL show their lowest and highest price as a range, or one price when they are equal. The viewer's converted amounts SHALL follow the same rule. Entries without a price SHALL be left out of the range. A card whose entries differ in version or note SHALL list its prices instead (see Note on a combined card).

#### Scenario: Two prices
- **WHEN** "season one", in USD, holds SeoYeon 104Z at 12 and at 5 with no version and no note, and a viewer combines duplicates
- **THEN** its card shows $5.00–$12.00

#### Scenario: Same price
- **WHEN** a list holds two entries of a collection, both at 5
- **THEN** the combined card shows $5.00

#### Scenario: One without a price
- **WHEN** a list holds two entries of a collection, one at 5 and one with no price
- **THEN** the combined card shows $5.00

#### Scenario: No price, one quote-your-own-price
- **WHEN** a list holds two entries of a collection, one with quote-your-own-price and one with nothing set
- **THEN** the combined card reads quote-your-own-price

#### Scenario: Bound list
- **WHEN** a bound sale list holds #12 at 20 and #41 at 8 of one collection and a viewer combines duplicates
- **THEN** the card shows $8.00–$20.00

#### Scenario: Not combined
- **WHEN** a viewer opens "season one" with duplicates not combined
- **THEN** SeoYeon 104Z has two cards, each with its own price and note

### Requirement: Note on a combined card
On a sale list with duplicates combined, a card that stands for several entries SHALL show their note once when all of them have the same one. When their versions or notes differ, it SHALL show each price beside its note in place of the range, in the order they were added, with RS last. A line SHALL name its version, Original or RS. Entries of one version, price and note SHALL share a line, and those with none of the three SHALL be left out.

#### Scenario: Different notes
- **WHEN** a card stands for one entry noted "Original" and one noted "Reprint"
- **THEN** it shows each price with its note, and no range

#### Scenario: No notes
- **WHEN** a card stands for two entries at 5 and at 12, neither with a note
- **THEN** it shows the range $5.00–$12.00

#### Scenario: Same note
- **WHEN** both entries are noted "Reprint"
- **THEN** it shows "Reprint"

#### Scenario: Original and RS
- **WHEN** a card stands for JiWoo 107Z as Original at 12 and as RS at 5
- **THEN** it shows "Original $12.00" and "RS $5.00", and RS reads Reprint to a screen reader

#### Scenario: A version with no price
- **WHEN** the RS copy has no price
- **THEN** its line shows RS and that it has no price

#### Scenario: One version
- **WHEN** a card stands for two RS copies at 5
- **THEN** it shows the RS chip and $5.00 once

### Requirement: Lines of prices
A combined card SHALL show three lines of prices and notes at most, then how many more there are, which opens the rest. For the owner, while not comparing, pressing one of those prices, the rest included, SHALL open Set price for that line's entries alone, or, on an unbound sale list, as Set price by version and Set price on several collections say.

#### Scenario: One of the two prices
- **WHEN** the owner presses the price beside "Reprint" on that card, on a bound list
- **THEN** Set price opens for that entry alone, and saving leaves the one noted "Original" as it was

#### Scenario: Five prices
- **WHEN** a card stands for five entries with five prices and notes
- **THEN** it shows the first three and "+2 more", which opens the other two

#### Scenario: A line of one version
- **WHEN** the owner presses the price beside RS on an unbound sale list
- **THEN** Set price opens with the Original box and the RS box

### Requirement: Set price over different prices
When the entries Set price is about to change differ in price, quote-your-own-price or note, it SHALL say so, and that saving gives them all the same ones. With an Original and an RS box, this SHALL be about copies of one version that differ. It SHALL not block saving.

#### Scenario: Combined card with two prices
- **WHEN** duplicates are combined and the owner opens Set price on the card of SeoYeon 104Z, at 12 and at 5 with no version
- **THEN** the dialog says that they differ and that saving gives them all the same price and note

#### Scenario: Ticked combined card
- **WHEN** duplicates are combined, the owner ticks only the card of Lynn CC366, at 12 and at 5, and opens Set price from the select bar
- **THEN** the dialog counts 2 objekts and says that they differ, and saving 8 sets both to 8

#### Scenario: Same values
- **WHEN** the owner opens Set price on two entries that are both at 5 with no note
- **THEN** no such line shows

#### Scenario: Two versions, two prices
- **WHEN** the owner opens Set price on JiWoo 107Z, Original at 12 and RS at 5
- **THEN** no such line shows

### Requirement: Import into an unbound list
On a list not bound to a profile, each row SHALL add one entry of its collection, so repeated rows add it as many times, each with its own values, except that on a sale list the rows of one version share one ask, the last one's (see One ask per version). A want list SHALL take at most 20 of a collection, and the rows over that SHALL be reported.

#### Scenario: Want count
- **WHEN** a file with three rows of Atom01 JinSoul 101Z is imported into a want list without it
- **THEN** the list wants 3 of it

#### Scenario: Two prices
- **WHEN** a file with two rows of a collection, priced 5000 and 6000, is imported into an unbound sale list without it
- **THEN** the list holds two entries of it, both at 6000, and the preview had listed the row with 5000 as one whose price is not used

#### Scenario: Over the most a want list takes
- **WHEN** a file has 22 rows of a collection a want list does not hold
- **THEN** 20 are added and 2 are reported as over the limit

#### Scenario: Two prices for two versions
- **WHEN** the two rows are JiWoo 107Z as `original` at 5000 and as `reprint` at 6000
- **THEN** the list holds an Original at 5000 and an RS at 6000

### Requirement: Import skips what the list holds
Import SHALL never remove an entry, or change one except as Import changes asks says. A row SHALL be skipped and counted as already on the list when its copy is an entry of a bound list, or its collection, in that version, had an entry of its own on an unbound list before the import; an objekt there only through a rule does not count. On a bound list, a row that names no copy SHALL first be matched to a copy already listed. Importing the same file twice SHALL add nothing the second time.

#### Scenario: Price kept
- **WHEN** a sale list holds copy #12 at 5000 and the file has it at 4000
- **THEN** the row is skipped as already on the list and #12 stays at 5000

#### Scenario: Want already there
- **WHEN** a want list wants 1 of a collection and the file has three rows of it
- **THEN** all three are skipped and the list still wants 1

#### Scenario: Same file twice on a bound list
- **WHEN** the owner imports two rows of a collection with no serial, then imports the file again, while the profile holds four copies
- **THEN** the second import adds nothing and counts both rows as already on the list

#### Scenario: Wanted through a rule
- **WHEN** a want list wants a collection only through a rule and the file has a row of it
- **THEN** the row adds it as an entry of its own

#### Scenario: The other version
- **WHEN** an unbound sale list holds JiWoo 107Z as Original, and the file has a row of it as `reprint`
- **THEN** the row adds an RS entry

### Requirement: Import leaves out rows with a problem
A row that can't be added SHALL be left out without stopping the others, and reported with its row number as the spreadsheet shows it and one reason: no objekt named, unknown collection, not held by the profile, not transferable, the same copy as another row, over the want limit, a version the objekt doesn't have, or a value that can't be read. A row with an unreadable value SHALL NOT be added without it. The rule lines of an export SHALL be skipped and counted, not reported as problems.

#### Scenario: Unreadable price
- **WHEN** row 14 of an import into a sale list has the price "ask me"
- **THEN** the preview lists row 14 as having a price that can't be read, and it is not added

#### Scenario: Sold since the export
- **WHEN** a file of 500 copies is imported and the profile no longer holds 3 of them
- **THEN** the preview says 497 will be added and lists the 3 rows as not held

#### Scenario: Copy listed twice in the file
- **WHEN** two rows have the same `token_id`
- **THEN** the first is added and the second is reported as the same copy as another row

#### Scenario: Rules in the file
- **WHEN** the owner imports the export of a want list with two rules
- **THEN** the preview says 2 rules were not imported and that rules are added on the list

### Requirement: Import preview and save
After a file is read, import SHALL show a preview before anything is saved: how many objekts will be added, how many are already on the list, and what is left out. Import SHALL be unavailable when nothing would be added or changed. On Import the server SHALL check every row again, adding only copies the preview showed, and save all it adds together or nothing. The owner SHALL then be told how many were added, and any fewer than the preview said.

#### Scenario: Cancel
- **WHEN** the owner reads the preview and presses Cancel
- **THEN** the list is unchanged

#### Scenario: Nothing to add
- **WHEN** every row is already on the list and no ask would change
- **THEN** the preview says so and Import can't be pressed

#### Scenario: Copy sent away after the preview
- **WHEN** the preview chose #2041 and the profile sends it away before the owner presses Import
- **THEN** #2041 is not added, no other copy takes its place, and the message says one fewer was added

#### Scenario: Save fails
- **WHEN** saving fails partway through a 12,000-row import
- **THEN** no entry of that import is on the list

#### Scenario: Only prices change
- **WHEN** a file adds nothing to an unbound sale list and changes the price of three versions
- **THEN** Import can be pressed, and the message then says that 3 were updated

## REMOVED Requirements

### Requirement: Add another price
**Reason**: A second price on an unbound sale list is now the price of a version, Original or RS, and each version has one ask. A free second price can no longer be told apart from a mistake.
**Migration**: Set price has a box for each version. Entries added with Add another price keep their price and note until their owner sets the price of that collection, adds it or imports it again. What Set price says on a bound list is now in Set price on a bound list.
