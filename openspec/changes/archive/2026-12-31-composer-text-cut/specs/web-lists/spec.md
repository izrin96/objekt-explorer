# Spec Delta

## MODIFIED Requirements

### Requirement: Remove what can't be transferred
On their own bound have or sale list, while not comparing, the owner SHALL see how many of its entries can't be transferred and so can't be traded, counted over the whole list, as "4 not transferable" with Remove. Remove's accessible name SHALL say the count. Remove SHALL open the remove confirmation for exactly those entries and remove only them. With none, nothing SHALL show; a visitor SHALL never see it.

#### Scenario: Owner removes them
- **WHEN** the owner of "spares", 30 entries of which 4 can't be transferred, sees "4 not transferable", activates Remove and confirms
- **THEN** those 4 leave "spares", the other 26 stay, and the line is gone

#### Scenario: Filtered view
- **WHEN** the owner filters "spares" to one member, and 1 of the 4 belongs to that member
- **THEN** the line still says 4, and removing takes all 4

#### Scenario: Its name
- **WHEN** a screen reader reaches Remove beside "4 not transferable"
- **THEN** it reads "Remove 4 that can't be transferred"

#### Scenario: Cancel
- **WHEN** the owner opens the confirmation and cancels
- **THEN** nothing is removed, the line still says 4 and focus is on Remove

#### Scenario: A visitor
- **WHEN** a visitor opens "spares"
- **THEN** the tiles carry the mark, and there is no line or button
