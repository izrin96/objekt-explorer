# Spec Delta

## MODIFIED Requirements

### Requirement: One for one as its own ratio
An objekt or rule SHALL be able to have 1 as its own ratio where it would else follow a ratio, the post's or the list's. It then SHALL be one for one, and show as "1:1". Where there is no ratio to follow, 1 SHALL save as no ratio and show nothing.

#### Scenario: Under a post's ratio
- **WHEN** "spares" is on Trade at any 3 for 1 and the owner gives Lynn 312Z the ratio 1
- **THEN** Lynn 312Z reads "1:1" and goes one for one, and the rest follow the post

#### Scenario: Under a post at 1 for 1
- **WHEN** "spares" is on Trade at any 1 for 1 and Lynn 312Z has its own ratio 1
- **THEN** Lynn 312Z reads "1:1", as any own ratio equal to its post's shows, and stays one for one when the post changes to any 3 for 1

#### Scenario: Nothing to follow
- **WHEN** "spares" is in no post and has no "Ratio for all", and the owner types 1 for Lynn 312Z
- **THEN** Lynn 312Z has no ratio and shows no chip

#### Scenario: The post's ratio goes
- **WHEN** the owner then removes the ratio from the post
- **THEN** Lynn 312Z shows no chip
