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

### Requirement: Set label
Wherever a set shows, it SHALL carry its label: "Set of 4", then "· $9.00" with a price, or "· wants 6" with a number other than its size. On a have list, a set with no number SHALL want what its objekts' own ratios add up to, the number the offer page asks for, and SHALL show no ratio chip. The ratio of the list's post SHALL not count in it: a set is its own deal. Its objekts' own prices and ratios SHALL not show beside it. They SHALL be kept, and show again after Ungroup.

#### Scenario: On a sale list
- **WHEN** a visitor opens "spares", where Lynn 101Z has its own price of $3.00 and is in a set of 4 at $9.00
- **THEN** the set's tile reads "Set of 4 · $9.00", and $3.00 shows nowhere

#### Scenario: An even swap
- **WHEN** a set of 4 has 4 as the number wanted
- **THEN** its label reads "Set of 4"

#### Scenario: No number, but a ratio on an objekt
- **WHEN** a set of 4 has no number, and one of its objekts has a ratio of 2
- **THEN** it reads "Set of 4 · wants 5" on the list, on a post and in the picker, and the offer page says "These for 5 of yours."

#### Scenario: In a post with a ratio
- **WHEN** a set of 4 with no number is on a have list whose post trades any 3 for 1
- **THEN** it reads "Set of 4", and nothing on it follows the post's ratio

#### Scenario: After Ungroup
- **WHEN** the owner ungroups the set at $9.00
- **THEN** Lynn 101Z shows $3.00 again
