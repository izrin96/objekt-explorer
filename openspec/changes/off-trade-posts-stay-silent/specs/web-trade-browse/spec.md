# Spec Delta

## ADDED Requirements

### Requirement: Not on Trade says what it stops
Under its heading, Your posts' Not on Trade section SHALL say that its posts don't show on Trade and that what a post holds itself sends the viewer no match alerts (see `web-notifications` Alerts leave out a post's lists off Trade). When any of its items follows a list, the line SHALL instead say that objekts and rules added to a post itself send no match alerts and that a list a post follows still does.

#### Scenario: Posts made in the composer
- **WHEN** the viewer has `#P-017`, taken off Trade, and a post not yet posted, both made in the composer
- **THEN** under Not on Trade it reads "These posts don't show on Trade or send you match alerts."

#### Scenario: A post that follows a list
- **WHEN** the viewer has taken off Trade `#P-003`, which follows "spares" and "binary hunt"
- **THEN** under Not on Trade it reads "These posts don't show on Trade. Objekts and rules added to a post itself don't send you match alerts; a list a post follows still does."

#### Scenario: Nothing under Not on Trade
- **WHEN** every post of the viewer's is on Trade and none is waiting to be posted
- **THEN** no Not on Trade section and no such line shows
