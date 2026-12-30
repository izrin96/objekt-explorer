# Spec Delta

## MODIFIED Requirements

### Requirement: One tile per collection on a want list
A want list's page SHALL show one tile for each collection added by hand, or one for each version where its owner wants Original and RS (see `web-want-versions`), with its want count when above 1, for every viewer. It SHALL offer no Combine duplicates. An action on a tile, from its menu or the select bar, SHALL act on the tile's whole count, except Set version, which acts on the collection, and Add to list, which adds the collection once. The list's total SHALL count copies wanted.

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

#### Scenario: Two versions
- **WHEN** "binary hunt" wants JiWoo 107Z once as Original and twice as RS
- **THEN** two tiles show, the RS one with 2, and the total counts 3 for them

#### Scenario: Remove one version
- **WHEN** the owner removes the RS tile
- **THEN** the Original stays, wanted once

### Requirement: Set count
The owner of a want list SHALL be able to set the want count of one or more collections added by hand, from 1 to 20, through a Set count action beside the other entry actions, up to 500 collections at once. Every tile chosen SHALL end at the number given (see `web-want-versions`). A raised count SHALL keep the collection's ratio. Setting a count SHALL NOT bump the list or alert anyone again. A rule's tile SHALL offer no Set count.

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
