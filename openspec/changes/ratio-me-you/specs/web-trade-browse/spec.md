# Spec Delta

## ADDED Requirements

### Requirement: Ratio for all button
In the composer the "Ratio for all" button SHALL show the ratio, followed by "me:you" when it is other than 1:1.

#### Scenario: Have side
- **WHEN** the viewer sets "Ratio for all" on have list "spares" to 1:2
- **THEN** its button reads "Ratio for all 1:2 me:you"

#### Scenario: Want side
- **WHEN** the viewer sets "Ratio for all" on want list "binary hunt" to 2:1
- **THEN** its button reads "Ratio for all 2:1 me:you"

#### Scenario: No ratio for all
- **WHEN** "spares" has no "Ratio for all"
- **THEN** its button reads "Ratio for all 1:1"
