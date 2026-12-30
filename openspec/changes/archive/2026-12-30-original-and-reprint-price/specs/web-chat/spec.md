# Spec Delta

## ADDED Requirements

### Requirement: Objekt card from a list with versions
An objekt card from an unbound sale list that holds the collection as Original, RS or both SHALL show one line per version with its price, Original first and RS with the RS chip, in place of the single price. Copies with no version SHALL have a line with no label. With no version said, the card SHALL show one price: that of the entry added last.

#### Scenario: Original and RS
- **WHEN** mia sends JiWoo 107Z from rin.t's unbound sale list "season one", where it is Original at $12.00 and RS at $5.00
- **THEN** the card shows "Original $12.00" and "RS $5.00"

#### Scenario: RS only
- **WHEN** "season one" holds only RS copies of it, at $5.00
- **THEN** the card shows "RS $5.00"

#### Scenario: No version said
- **WHEN** the list holds two entries of SeoYeon 104Z with no version, first one at 12 and then one at 5
- **THEN** the card shows $5.00, each time it is opened
