# Spec Delta

## ADDED Requirements

### Requirement: A rule's version in exports
As an addition to Rules in exports, the line of a rule with a version (see `web-want-versions` Version of a rule) in share text, export and the Discord format SHALL carry it after the rule's words and before its prio: "any Binary01 FCO (RS)", "any B107 (Original) (prio JiWoo)". An Any rule's line SHALL stay as it is. The version SHALL be in English in every language.

#### Scenario: Discord format
- **WHEN** "binary hunt" holds the rule First, Binary01, any member, RS, and the owner copies it in the Discord format in Korean
- **THEN** its line reads "any Binary01 FCO (RS)"

#### Scenario: Export
- **WHEN** the owner exports a list with the rule B107, any member, prio JiWoo, Original
- **THEN** the rule's row reads "any B107 (Original) (prio JiWoo)"
