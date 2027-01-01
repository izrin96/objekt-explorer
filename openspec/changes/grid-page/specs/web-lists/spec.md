# Spec Delta

## MODIFIED Requirements

### Requirement: Adding a collection a want list already holds
Adding to a want list a collection it already holds by hand SHALL skip it and leave its count as it is. In the Add to list dialog with Skip duplicates off, each add SHALL raise its count by one for each time the collection is chosen, up to 20. What does not fit SHALL be left out and counted in the message. When an add to a want list adds nothing because its collections are already there, the message SHALL say to use Set count to want more. The Grids tab is an exception (see `web-grids`).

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
