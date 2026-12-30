# Spec Delta

## MODIFIED Requirements

### Requirement: Version filter
A profile's collection page and the page of a list bound to a profile SHALL offer a Version filter with All, Original and RS, for every visitor. Trade's Browse and For you SHALL offer it too (see `web-trade-browse` Version filter on Trade). RS SHALL read Reprint to assistive technology. All SHALL be the default. Want lists, lists not bound to a profile, and the Cosmo spin account's collection page, which counts copies and lists none, SHALL not offer it.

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
On a profile and a list, RS SHALL match a copy marked as a reprint, and Original every other copy, one too new to be marked included. A row that stands for no copy, as Show missing adds, SHALL match neither. The filter SHALL work the same where a list hides serials, in Compare and at a checkpoint, and combine with every other filter and the search. On Trade it SHALL match as `web-trade-browse` says, where a copy too new to be marked matches neither (see Version not known on Trade).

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

#### Scenario: A new copy on a list and on Trade
- **WHEN** a have list holds a JiWoo 107Z too new to be marked, and a visitor chooses Original on the list's page, then on Browse
- **THEN** the copy shows on the list's page and not on Browse
