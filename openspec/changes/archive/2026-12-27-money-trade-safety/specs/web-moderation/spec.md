# Spec Delta

## ADDED Requirements

### Requirement: Money on an attached trade
Beside what Reports with a trade attached lists, the moderator console's account page SHALL show an attached trade's top-up, when it has one: the amount, and which of the two was to pay it outside the site. It SHALL not say whether it was paid, which the site doesn't know.

#### Scenario: Cancelled money trade
- **WHEN** a user reports binary.bin from T-1050, cancelled, in which the user was to pay binary.bin $40.00
- **THEN** the console shows T-1050 as Cancelled, and that the user was to pay $40.00 outside the site

#### Scenario: No money
- **WHEN** a user reports binary.bin from T-1042, a failed swap with no top-up
- **THEN** the console shows T-1042 as before, with no line about money
