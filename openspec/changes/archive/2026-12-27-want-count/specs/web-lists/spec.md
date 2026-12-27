# Spec Delta

## ADDED Requirements

### Requirement: Want count
A want list SHALL hold, for each collection added by hand, a want count: how many copies the owner wants, from 1 to 20. A collection added once has a count of 1. A collection that already had several entries before this requirement SHALL read as wanted that many times, above 20 included, until its owner lowers it. No other list type SHALL have a want count.

#### Scenario: Added once
- **WHEN** the owner adds Kim Lip 201A to want list "binary hunt"
- **THEN** its want count is 1 and its tile shows no number

#### Scenario: Several entries from before
- **WHEN** "binary hunt" held Kim Lip 201A twice before want counts existed
- **THEN** it reads as wanted 2 times, with nothing for the owner to do

#### Scenario: Other list types
- **WHEN** the owner opens have list "spares"
- **THEN** no want count and no Set count action shows

### Requirement: Set count
The owner of a want list SHALL be able to set the want count of one or more collections added by hand, from 1 to 20, through a Set count action beside the other entry actions, up to 500 collections at once. Every collection chosen SHALL end at the number given. A raised count SHALL keep the collection's ratio. Setting a count SHALL NOT bump the list or alert anyone again. A rule's tile SHALL offer no Set count.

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

### Requirement: Set count and the received switch
The Set count dialog SHALL say what happens to the count when a trade delivers a copy. While the list's Remove objekts I get in a trade is on, it SHALL say the count goes down. While the switch is off, it SHALL say the count stays and SHALL offer the switch, for the whole list, saved together with the count. It SHALL NOT turn the switch on by itself.

#### Scenario: Switch on
- **WHEN** the owner opens Set count on a list whose switch is on
- **THEN** the dialog says the count goes down by one with each copy a trade delivers, and offers no switch

#### Scenario: Switch off, turned on here
- **WHEN** the owner opens Set count on "keepers", whose switch is off, enters 3, turns the switch on and saves
- **THEN** the collection is wanted 3 times and the switch on "keepers" is on

#### Scenario: Switch left off
- **WHEN** the owner enters 3 on "keepers", leaves the switch off and saves
- **THEN** the collection is wanted 3 times and the switch stays off

### Requirement: Adding a collection a want list already holds
Adding to a want list a collection it already holds by hand SHALL skip it and leave its count as it is. In the Add to list dialog with Skip duplicates off, each add SHALL raise its count by one for each time the collection is chosen, up to 20. What does not fit SHALL be left out and counted in the message. When an add to a want list adds nothing because its collections are already there, the message SHALL say to use Set count to want more.

#### Scenario: Added again in the composer
- **WHEN** Wants holds Lynn SCO and the viewer adds only Lynn SCO from Add objekts
- **THEN** Lynn SCO keeps its count, and the message says there is nothing to add, that 1 is already in the list, and to use Set count to want more

#### Scenario: Skip duplicates off
- **WHEN** "binary hunt" wants Kim Lip 201A once, at ratio 2, and the owner adds it again with Skip duplicates off
- **THEN** it is wanted 2 times and its tile still reads "2:1"

#### Scenario: Ratio after a delivery
- **WHEN** a trade then delivers one copy of it
- **THEN** it is wanted once and its tile still reads "2:1"

#### Scenario: At the limit
- **WHEN** Kim Lip 201A is wanted 20 times and the owner adds it with Skip duplicates off
- **THEN** its count stays 20, and the message says one is over the limit of 20

#### Scenario: Two tabs
- **WHEN** two tabs add Kim Lip 201A to "binary hunt" at the same moment with Skip duplicates on
- **THEN** it is wanted once

#### Scenario: Other list types
- **WHEN** the owner adds to a general list only a collection it already holds
- **THEN** the message says it is already in the list and does not name Set count

### Requirement: Want count and rules
Where a collection is wanted both by hand and through a rule, its want count SHALL be the hand-set one, and the rule SHALL add nothing to it. Once a trade or the owner takes the hand-added collection off, the rule SHALL go on wanting it as What a rule wants says. A collection wanted only through a rule SHALL have no want count.

#### Scenario: Both
- **WHEN** "binary hunt" wants YooYeon CC366 3 times by hand and through the rule CC366
- **THEN** it is wanted 3 times, not 4

#### Scenario: Turn into objekts
- **WHEN** the owner turns the rule CC366 into objekts on that list
- **THEN** YooYeon CC366 is still wanted 3 times, and the rule's other collections once each

### Requirement: Want lists in list rows
A want list's row on `/list` and on a profile's Lists tab SHALL show different collections in its artwork slots, however many copies of one are wanted, and its objekt count SHALL count copies wanted.

#### Scenario: One collection wanted many times
- **WHEN** "binary hunt" holds six collections and the owner raises the newest from 1 to 6
- **THEN** its row shows five different artworks and counts 11 objekts

### Requirement: One tile per collection on a want list
A want list's page SHALL show one tile for each collection added by hand, with its want count when above 1, for every viewer. It SHALL offer no Combine duplicates. An action on a tile, from its menu or the select bar, SHALL act on the whole count, except Add to list, which adds the collection once. The list's total SHALL count copies wanted.

#### Scenario: Wanted three times
- **WHEN** a visitor opens "binary hunt", which wants Kim Lip 201A 3 times and HeeJin 301Z once
- **THEN** two tiles show, Kim Lip 201A's with 3, and the total reads 4

#### Scenario: Remove from the select bar
- **WHEN** the owner selects Kim Lip 201A, wanted 3 times, and chooses Remove from list
- **THEN** it leaves the list

#### Scenario: Select all, then untick one
- **WHEN** the owner selects all on "binary hunt", unticks Kim Lip 201A, wanted 3 times, and chooses Remove from list
- **THEN** every other collection leaves and Kim Lip 201A stays, wanted 3 times

#### Scenario: Old link that combines duplicates
- **WHEN** a visitor opens a want list from a link that combines duplicates
- **THEN** no Combine duplicates choice or filter chip shows

#### Scenario: A have list keeps the choice
- **WHEN** the owner opens have list "spares"
- **THEN** Combine duplicates is offered as before

## MODIFIED Requirements

### Requirement: What a rule wants
A rule SHALL want each collection it describes, except, with Skip ones I own on, one the owner holds on any linked address. What a rule wants SHALL follow new collections and the owner's holdings within 15 minutes. Its objekts SHALL count everywhere an objekt added by hand counts. A collection both on the list and in a rule SHALL match once, and its want count SHALL be the one set by hand (see Want count and rules).

#### Scenario: Owner gets one
- **WHEN** the owner of rule CC366, any member, receives YooYeon CC366 on a linked address
- **THEN** within 15 minutes the rule no longer wants YooYeon CC366, and its "can match" count drops by one

#### Scenario: Owner sends one away
- **WHEN** the owner sends Lynn CC366 to someone else
- **THEN** within 15 minutes the rule wants Lynn CC366 again

#### Scenario: Skip ones I own off
- **WHEN** the rule has Skip ones I own off
- **THEN** it wants every collection it describes, held or not

### Requirement: Copied entries
A copy SHALL carry the source's entries in their order, converted to the new list's binding:
- unbound to unbound: every collection, duplicates included, except that a want list takes at most 20 entries of one collection and the rest are left out (see Want count);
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

#### Scenario: Want counts come along
- **WHEN** the owner copies "binary hunt", which wants Kim Lip 201A 3 times, as a new want list
- **THEN** the new list wants Kim Lip 201A 3 times

#### Scenario: Over the limit
- **WHEN** the owner copies an unbound general list holding one collection 25 times as a want list
- **THEN** the new list wants it 20 times, and 5 are reported left out

### Requirement: Remove what a trade delivers
A want list's create and edit forms SHALL offer a switch, Remove objekts I get in a trade, on by default in the create form and off on every list made before it existed. No other list type SHALL offer it. While it is on, each copy the owner receives through a verified trade leg SHALL lower that collection's want count by one where it was added by hand, and the collection SHALL leave the list at zero (see `web-verified-trades` Received objekts leave want lists). The switch's description SHALL point to Set count for wanting several copies. An entry a rule added SHALL stay the rule's.

#### Scenario: New want list
- **WHEN** the user opens Create list and picks the want type
- **THEN** the switch shows, on, with a line saying an objekt received in a trade is taken off the list, one copy at a time when several are wanted

#### Scenario: Existing want list
- **WHEN** the owner opens Edit on want list "binary hunt", made before the switch existed
- **THEN** the switch shows, off

#### Scenario: Other list types
- **WHEN** the user picks the have, sale or general type
- **THEN** no such switch shows, and a request that sets it on such a list saves it off

#### Scenario: Turned off for duplicates
- **WHEN** the owner turns the switch off on "binary hunt" and later receives Kim Lip 201A, which is on it, in a verified trade
- **THEN** Kim Lip 201A stays on "binary hunt" with its want count unchanged

#### Scenario: A tab from before the switch
- **WHEN** a tab opened before the deploy saves an edit to "binary hunt", whose switch is on
- **THEN** the switch stays on

#### Scenario: Copy as new list
- **WHEN** the owner copies "binary hunt", whose switch is on, as a new want list, and as a new have list
- **THEN** the want copy has the switch on, and the have copy has none
