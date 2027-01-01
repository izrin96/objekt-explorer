# Spec Delta

## ADDED Requirements

### Requirement: Note on an objekt
An objekt on a list of any type SHALL hold at most one note of its owner's, of up to 255 characters, which everyone who can see the list can read. An objekt there only through a rule SHALL hold none. A note is words only: it SHALL change no match, count, order, price or alert, and SHALL block nothing. A copy added to a have or general list beside others of its collection SHALL start with no note.

#### Scenario: A visitor reads a note
- **WHEN** rin.t opens mia's have list "spares", where Lynn SCO #12 has the note "small dent"
- **THEN** its card shows a note icon, and hovering, tapping or pressing it opens "small dent"

#### Scenario: Names hidden on cards
- **WHEN** the visitor has turned card names off
- **THEN** the note icon still shows

#### Scenario: Matches are as before
- **WHEN** the owner writes "not for trade" on Lynn SCO #12 of a list on Trade
- **THEN** it is matched, counted, alerted about and asked for as before

### Requirement: Set note
On their have, want or general list the owner SHALL set, change or remove the note of one or several objekts through Set note, in a card's menu and on the select bar. Saving an empty field SHALL remove it. Setting a note SHALL NOT bump the list. Set note SHALL not show on a sale list, whose notes are in Set price, on a rule's objekts, while comparing, or to anyone else. A request for a sale list, or naming an entry that is a rule's or not on the list, SHALL be refused with nothing written.

#### Scenario: One objekt
- **WHEN** the owner opens the menu of Lynn SCO #12 on have list "spares", chooses Set note, types "small dent" and saves
- **THEN** its card shows the note icon, and the list keeps its place on Trade

#### Scenario: Several at once
- **WHEN** the owner ticks three objekts, chooses Set note, types "only together" and saves
- **THEN** each of the three has that note

#### Scenario: Remove
- **WHEN** the owner empties the field on Lynn SCO #12 and saves
- **THEN** its card shows no note icon

#### Scenario: A sale list
- **WHEN** the owner opens the menu of an objekt on a sale list
- **THEN** it offers Set price, which holds the note, and no Set note

#### Scenario: Gone meanwhile
- **WHEN** one of the ticked objekts was removed in another tab before the owner saves
- **THEN** no note is written, and the message says to refresh and try again

### Requirement: Set note says who reads it
The Set note dialog SHALL say that everyone who can see the list can read the note.

#### Scenario: Opened for one objekt
- **WHEN** the owner opens Set note on Lynn SCO #12
- **THEN** the dialog reads "Everyone who can see this list can read it." under its title

### Requirement: Set note over different notes
When the entries Set note is about to change have different notes, or only some have one, it SHALL say so, and that saving gives them all the same one. The field SHALL start with the note of the one added first that has any. It SHALL not block saving, and Save SHALL be disabled only while it would change nothing.

#### Scenario: Two notes
- **WHEN** the owner opens Set note on Lynn SCO #12, noted "small dent", and #30, noted "sealed"
- **THEN** the dialog says that they differ, its field holds "small dent", and Save can be pressed

#### Scenario: All the same
- **WHEN** both are noted "sealed"
- **THEN** no such line shows, and Save can't be pressed until the field changes

### Requirement: Note on a want tile
On a want list a note SHALL belong to the tile, one collection in one version, and all copies wanted SHALL share it. Set note on a tile SHALL write it for its whole count. A copy added to a tile SHALL take the tile's note. Where a tile's copies hold different notes, from before this requirement or after Set version, the tile SHALL show each once until its owner sets one.

#### Scenario: Three wanted
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times and the owner sets its note to "any condition"
- **THEN** its one tile shows the note once

#### Scenario: A trade delivers one
- **WHEN** the list takes off what a trade delivers, and a verified trade delivers one Kim Lip 201A
- **THEN** it is wanted 2 times and keeps "any condition"

#### Scenario: Added again
- **WHEN** the owner adds Kim Lip 201A once more with Skip duplicates off
- **THEN** it is wanted one more time, under the same note

#### Scenario: Original and RS
- **WHEN** JiWoo 107Z is wanted as Original and as RS, and the owner sets a note on the RS tile
- **THEN** the Original tile has no note

#### Scenario: Wanted by hand and by a rule
- **WHEN** the owner takes off Kim Lip 201A, which has a note, and a rule wants it too
- **THEN** the rule goes on wanting it, with no note

### Requirement: Notes on a combined card without prices
On a have or general list with duplicates combined, a card that stands for several entries SHALL show one note icon when any of them has a note. It SHALL open each distinct note once, a line each, in the order the entries were added.

#### Scenario: A have list
- **WHEN** duplicates are combined on a have list with Lynn SCO #12 noted "small dent", #30 noted "sealed" and #41 with no note
- **THEN** its card shows 3 and one note icon, which opens "small dent" and "sealed", a line each

#### Scenario: The same note twice
- **WHEN** #12 and #30 are both noted "sealed"
- **THEN** the icon opens "sealed" once

### Requirement: Notes of a set's objekts
An objekt in a set SHALL keep its own note. On a have list Set note SHALL show for it, in its menu and with its set ticked, and SHALL change nothing of the set: what the set asks is not in a note. Grouping and Ungroup SHALL keep the notes.

#### Scenario: One objekt of a set
- **WHEN** the owner of have list "doubles" opens Lynn 103Z, which is in a set of 4 that wants 6, and sets its note to "small dent"
- **THEN** the set still reads "Set of 4 · wants 6", and opening its tile shows "small dent"

#### Scenario: A ticked set and a loose objekt
- **WHEN** the owner ticks that set and one loose objekt, and sets a note
- **THEN** all five have it

#### Scenario: On a sale list
- **WHEN** the owner opens the menu of an objekt in a set on a sale list
- **THEN** there is neither Set price nor Set note

### Requirement: Notes in copies of a list
Copy as new list, Copy from a list… and Keep a copy SHALL carry notes between all types. An entry made from one entry SHALL take its note. One made from several, and all entries that make one want tile or, on an unbound sale list, one ask, SHALL take the note those all had, and none when they differ or only some had one. One entry that becomes several copies SHALL give each its note. Between unbound sale lists each entry SHALL keep its own.

#### Scenario: Have to sale
- **WHEN** the owner copies bound have list "spares", with Lynn SCO #12 noted "small dent", as a sale list on the same profile
- **THEN** #12 has "small dent" there, and no price

#### Scenario: Several copies become one entry
- **WHEN** a bound list holds Lynn SCO #12 noted "small dent" and #30 with no note, and the owner copies it as an unbound list
- **THEN** Lynn SCO is there once, with no note

#### Scenario: Several copies with the same note
- **WHEN** both are noted "sealed"
- **THEN** Lynn SCO is there once, noted "sealed"

#### Scenario: One entry becomes several copies
- **WHEN** an unbound have list holds Lynn SCO noted "sealed", and the owner copies it to a profile that owns #12 and #30
- **THEN** both copies are noted "sealed"

#### Scenario: Each version's note
- **WHEN** an unbound sale list has JiWoo 107Z as Original noted "first print" and as RS noted "new", and it is copied to a profile that owns #12 and the reprint #1270
- **THEN** #12 is noted "first print" and #1270 "new", with no prices

#### Scenario: To a want list
- **WHEN** an unbound general list holds Kim Lip 201A twice, noted "a" and "b", and is copied as a want list
- **THEN** it is wanted 2 times, with no note

### Requirement: Notes in files and text
The CSV export's `note` column SHALL hold each entry's note, on a list of any type. Share text and the Discord format SHALL hold no note.

#### Scenario: Export and import again
- **WHEN** the owner exports have list "spares", with Lynn SCO #12 noted "small dent", and imports the file into an empty have list on the same profile
- **THEN** #12 has the note "small dent" there

#### Scenario: Discord format
- **WHEN** the owner formats "spares" for Discord
- **THEN** the text holds no note

## MODIFIED Requirements

### Requirement: Copied entries
A copy SHALL carry the source's entries in their order, converted to the new list's binding:
- unbound to unbound: every collection, duplicates included, on a want list at most 20 entries of each (see Want count);
- bound to unbound: each collection once;
- to a bound list: on the same profile, the copies it still owns and can transfer; otherwise every copy it owns and can transfer of each collection.

Price and quote-your-own-price SHALL go along only from sale to sale, with an entry that carries over one to one. Notes go as Notes in copies of a list says.

#### Scenario: Bound to unbound
- **WHEN** the owner copies a bound have list holding serials #12 and #40 of one collection and one copy of another as a general list
- **THEN** the new list holds two entries, one per collection

#### Scenario: Unbound to bound
- **WHEN** the owner copies an unbound general list of three collections as a have list bound to a profile that owns two copies of the first collection and none of the others
- **THEN** the new list holds those two copies, and two collections are reported left out

#### Scenario: Same profile keeps owned copies
- **WHEN** the owner copies a bound sale list of five copies, one of which the profile has since sent away, as a sale list on the same profile
- **THEN** the new list holds the four owned copies with their prices and notes, and one is reported left out

#### Scenario: Type change drops prices
- **WHEN** the owner copies an unbound sale list with priced entries, one of them noted "mint", as an unbound have list
- **THEN** the new list's entries carry no price or quote-your-own-price, and that one keeps "mint"

#### Scenario: Copies that can't be transferred are left out
- **WHEN** the owner copies a bound have list of five copies, one of which can't be transferred, as a have list on the same profile
- **THEN** the new list holds the other four, and one is reported left out

#### Scenario: Want counts come along
- **WHEN** the owner copies "binary hunt", which wants Kim Lip 201A 3 times, as a new want list
- **THEN** the new list wants Kim Lip 201A 3 times

#### Scenario: Over the limit
- **WHEN** the owner copies an unbound general list holding one collection 25 times as a want list
- **THEN** the new list wants it 20 times, and 5 are reported left out

### Requirement: Import values
Import SHALL set each row's `note` on its entry, and on a sale list its `price` and `is_qyop`, in the list's own currency. On a have or want list it SHALL set `ratio`, 1 to 99, leaving the entry to follow its post or list where it is blank, or the "Ratio for all" the list goes by. A 1 with nothing to follow SHALL be none. A filled column the list's type does not use SHALL be ignored and named once in the preview. A note SHALL lose the apostrophe the export puts before a formula character.

#### Scenario: Prices per row
- **WHEN** two rows of an import into a sale list have prices 5000 and 1,250.50
- **THEN** their entries are priced 5000 and 1250.5 in the list's currency

#### Scenario: Price on a want list
- **WHEN** the owner imports a file with a filled `price` column into a want list
- **THEN** its objekts are added, and the preview says once that `price` was not used

#### Scenario: Ratio for all
- **WHEN** a have list in no post whose Ratio for all is 2 imports a row with ratio 2 and a row with ratio 3
- **THEN** the first entry follows the list and the second has its own ratio of 3

#### Scenario: Ratio out of range
- **WHEN** a row of an import into a have list has ratio 120
- **THEN** the row is reported with "Ratio must be 1 to 99" and left out

#### Scenario: Formula guard
- **WHEN** a note was exported as `'=1+1` and is imported into a sale list
- **THEN** the entry's note is `=1+1`

#### Scenario: Note on a have list
- **WHEN** a row of an import into a have list has the note "small dent"
- **THEN** its entry has that note, and the preview doesn't name `note` as unused

#### Scenario: Note too long
- **WHEN** a row of an import into a general list has a note of 300 characters
- **THEN** the row is left out, and the preview says that a note must be 255 characters or fewer

### Requirement: Import into an unbound list
On a list not bound to a profile, each row SHALL add one entry of its collection, so repeated rows add it as many times, each with its own values, except that on a sale list the rows of one version share one ask, the last one's (see One ask per version), and on a want list the rows of one tile share one note, the last one given. The preview SHALL list the rows whose own note is not used. A want list SHALL take at most 20 of a collection, and the rows over that SHALL be reported.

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

#### Scenario: Two notes for one want
- **WHEN** a file with three rows of Kim Lip 201A, noted "a", "b" and nothing, is imported into a want list without it
- **THEN** the list wants it 3 times with the note "b", and the preview had listed the row with "a" as one whose note is not used

#### Scenario: Two notes on a general list
- **WHEN** the first two rows are imported into an unbound general list
- **THEN** it holds two entries, noted "a" and "b"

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

#### Scenario: Note kept
- **WHEN** a have, want or general list, or a bound sale list, holds Lynn SCO with the note "small dent", or with none, and the file has it with "sealed"
- **THEN** the row is skipped as already on the list, and the note stays as it was

### Requirement: Set count
The owner of a want list SHALL be able to set the want count of one or more collections added by hand, from 1 to 20, through a Set count action beside the other entry actions, up to 500 collections at once. Every tile chosen SHALL end at the number given (see `web-want-versions`). A raised count SHALL keep ratio and note, a lowered one the note, unless only the copies taken off had it. Setting a count SHALL NOT bump the list or alert anyone again. A rule's tile SHALL offer no Set count.

#### Scenario: Want three
- **WHEN** the owner opens the menu of Kim Lip 201A on "binary hunt", chooses Set count, enters 3 and saves
- **THEN** its tile shows 3, and the list's place in the Trade feed is unchanged

#### Scenario: Several at once
- **WHEN** the owner selects three collections, wanted 1, 2 and 5 times, and sets the count to 2
- **THEN** each of the three is wanted 2 times

#### Scenario: Saved twice
- **WHEN** the same Set count request for 3 reaches the server twice
- **THEN** the collection is wanted 3 times

#### Scenario: Ratio kept
- **WHEN** Kim Lip 201A has ratio 2 and the owner raises its count from 1 to 3
- **THEN** its tile still reads "2:1"

#### Scenario: Out of range
- **WHEN** a request sets a count of 0 or 21
- **THEN** it is refused and the list is unchanged

#### Scenario: Not on the list by hand
- **WHEN** a request sets the count of two collections, one of which only a rule wants
- **THEN** it is refused and neither changes

#### Scenario: Visitor
- **WHEN** someone else opens "binary hunt"
- **THEN** the tiles show their numbers and no Set count action shows

#### Scenario: One of two versions
- **WHEN** JiWoo 107Z is wanted once as Original and twice as RS, and the owner sets the count of the RS tile to 4
- **THEN** it is wanted once as Original and 4 times as RS

#### Scenario: Over the limit together
- **WHEN** it is wanted 15 times as Original, and a request sets the RS to 6
- **THEN** it is refused and neither changes

#### Scenario: Note kept
- **WHEN** Kim Lip 201A is noted "any condition" and the owner sets its count from 1 to 3, then to 2
- **THEN** its tile still shows "any condition"

### Requirement: Sets on the list page
A list page SHALL show its sets in a block of their own above its loose objekts, each as the tile a Trade post shows. With any set, both parts SHALL have a heading and count. Past 8 sets, a button SHALL show the rest in place. An objekt in a set SHALL not show among the loose ones; a loose copy of the same collection SHALL. A tile SHALL open to the set's objekts, each distinct note they have, and for the owner Edit this set and Ungroup. The page's total SHALL count every objekt.

#### Scenario: Beside loose objekts
- **WHEN** a list holds 2 sets of 4 and 3 loose objekts
- **THEN** the page shows "Sets 2" with two named tiles, then "Loose 3" with three cards, and the total reads 11

#### Scenario: A visitor
- **WHEN** someone else opens a set's tile on that page
- **THEN** its objekts show, with neither Edit this set nor Ungroup

#### Scenario: Many sets
- **WHEN** a list holds 170 sets and some loose objekts
- **THEN** 8 tiles and "Show all 170 sets" stand above the loose ones, and pressing it shows the rest there, with focus on the first new tile

#### Scenario: Sorted or grouped
- **WHEN** the visitor picks another sort, or Group by Member
- **THEN** the loose objekts follow it, and the sets stay above them, the newest made first

#### Scenario: No sets
- **WHEN** a list holds no set, or a Compare is active
- **THEN** the page shows its objekts as before, with no heading for either part

#### Scenario: On a phone
- **WHEN** the page shows at 390 px
- **THEN** no name or label is cut, and the page does not scroll sideways

### Requirement: An objekt of a set in the objekt view
An objekt opened from a set on a list page SHALL say in its objekt view that this copy goes only as part of a set, with the set's name and label. Its owner's menu SHALL hold Edit this set, Ungroup and Remove from list, and on a have list Set note. It SHALL offer no Select, since a set is ticked whole.

#### Scenario: A visitor looks closer
- **WHEN** a visitor opens Lynn A2 101Z from its set on "spares"
- **THEN** the view shows "Lynn A2 101Z–104Z" and "Set of 4 · $9.00", and says that this copy goes only as part of that set
