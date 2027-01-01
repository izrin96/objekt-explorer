# Spec Delta

## MODIFIED Requirements

### Requirement: Set version keeps the want
Setting a version SHALL keep each entry's ratio, note and time added. A tile that Both makes SHALL take the note of the tile it came from. A copy that Both moves to a tile already there SHALL take that tile's note, or none. When two tiles become one, a copy with no note SHALL take the other's, and two different notes SHALL both be kept (see Note on a want tile in `web-lists`). It SHALL NOT bump the list and SHALL NOT alert anyone about a match they were already told about.

#### Scenario: On Trade
- **WHEN** mia sets JiWoo 107Z to RS on a list on Trade, and rin.trades was already alerted that mia wants it, for their reprint
- **THEN** the post keeps its place, and rin.trades is not alerted again

#### Scenario: Ratio
- **WHEN** JiWoo 107Z has ratio 2 and mia sets Both
- **THEN** both tiles read "2:1"

#### Scenario: Note on both
- **WHEN** JiWoo 107Z is Any with the note "sealed" and mia sets Both
- **THEN** the Original and the RS tile both have "sealed"

#### Scenario: Two notes become one tile
- **WHEN** the Original tile is noted "sealed", the RS tile "any condition", and mia sets Any
- **THEN** one tile is left, whose note icon opens both notes, and Set note on it says that they differ

#### Scenario: Both onto a tile already there
- **WHEN** JiWoo 107Z is wanted twice as Original, noted "sealed", and once as RS with no note, and mia sets Both to 1 and 2
- **THEN** the Original tile keeps "sealed", and the RS tile, now 2, has no note
