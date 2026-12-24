# Spec Delta

## ADDED Requirements

### Requirement: Import into a list
The owner of a list SHALL be able to add objekts to it from a file, through Import beside Export in the list's menu and a button on the list while it is empty. Nobody else SHALL be offered it, and the server SHALL refuse an import into a list the caller does not own, or into a list bound to a Cosmo profile no longer linked to them.

#### Scenario: Owner's menu
- **WHEN** the owner opens the menu of list "binary hunt"
- **THEN** it offers Import beside Export

#### Scenario: Empty list
- **WHEN** the owner opens their empty sale list "store stock"
- **THEN** the page offers Import beside its other way to add objekts

#### Scenario: Visitor
- **WHEN** a visitor opens the menu of "binary hunt"
- **THEN** it offers Export and no Import

#### Scenario: Profile no longer linked
- **WHEN** a request imports into a list bound to a Cosmo profile the caller has unlinked
- **THEN** it is refused and nothing is added

### Requirement: Import files
Import SHALL read a CSV file (UTF-8, separated by commas, semicolons or tabs) and the first sheet of an `.xlsx` file, up to 5 MB and 20,000 rows, not counting the header and blank rows. A file of another type, over a limit, unreadable, or with no column that names an objekt SHALL be refused with a message saying which, and nothing SHALL be sent to the server. The file itself SHALL never leave the browser.

#### Scenario: Excel workbook
- **WHEN** the owner picks an `.xlsx` workbook with two sheets
- **THEN** the rows of the first sheet are read

#### Scenario: Semicolons
- **WHEN** the owner picks a CSV that a spreadsheet saved with semicolons
- **THEN** its columns are read as they would be with commas

#### Scenario: Too many rows
- **WHEN** the owner picks a file of 20,001 objekt rows
- **THEN** it is refused with a message naming the 20,000-row limit

#### Scenario: Old Excel file
- **WHEN** the owner picks an `.xls` file
- **THEN** it is refused with a message to save it as `.xlsx` or CSV

#### Scenario: Not UTF-8
- **WHEN** the owner picks a CSV saved in another encoding, with a Korean note
- **THEN** it is refused with a message to save it as CSV UTF-8 or `.xlsx`

### Requirement: Import columns
Import SHALL read the CSV export's headers in any order, whatever their case and spacing, and ignore columns it does not know. A file exported from a list SHALL import as it is. Every row SHALL name its objekt by the first of these it fills: `token_id`, `collection_slug`, `collection_id`, or `season`, `member` and `collection_no` together. The dialog SHALL offer a template with the headers that fit the list.

#### Scenario: Exported file
- **WHEN** the owner exports a general list and imports the file into another, empty general list
- **THEN** the second list holds the same collections, each as many times as the first

#### Scenario: Hand-made sheet
- **WHEN** a sheet has only the columns "Collection ID" and "My notes", with "Atom01 JinSoul 101Z" in a row
- **THEN** the row names Atom01 JinSoul 101Z and "My notes" is ignored

#### Scenario: Season, member and number
- **WHEN** a row holds Ever01, JooBin and 353Z in `season`, `member` and `collection_no`
- **THEN** it names Ever01 JooBin 353Z

#### Scenario: Token and collection disagree
- **WHEN** a row's `token_id` is a copy of one collection and its `collection_slug` names another
- **THEN** the row means the copy

### Requirement: Import values
On a sale list, import SHALL set each row's `price`, `is_qyop` and `note` on its entry, in the list's own currency. On a have or want list it SHALL set `ratio`, leaving the entry to follow the list where the row's ratio is blank, 1, or the list's own. A filled column the list's type does not use SHALL be ignored and named once in the preview. A note SHALL lose the apostrophe the export puts before a formula character.

#### Scenario: Prices per row
- **WHEN** two rows of an import into a sale list have prices 5000 and 1,250.50
- **THEN** their entries are priced 5000 and 1250.5 in the list's currency

#### Scenario: Price on a want list
- **WHEN** the owner imports a file with a filled `price` column into a want list
- **THEN** its objekts are added, and the preview says once that `price` was not used

#### Scenario: Ratio for all
- **WHEN** a have list whose Ratio for all is 2 imports a row with ratio 2 and a row with ratio 3
- **THEN** the first entry follows the list and the second has its own ratio of 3

#### Scenario: Formula guard
- **WHEN** a note was exported as `'=1+1` and is imported into a sale list
- **THEN** the entry's note is `=1+1`

### Requirement: Import into a bound list
On a list bound to a profile, each row SHALL stand for one copy: the one its `token_id` names, else one of its collection with the row's `serial`, else one of its collection with no serial asked for, the highest serial first. Only transferable copies the profile holds SHALL be added, and no row SHALL be given a copy it did not name when it named one. The preview SHALL show the serial of every copy import chose.

#### Scenario: Collection only
- **WHEN** the profile holds Atom01 JinSoul 101Z #12, #340 and #2041, none on the list, and the file has two rows of it with no serial
- **THEN** #2041 and #340 are added, and the preview shows both as chosen

#### Scenario: More rows than copies
- **WHEN** the file has four such rows and the profile holds three copies
- **THEN** three are added and the fourth is reported as not held

#### Scenario: Serial not held
- **WHEN** a row asks for #77 and the profile holds only #12 of that collection
- **THEN** the row is reported as not held, and #12 is not added for it

#### Scenario: Not transferable
- **WHEN** a row's `token_id` names a copy the profile holds that can't be transferred
- **THEN** the row is reported as not transferable

### Requirement: Import into an unbound list
On a list not bound to a profile, each row SHALL add one entry of its collection, so repeated rows add it as many times, each with its own values. A want list SHALL take at most 20 of a collection, and the rows over that SHALL be reported.

#### Scenario: Want count
- **WHEN** a file with three rows of Atom01 JinSoul 101Z is imported into a want list without it
- **THEN** the list wants 3 of it

#### Scenario: Two prices
- **WHEN** a file with two rows of a collection, priced 5000 and 6000, is imported into an unbound sale list without it
- **THEN** the list holds two entries of it, at 5000 and 6000

#### Scenario: Over the most a want list takes
- **WHEN** a file has 22 rows of a collection a want list does not hold
- **THEN** 20 are added and 2 are reported as over the limit

### Requirement: Import skips what the list holds
Import SHALL never change or remove an entry. A row SHALL be skipped and counted as already on the list when its copy is an entry of a bound list, or its collection had an entry of its own on an unbound list before the import; an objekt there only through a rule does not count. On a bound list, a row that names no copy SHALL first be matched to a copy already listed. Importing the same file twice SHALL add nothing the second time.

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

### Requirement: Import leaves out rows with a problem
A row that can't be added SHALL be left out without stopping the others, and reported with its row number as the spreadsheet shows it and one reason: no objekt named, unknown collection, not held by the profile, not transferable, the same copy as another row, over the want limit, or a price, note, ratio or serial that can't be read. A row with an unreadable value SHALL NOT be added without it. The rule lines of an export SHALL be skipped and counted, not reported as problems.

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

### Requirement: Formula errors in an imported workbook
A cell of an `.xlsx` file that holds a formula error SHALL read as a blank cell, not as an unreadable value. This is a known limit of reading workbooks.

#### Scenario: Price with an error
- **WHEN** a price cell of an `.xlsx` file imported into a sale list shows `#REF!`
- **THEN** the row's objekt is added with no price

### Requirement: Import preview and save
After a file is read, import SHALL show a preview before anything is saved: how many objekts will be added, how many are already on the list, and what is left out. Import SHALL be unavailable when nothing would be added. On Import the server SHALL check every row again, adding only copies the preview showed, and save all it adds together or nothing. The owner SHALL then be told how many were added, and any fewer than the preview said.

#### Scenario: Cancel
- **WHEN** the owner reads the preview and presses Cancel
- **THEN** the list is unchanged

#### Scenario: Nothing to add
- **WHEN** every row is already on the list
- **THEN** the preview says so and Import can't be pressed

#### Scenario: Copy sent away after the preview
- **WHEN** the preview chose #2041 and the profile sends it away before the owner presses Import
- **THEN** #2041 is not added, no other copy takes its place, and the message says one fewer was added

#### Scenario: Save fails
- **WHEN** saving fails partway through a 12,000-row import
- **THEN** no entry of that import is on the list
