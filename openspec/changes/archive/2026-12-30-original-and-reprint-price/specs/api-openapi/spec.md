# Spec Delta

## ADDED Requirements

### Requirement: Version in list entries
Each entry that `/api/v1` returns for a sale list not bound to a profile SHALL carry `version`, `original` or `reprint`, when its owner has said which it is. Any other entry SHALL carry no `version`. An entry of a bound list SHALL keep saying it through `reprint` alone. No other field SHALL change.

#### Scenario: Two versions
- **WHEN** a client reads the entries of an unbound sale list with JiWoo 107Z as Original at 12 and as RS at 5
- **THEN** one entry carries `version` `original` and `price` 12, and the other `version` `reprint` and `price` 5

#### Scenario: Not said
- **WHEN** the list also holds SeoYeon 104Z with no version
- **THEN** that entry has no `version` field

#### Scenario: A bound list
- **WHEN** a client reads a bound sale list that holds a reprint
- **THEN** its entry carries `reprint: true` and no `version`
