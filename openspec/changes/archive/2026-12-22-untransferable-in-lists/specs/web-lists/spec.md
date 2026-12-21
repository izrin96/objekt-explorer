# Spec Delta

## ADDED Requirements

### Requirement: Bound lists take transferable copies only
A have or sale list bound to a profile SHALL take only copies that can be transferred, from Add to list, Add objekts, Copy as new list and Copy into alike. The add message SHALL count the copies it left out for this as not transferable, apart from duplicates and from objekts the profile does not own. In Add to list's copies, such a copy SHALL show as Not transferable and SHALL not be pickable.

#### Scenario: A gridded copy among three
- **WHEN** the user adds Lynn CC366 to have list "spares", bound to "rin", which holds serials #12, #30 and #41, and #41 can't be transferred
- **THEN** "spares" gains #12 and #30, and the message says 2 were added and 1 is not transferable

#### Scenario: Nothing transferable
- **WHEN** the user adds a collection to "spares" whose only copy at "rin" can't be transferred
- **THEN** nothing is added, and the message says 1 is not transferable, not that it is already in the list or not owned

#### Scenario: Copy chips
- **WHEN** the user opens Add to list on Lynn CC366 and picks "spares"
- **THEN** #41 shows struck, unpressed and named Not transferable, can't be pressed, and the copy count reads 2 of 3

#### Scenario: Unbound lists unchanged
- **WHEN** the user adds the same collection to an unbound have list or a want list
- **THEN** the collection is added as before, with no not-transferable count

### Requirement: Not transferable mark
On the page of a have or sale list bound to a profile, every viewer SHALL see Not transferable on an entry whose objekt can't be transferred, hidden-serial lists included. With duplicates combined, a tile SHALL carry the mark only when none of its copies can be transferred.

#### Scenario: A visitor reads a have list
- **WHEN** a visitor opens "spares", which holds Lynn CC366 #12 and SeoYeon 204Z #7, and #7 can't be transferred
- **THEN** #7's tile shows Not transferable and #12's does not

#### Scenario: Hidden serials
- **WHEN** "spares" hides serials and holds a copy that can't be transferred
- **THEN** that tile shows Not transferable and still no serial

#### Scenario: Combined duplicates
- **WHEN** "spares" holds #12 and #41 of Lynn CC366, only #41 can't be transferred, and the viewer combines duplicates
- **THEN** the combined tile shows no mark, and its drawer lists #41 as not transferable

### Requirement: Remove what can't be transferred
On their own bound have or sale list, while not comparing, the owner SHALL see how many of its entries can't be transferred and so can't be traded, counted over the whole list, with Remove the ones that can't be transferred. It SHALL open the remove confirmation for exactly those entries and remove only them. With none, nothing SHALL show; a visitor SHALL never see it.

#### Scenario: Owner removes them
- **WHEN** the owner of "spares", 30 entries of which 4 can't be transferred, activates Remove the ones that can't be transferred and confirms
- **THEN** those 4 leave "spares", the other 26 stay, and the line is gone

#### Scenario: Filtered view
- **WHEN** the owner filters "spares" to one member, and 1 of the 4 belongs to that member
- **THEN** the line still says 4, and removing takes all 4

#### Scenario: Cancel
- **WHEN** the owner opens the confirmation and cancels
- **THEN** nothing is removed and the line still says 4

#### Scenario: A visitor
- **WHEN** a visitor opens "spares"
- **THEN** the tiles carry the mark, and there is no line or button

### Requirement: Discord format leaves out what can't be transferred
The Discord format's Have part SHALL leave out copies that can't be transferred, from the list page and from the profile header and account menu, and a collection SHALL stay while one listed copy of it can be transferred. Its text SHALL stay English and otherwise unchanged.

#### Scenario: Have list with a gridded copy
- **WHEN** the owner copies "spares" in the Discord format, and of its Lynn CC366 #12 and SeoYeon 204Z #7 only #7 can't be transferred
- **THEN** the Have part lists Lynn CC366 and not SeoYeon 204Z

#### Scenario: One transferable copy is enough
- **WHEN** "spares" holds #12 and #41 of Lynn CC366 and only #41 can't be transferred
- **THEN** the Have part still lists Lynn CC366

## MODIFIED Requirements

### Requirement: Copied entries
A copy SHALL carry the source's entries in their order, converted to the new list's binding:
- unbound to unbound: every collection, duplicates included;
- bound to unbound: each collection once;
- to a bound list: on the same profile, the copies it still owns and can transfer; otherwise every copy it owns and can transfer of each collection.

On a sale to sale copy, price, quote-your-own-price and note SHALL go with an entry that carries over one to one. Otherwise they SHALL be empty.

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
- **WHEN** the owner copies a sale list with priced entries as a have list
- **THEN** the new list's entries carry no price, quote-your-own-price or note

#### Scenario: Copies that can't be transferred are left out
- **WHEN** the owner copies a bound have list of five copies, one of which can't be transferred, as a have list on the same profile
- **THEN** the new list holds the other four, and one is reported left out
