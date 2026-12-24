# Spec Delta

## ADDED Requirements

### Requirement: A stored serial can hold for one objekt only
An operator SHALL be able to store a serial for one offline objekt that numbers no other objekt. That objekt SHALL show the stored serial, and every other objekt SHALL be numbered as if the entry did not exist. It is not a manual anchor: it SHALL NOT pin its range, join or be outvoted by confirmed serials, close an anchor gap or shield its range from drift checks. A pre-cutoff objekt SHALL keep its v1 serial. Every process that writes offline serials SHALL apply it.

#### Scenario: One objekt out of order
- **WHEN** `cream02-hayeon-348a` has the range 29519320 to 29522719, token 29519351 is stored as serial 38 for that objekt only, and reads confirm 29521735 as 2416 and 29522536 as 3217
- **THEN** 29519351 gets 38, 29519320 gets 1, 29519352 gets 33 and 29520541 gets 1222

#### Scenario: A new mint
- **WHEN** a new objekt mints in that collection and the populate job recomputes it
- **THEN** 29519351 keeps 38, and the new objekt is numbered without it

#### Scenario: Two objekts with one serial
- **WHEN** token 29519357 of that collection mints later
- **THEN** it gets 38 as well, and 29519351 keeps 38

### Requirement: A confirmed serial of such an objekt anchors nothing
A confirmed serial of a token whose stored serial holds for that objekt only SHALL NOT number any other objekt. When it differs from the stored serial, the objekt SHALL keep the stored serial and the run SHALL report a conflict naming the token.

#### Scenario: The holder connects their account
- **WHEN** 29519351 is stored as 38 for that objekt only, and a read confirms it as 38
- **THEN** no serial in the collection changes and no conflict is reported

#### Scenario: The read disagrees
- **WHEN** 29519351 is stored as 38 for that objekt only, and a read confirms it as 32
- **THEN** it keeps 38, the other serials do not change, and the run reports one conflict naming 29519351

### Requirement: Operator stores a serial for one objekt with the anchor script
The anchor script SHALL store such an entry with a token, a serial and a note, replacing any entry on that token, as a dry run unless `APPLY=1`. The dry run SHALL show the entry it replaces, how many serials would change and by how much. Listing SHALL tell these entries from manual anchors.

#### Scenario: Replacing a manual anchor
- **WHEN** token 29519351 holds a manual anchor of 38 and the operator dry-runs storing 38 for that objekt only
- **THEN** the script shows the anchor it would replace and the serials that would change, 29519351 is not among them, and nothing is written

#### Scenario: Going back
- **WHEN** the operator then adds a manual anchor of 38 on the same token with `APPLY=1`
- **THEN** the entry is a manual anchor again, and the serials are what they were before

### Requirement: Impossible serials for one objekt are refused
The script SHALL refuse, writing nothing, a token that is not in the indexer, belongs to an online collection that is not pre-assigned, was minted before the v1 cutoff or lies outside every stored range, and a serial below 1.

#### Scenario: An online objekt
- **WHEN** the operator stores a serial for one objekt of an online collection that is not pre-assigned
- **THEN** the script refuses, says why, and nothing is written
