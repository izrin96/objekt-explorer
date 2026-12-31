# Spec Delta

## ADDED Requirements

### Requirement: Alerts after a rule's version changes
When the owner changes a rule's version, an objekt the rule wanted before and still wants SHALL not count as newly wanted: nobody SHALL be alerted about copies already listed, and no one again about a match they were told of. An objekt the rule wants only since the change SHALL alert as Alerts from rules says. A copy listed after the change SHALL alert by the new version (see `web-want-versions` Every match follows the version).

#### Scenario: Any to RS
- **WHEN** mia changes the rule First, Binary01 from Any to RS, and rin.trades was alerted for the reprint of JiWoo 107Z before
- **THEN** neither mia nor rin.trades is alerted again for it

#### Scenario: Already listed
- **WHEN** mia changes that rule from Original to RS, and spares has listed a reprint of JiWoo 107Z since the day before
- **THEN** the match shows on Trade, and no alert is sent for it

#### Scenario: Listed after the change
- **WHEN** seulgi.ch then lists another reprint and an original of JiWoo 107Z
- **THEN** mia is alerted once, for the reprint

#### Scenario: Listed just before the change
- **WHEN** spares lists a reprint of JiWoo 107Z, mia changes that rule from Original to RS some minutes later, and the job still reads the new entry again for a late save
- **THEN** the copy counts as listed after the change, and mia is alerted once

#### Scenario: Wanted only since the change
- **WHEN** the rule skipped JiWoo 107Z as Any because mia holds an original, and mia changes it to RS
- **THEN** the rule wants the RS of it, and rin.trades, who lists a reprint and has that alert on, is alerted once
