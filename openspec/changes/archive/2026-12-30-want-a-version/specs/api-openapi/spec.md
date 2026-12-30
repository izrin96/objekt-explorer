# Spec Delta

## ADDED Requirements

### Requirement: Version in want list entries
As an exception to Version in list entries, each entry that `/api/v1` returns for a want list SHALL carry `version`, `original` or `reprint`, when its owner wants that version only. An entry that wants either SHALL carry no `version`. No other field SHALL change.

#### Scenario: Two versions wanted
- **WHEN** a client reads a want list that wants JiWoo 107Z once as Original and twice as RS
- **THEN** one entry carries `version` `original` and two carry `version` `reprint`

#### Scenario: Either version
- **WHEN** the list wants SeoYeon 104Z as Any
- **THEN** its entry has no `version` field
