## MODIFIED Requirements

### Requirement: A drop falls on the unminted tokens nearest halfway
Where the count drops between two neighbouring anchors that fit together, as many tokens as the drop SHALL take no serial: first those another collection has minted, then those nobody has minted, in each group nearest halfway first and the lower one on a tie. An objekt's serial SHALL be the lower anchor's serial plus its token distance, less the chosen tokens below it. No two objekts between the anchors SHALL share a serial.

#### Scenario: Only one place is possible
- **WHEN** a batch holds #11 on token 1010 and #95 on token 1100, and the collection has minted every token between them except 1061 to 1066
- **THEN** token 1060 gets 61 and token 1067 gets 62, although halfway is 1055

#### Scenario: Another collection minted a token in between
- **WHEN** `atom02-lynn-301a` holds v1 serials #497 on token 8858273 and #501 on token 8858278, has minted 8858275 and 8858276 after the v1 cutoff, another collection has minted 8858277, and nobody has minted 8858274
- **THEN** 8858277 takes no serial, 8858275 gets 499 and 8858276 gets 500

#### Scenario: Other collections explain part of the drop
- **WHEN** the count drops by 2 between two anchors and another collection has minted one token between them
- **THEN** that token takes no serial, and neither does the token nearest halfway that nobody has minted

#### Scenario: The anchors do not fit
- **WHEN** the count rises between two neighbouring v1 serials
- **THEN** an objekt between them takes the nearer one's serial plus the token distance to it, as before
