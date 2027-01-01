# Spec Delta

## MODIFIED Requirements

### Requirement: Choosing a version while adding
When the list chosen in Add to list is a want list and a chosen collection can be a reprint, the dialog SHALL offer the version: Any, Original or RS. It SHALL start at Any, also when added from an RS or an original copy, except from the Grids tab (Version of wants from the Grids tab in `web-grids`). It SHALL say how many of the chosen collections can't be a reprint and are added as Any. Add objekts in the composer SHALL add Any. A rule has a version of its own (see Version of a rule).

#### Scenario: From an RS copy
- **WHEN** mia opens Add to list on the reprint JiWoo 107Z #1270 and picks "binary hunt"
- **THEN** the version shows Any, and mia can change it to RS

#### Scenario: Only one version exists
- **WHEN** mia adds Lynn CC366 to a want list
- **THEN** no version is offered

#### Scenario: Another type of list
- **WHEN** mia picks a general list
- **THEN** the version goes away
