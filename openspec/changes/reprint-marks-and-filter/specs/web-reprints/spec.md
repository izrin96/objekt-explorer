# Spec Delta

## ADDED Requirements

### Requirement: Reprint in one-line summaries
As an exception to Reprint chip, the one-line summary of an offer or trade, in My trades and on a collapsed offer in chat, SHALL mark each reprint it names with the word Reprint after the name, in the viewer's language, in place of the chip. An ask for any copy SHALL show no mark there (see No mark without a copy).

#### Scenario: My trades row
- **WHEN** rin.t gives the reprint JiWoo 107Z #1270 for mia's SeoYeon 204Z #537, and opens My trades
- **THEN** the row reads "JiWoo 107Z (Reprint) ⇄ SeoYeon 204Z"

#### Scenario: An original
- **WHEN** the same trade gives JiWoo 107Z #12, an original
- **THEN** the row reads "JiWoo 107Z ⇄ SeoYeon 204Z"

#### Scenario: Any copy asked for
- **WHEN** an open offer asks for any JiWoo 107Z
- **THEN** its row names JiWoo 107Z with no mark

#### Scenario: More objekts than the line names
- **WHEN** a side gives four objekts and only the fourth is a reprint
- **THEN** the line names the first two and "+2", with no mark

### Requirement: Reprint in trade notifications
An in-app trade notification that names a copy's serial SHALL say, with the word Reprint after the serial, when that copy is a reprint: a wrong copy sent, declined, coming up for automatic acceptance or accepted automatically, and an objekt that left the giver's wallet. It SHALL say what was known when the notification was written. A notification stored before this rule SHALL keep its text.

#### Scenario: Wrong copy sent
- **WHEN** rin.trades sends the reprint JiWoo 107Z #1270 where T-1042 asks for the original #12
- **THEN** both parties' bells say that #1270 (Reprint) was sent where the trade asks for #12

#### Scenario: Wrong copy declined
- **WHEN** mia declines that copy
- **THEN** rin.trades's bell says that mia declined #1270 (Reprint) and still needs #12

#### Scenario: Accepted automatically
- **WHEN** that copy's deadline passes instead
- **THEN** both bells say that #1270 (Reprint) was accepted in place of #12

#### Scenario: Left the wallet
- **WHEN** the reprint #1270, which rin.t owes in a trade, leaves their wallet
- **THEN** the notification names #1270 (Reprint)

#### Scenario: Stored before
- **WHEN** a user opens a notification about #1270 that was written before this rule
- **THEN** it reads as it did, with no mark

### Requirement: Reprint on a collapsed offer
A collapsed offer in a chat thread SHALL show the RS chip on each small thumbnail that stands for a reprint. A thumbnail of an ask for any copy SHALL show none.

#### Scenario: Older countered offer
- **WHEN** a thread holds an older countered offer of the reprint JiWoo 107Z #1270 for SeoYeon 204Z #537
- **THEN** its collapsed line shows RS on the JiWoo 107Z thumbnail only, and its summary reads "JiWoo 107Z (Reprint) ⇄ SeoYeon 204Z"

#### Scenario: Screen reader
- **WHEN** a screen reader reads that collapsed line
- **THEN** it reads Reprint once, from the summary

### Requirement: Version filter
A profile's collection page and the page of a list bound to a profile SHALL offer a Version filter with All, Original and RS, for every visitor. RS SHALL read Reprint to assistive technology. All SHALL be the default. Want lists, lists not bound to a profile, and the Cosmo spin account's collection page, which counts copies and lists none, SHALL not offer it.

#### Scenario: Reprints of a collection
- **WHEN** a visitor opens rin.t's collection, which holds JiWoo 107Z #12 and the reprint #1270, and chooses RS
- **THEN** the grid shows #1270 and not #12, and the count line counts only what is shown

#### Scenario: A bound have list
- **WHEN** a visitor chooses Original on rin.t's have list "spares", bound to a profile
- **THEN** every reprint on it is hidden

#### Scenario: A want list
- **WHEN** a visitor opens mia's want list
- **THEN** there is no Version filter

### Requirement: What the Version filter matches
RS SHALL match a copy marked as a reprint, and Original every other copy, one too new to be marked included. A row that stands for no copy, as Show missing adds, SHALL match neither. The filter SHALL work the same where a list hides serials, in Compare and at a checkpoint, and combine with every other filter and the search.

#### Scenario: Hidden serials
- **WHEN** bound list "quiet sale" hides serials and holds an original and a reprint of JiWoo 107Z, and a visitor chooses Original
- **THEN** one JiWoo 107Z tile shows, with no RS and no serial

#### Scenario: Show missing
- **WHEN** Show missing is on and the viewer chooses Original or RS
- **THEN** no missing collection shows

#### Scenario: Compare
- **WHEN** mia compares "spares" with their own profile for what is missing, and chooses RS
- **THEN** only the reprints among those entries show

#### Scenario: Checkpoint
- **WHEN** a viewer sets a checkpoint and chooses RS
- **THEN** the copies held at that time that are marked as reprints today show

#### Scenario: A set with both versions
- **WHEN** a set on "spares" holds JiWoo 107Z #12 and the reprint #1270, and a visitor chooses RS
- **THEN** the set shows whole, as Filters keep a set whole in `web-lists` says

### Requirement: Version filter on the URL
The choice SHALL be in the page URL as `version=original` or `version=reprint`, and absent for All. An unknown value SHALL count as All. While a version is chosen, a chip SHALL name it and remove it, Reset SHALL clear it, and below `md`, where the control is in the filter sheet, the Filters button's count SHALL include it.

#### Scenario: Shared link
- **WHEN** rin.t sends the link of "spares" with RS chosen and mia opens it
- **THEN** mia sees only its reprints, with the chip "Version: RS"

#### Scenario: Unknown value
- **WHEN** a list is opened with `?version=first`
- **THEN** every entry shows and no chip does

#### Scenario: Phone
- **WHEN** a visitor at 390 px opens Filters, chooses RS and closes the sheet
- **THEN** the Filters button shows 1, the chip "Version: RS" shows, and removing the chip shows every copy again

### Requirement: Version filter with Combine
With duplicates combined, a tile SHALL stand for only the copies of the chosen version: its count, price, mark and drawer SHALL take no other copy into account.

#### Scenario: A stack with both versions
- **WHEN** a profile holds one original and two reprints of JiWoo 107Z, Combine is on, and the viewer chooses RS
- **THEN** one tile shows with the count 2 and RS, and its drawer lists the two reprints

#### Scenario: The filter is removed
- **WHEN** the viewer goes back to All
- **THEN** the tile shows the count 3 and no RS

### Requirement: Selecting one version
Select all SHALL take only what the Version filter shows. On a bound sale list, Set price after it SHALL then price only the loose copies of the chosen version; objekts in a set SHALL keep the set's price.

#### Scenario: Price every reprint
- **WHEN** the owner of a bound sale list with 40 originals and 25 reprints, none in a set, chooses RS, Select all and Set price, and saves $4.00
- **THEN** the 25 reprints are priced at $4.00 and the 40 originals keep their prices

#### Scenario: Duplicates combined
- **WHEN** the owner does the same with Combine on, where some tiles held both versions
- **THEN** the result is the same

#### Scenario: A set with both versions
- **WHEN** a set with one reprint and one original is on the same list
- **THEN** Set price leaves the set's price as it is

### Requirement: Adding one version to a list
While a version is chosen on a profile's collection page, Add to list SHALL offer and add only copies of that version to a list bound to the same profile, with Combine on or off and while the collection is still loading. Other lists SHALL take what they take today.

#### Scenario: Combined tile
- **WHEN** rin.t, with Combine on and RS chosen, adds the JiWoo 107Z tile to a have list bound to this profile
- **THEN** the dialog lists only the reprints' serials, and only they are added

#### Scenario: Still loading
- **WHEN** they do so before every copy of a very large collection has loaded
- **THEN** the dialog says that only the copies loaded so far are listed and added, the reprints loaded so far are added, and no original is

#### Scenario: Want list
- **WHEN** they add the same tile to a want list
- **THEN** the collection is added, with no version
