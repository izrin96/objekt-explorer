# Spec Delta

## MODIFIED Requirements

### Requirement: Matched through your rules
When a partner's objekts match the viewer's want lists only through the viewer's rules, the list's count ("N you want") SHALL name them in its "Matched with your lists" popover: under each want list, one line per rule it matched through, "via rule", the rule's label and how many collections. Nothing SHALL be listed under the strips. The "You can swap N" chip SHALL say nothing about rules. Objekts matched by an objekt the viewer added by hand SHALL NOT be counted under a rule.

#### Scenario: Two through rules
- **WHEN** rin.trades has Lynn CC366 and Kaede CC118, which the viewer's want list "binary hunt" wants only through its rules CC366, any member, and Cream02 FCO 3rd
- **THEN** rin.trades's row reads "You can swap 2", with nothing about rules, and the count's popover lists "binary hunt" with "via rule CC366 · any member 1" and "via rule Cream02 · FCO · 3rd 1"

#### Scenario: Collections by hand cover the swap
- **WHEN** rin.trades has 3 collections the viewer wants, 2 added by hand and 1 only through a rule, and the two can swap 1
- **THEN** the row reads "You can swap 1" with nothing about rules

#### Scenario: Wanted by hand too
- **WHEN** the viewer's list also holds Lynn CC366 as an objekt
- **THEN** Lynn CC366 is not counted under the CC366 rule

#### Scenario: Many through rules
- **WHEN** a partner's sale list holds 35 objekts the viewer wants only through one rule
- **THEN** nothing shows under the strips, and the popover reads that rule with 35
