# Spec Delta

## ADDED Requirements

### Requirement: Order of a ratio's numbers
Wherever an owner chooses a trade ratio, for a list, an entry or a rule, "me:you" SHALL show beside the label of the choices, since the owner's own number comes first on both a have and a want list.

#### Scenario: Set ratio on a have list
- **WHEN** the owner opens Set ratio for an entry of have list "spares"
- **THEN** "me:you" shows beside the label of the choices 1:1, 1:2, 1:3, 1:4 and 1:5

#### Scenario: Rule on a want list
- **WHEN** the owner opens Add rule on want list "binary hunt"
- **THEN** "me:you" shows beside the label of the choices 1:1, 2:1, 3:1, 4:1 and 5:1

#### Scenario: The list has a ratio
- **WHEN** "spares" has "Ratio for all" 1:2 and the owner opens Set ratio for an entry
- **THEN** "me:you" shows beside the label of the choices Same as list, 1:2, 1:3, 1:4 and 1:5

#### Scenario: Screen reader
- **WHEN** a screen reader user moves through the choices on "spares"
- **THEN** each ratio is read with its meaning, as "1:2, you ask 2 for this", and Same as list with the list's ratio, as "Same as list, 1:2"
