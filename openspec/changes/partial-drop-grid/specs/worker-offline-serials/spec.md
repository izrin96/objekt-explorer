# worker-offline-serials Delta

## ADDED Requirements

### Requirement: A drop short of its roster can take a partial fit
A drop's roster is the member count of the largest other A drop of its season and artist. When no slot size fits a drop with fewer minted members than its roster, the worker SHALL look for a slot size that works for at least one member count from the minted members up to the roster. When exactly one works, the drop takes a partial fit: each minted member's reserved range inside the drop SHALL be its slot.

#### Scenario: Cream02 322A with half its members minted
- **WHEN** 12 members of Cream02 322A have minted from token 29951572, the largest other Cream02 A drop of tripleS has 24 members, and 100 is the only slot size that works
- **THEN** `cream02-nien-322a` holds tokens 29952699 to 29952798, and without any anchor token 29952726 gets serial 28

#### Scenario: A member's first mint after the fit
- **WHEN** a thirteenth member of Cream02 322A first mints token 29953640, in the slot right after YooYeon's
- **THEN** its range starts at 29953629 and the token gets serial 12

#### Scenario: Several slot sizes work
- **WHEN** 6 of a 24-member roster have minted and both 100 and 140 work
- **THEN** no member's range changes through a partial fit

#### Scenario: No other drop to compare
- **WHEN** a drop is the only A drop of its season and artist
- **THEN** it takes no partial fit

#### Scenario: Several sizes already fit the minted members
- **WHEN** a drop short of its roster has more than one slot size that fits its minted members as a whole drop
- **THEN** it takes no partial fit

### Requirement: A partial fit ranks as a drop fit does
A partial fit SHALL outrank the member grid, and v1 serials, manual anchors and confirmed serials SHALL outrank a partial fit. The weekly verifier SHALL treat a slot of a partial fit as it treats a slot of a grid-fitted drop.

#### Scenario: An anchor in a partly fitted drop
- **WHEN** Cream02 322A takes a partial fit and token 29952726 holds a manual anchor of 28
- **THEN** `cream02-nien-322a` is numbered from the anchor, which gives the same serials as its slot

### Requirement: The operator script reports partial fits
The drop-grid script SHALL report a drop that takes a partial fit as partial, with its slot size and how many serials would change. With `APPLY=1` it SHALL store the minted members' ranges and serials and record no fit time.

#### Scenario: Dry run of a half-minted drop
- **WHEN** the operator runs the script for Cream02 322A without `APPLY=1`
- **THEN** it prints partial and slot 100, and writes nothing

### Requirement: Partial fit rules
A slot size SHALL work for a member count only when every minted token of a member inside the drop lands in one slot, no two members share a slot, the members' slots follow their token order, the first minted member holds the first slot, no other A drop of the season and artist has a token inside, and the first token after the last slot is a minted token of another collection.

#### Scenario: A gap left by members still to mint
- **WHEN** 4 slots between JiYeon's and HaYeon's hold no minted token of the drop
- **THEN** the size still works, with JiYeon in slot 1 and HaYeon in slot 6

#### Scenario: The first slot is still empty
- **WHEN** a size would put the first minted member in slot 2
- **THEN** that size does not work

### Requirement: A partial fit needs enough evidence
A drop SHALL take a partial fit only when it is start-pinned, another collection has minted a token 16 to 101 before its start, at least 5 of its members have minted, those are at least half its roster, no member holds a token in another of the roster's slots of that size, and the size is a multiple of 10.

#### Scenario: A unit drop
- **WHEN** 8 members of Atom02 368A have minted, the roster is 24, and only 290 works
- **THEN** the drop takes no partial fit

#### Scenario: A separator inside the first slot
- **WHEN** the first member's lowest token follows a separator inside its own 400-token slot, and nothing in the 100 tokens below that separator has minted
- **THEN** the drop takes no partial fit, whether or not a range is stored for that member

#### Scenario: A member's second token past the closing mint
- **WHEN** 6 of 8 members of Summer25 203A have minted, 4700 is the only size that works, and a member's later token lands in another of the 8 slots
- **THEN** the drop takes no partial fit

#### Scenario: An odd size is the only one
- **WHEN** a separator right before or after a drop of 100-token slots never minted, and 101 is the only size that works
- **THEN** the drop takes no partial fit

#### Scenario: Too few members of a small roster
- **WHEN** 3 of 4 members of a drop have minted and one size works
- **THEN** the drop takes no partial fit

### Requirement: The populate job writes a partial fit without recording it
When an open drop the populate job re-fits takes a partial fit, the run SHALL write every minted member's ranges and serials, SHALL record no fit time, and SHALL clear one from a member whose ranges it changes. A run that finds the same ranges and serials already stored SHALL write nothing.

#### Scenario: The same partial fit on the next run
- **WHEN** a populate run wrote a drop's partial fit and nothing has minted since
- **THEN** the next run writes nothing for the drop and logs no settled drop

#### Scenario: The last member mints
- **WHEN** a drop held a partial fit, its whole roster has now minted, and the drop grid fits it
- **THEN** the run writes every member's slot and records the fit time

## MODIFIED Requirements

### Requirement: Unfitted drops keep their discovered ranges
When no slot size fits a drop, or more than one does, and it takes no partial fit, every member's reserved ranges SHALL be those that discovery, the 100-block refinement and the member grid produce.

#### Scenario: Several slot sizes fit
- **WHEN** both 1080 and 1107 fit Summer25 211A
- **THEN** no member's ranges change through the drop grid

#### Scenario: A one-member drop
- **WHEN** a drop has a single member
- **THEN** its ranges change only through discovery, refinement and the member grid, never through the drop grid

#### Scenario: An unfitted drop whose members form fitted runs
- **WHEN** Cream02 334A does not fit as a drop, and KaeDe's 334A to 337A run is fitted
- **THEN** `cream02-kaede-334a` takes its range from the member grid

### Requirement: A drop is roster-complete when its largest sibling has no more members
A grid-fitted drop SHALL count as roster-complete only when it has at least as many minted members as the largest other A drop of the same season and artist, counting each drop's collections. A drop with no other A drop in its season SHALL not count as roster-complete. A drop that is not roster-complete SHALL be left unmarked, and the populate job SHALL write it only on a partial fit.

#### Scenario: A middle member has not minted
- **WHEN** a drop's members A and C have minted, member B between them has not, the drop fits a single slot size and is start-pinned, and the season's other A drops of the artist have 3 members
- **THEN** the drop is not roster-complete, so the populate run writes nothing for it and no collection carries a fit time

#### Scenario: Every member has minted
- **WHEN** all 24 members of Cream02 355A have minted and the largest other Cream02 A drop of tripleS has 24 members
- **THEN** the drop is roster-complete

#### Scenario: A subunit drop
- **WHEN** a 12-member A drop fits and is start-pinned in a season whose largest other A drop of the artist has 24 members
- **THEN** it is not roster-complete and carries no fit time

#### Scenario: The first A drop of a season
- **WHEN** a drop is the only A drop of its season and artist
- **THEN** it is not roster-complete

### Requirement: The populate job re-fits recent open drops
Each populate run SHALL fit the drop grid of every A drop in a block season whose earliest collection is less than 7 days old and at least one of whose collections carries no fit time. When the drop fits, is start-pinned and is roster-complete, the run SHALL write every member's grid ranges and serials, as the operator script's `APPLY=1` does, and record the fit time. Otherwise the run SHALL change nothing, except for a partial fit.

#### Scenario: A foreign mint closes the drop after the last member
- **WHEN** all 24 members of a drop have minted, no member is rediscovered afterwards, and a foreign token then mints right after the drop's end
- **THEN** the next populate run fits the drop, writes its members' slots and serials, and records the fit time

#### Scenario: A drop still minting
- **WHEN** Cream02 355A has 21 of 24 members minted and exactly one slot size works for a partial fit
- **THEN** the populate run writes the 21 members' slots and serials, and no collection carries a fit time

#### Scenario: A drop whose fit was lost fits again
- **WHEN** one collection of a 4-day-old drop lost its fit time and the drop fits and is start-pinned again
- **THEN** the next populate run writes the slots and gives every collection without a fit time the time of that run

#### Scenario: A fit with the first member missing
- **WHEN** Binary02 304A's first member had not minted and the grid fits the other members from the second member's first mint
- **THEN** the populate run writes nothing for the drop, because the token before that start is unminted

#### Scenario: An old unfitted drop
- **WHEN** a drop's earliest collection is 7 days old or more and it carries no fit time
- **THEN** the populate run does not try to fit it
