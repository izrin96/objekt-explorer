# Spec Delta

## MODIFIED Requirements

### Requirement: Wants tiles in the composer
On a Wants side, the preview and the All objekts sheet SHALL show one tile for each collection and version added by hand, with its want count when above 1, clear of the ratio chip. The preview's "+N" SHALL count the tiles not shown. Ticking a tile in All objekts SHALL tick every copy it stands for, and the ticked numbers SHALL count copies, as Add objekts' do. The tile's accessible name SHALL say how many are wanted.

#### Scenario: One tile in the preview
- **WHEN** Wants holds Kim Lip 201A wanted 3 times and 24 other collections once
- **THEN** the preview shows 22 tiles, Kim Lip 201A's with 3 if it is among them, and "+3"

#### Scenario: Ticking in All objekts
- **WHEN** the viewer ticks Kim Lip 201A, wanted 3 times, in All objekts and chooses Remove
- **THEN** the button read "Remove 3", and after confirming Kim Lip 201A leaves the list

#### Scenario: Has is unchanged
- **WHEN** Has holds three copies of Lynn SCO
- **THEN** the preview shows three tiles, each its own copy

#### Scenario: Two versions
- **WHEN** Wants holds JiWoo 107Z once as Original and twice as RS
- **THEN** two tiles show, Original and RS, and the RS one has 2

### Requirement: Want count on a post
A post's Wants SHALL show a collection added by hand as one tile, or as one for each version where Original and RS are wanted (see `web-want-versions`), with its want count when above 1, on every page that shows the post. The count SHALL NOT change what matches: a collection wanted several times, or in both versions, SHALL be one match in "They have N you want", "You have N they want", Can swap and Mutual, in the order of the feed and For you, in near matches and in alerts.

#### Scenario: Shown on the post
- **WHEN** a post's want list wants Kim Lip 201A 3 times
- **THEN** its Wants shows one Kim Lip 201A tile with 3

#### Scenario: Still one match
- **WHEN** the viewer holds three copies of Kim Lip 201A on their have list, and the post wants it 3 times
- **THEN** the match counts one collection

#### Scenario: Count raised on Trade
- **WHEN** the owner raises Kim Lip 201A from 1 to 3 on a list on Trade
- **THEN** the post shows 3, and nobody already alerted about that match is alerted again

#### Scenario: Two versions on a post
- **WHEN** a post wants JiWoo 107Z once as Original and twice as RS, and the viewer has the reprint
- **THEN** its Wants shows an Original tile and an RS tile with 2, only the RS tile is ringed, and "You have" counts one
