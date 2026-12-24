# worker-serial-check Specification

## Purpose

How the worker looks for wrong serials among the ones the site shows, which known cases it leaves out, and how it tells the owner, so that a numbering bug is noticed within a day.

## Requirements

### Requirement: The shown serials are checked every day
The worker that writes serials SHALL check the shown serials once a day and once after it starts. The check SHALL NOT change any data and SHALL NOT call Cosmo's API. A worker that does not write serials SHALL NOT run it.

#### Scenario: A normal day
- **WHEN** the daily time comes on the worker that writes serials
- **THEN** the check runs once and no serial, read or collection changes

#### Scenario: After a deploy
- **WHEN** the worker starts
- **THEN** the check runs once after the start-up runs of the other jobs have begun

#### Scenario: A worker with serial writes off
- **WHEN** a worker runs with its indexer writes off
- **THEN** it does not run the check

### Requirement: An objekt left without a serial is found
An objekt minted on or after the v1 cutoff and more than one hour ago that is shown at serial 0 SHALL be reported. An objekt minted before the cutoff SHALL NOT be reported for its serial 0.

#### Scenario: A first token stays at 0
- **WHEN** a collection's first objekt was minted after the cutoff two days ago and is shown at #0
- **THEN** the check reports it

#### Scenario: A mint a few minutes old
- **WHEN** an objekt was minted 10 minutes ago and has no serial yet
- **THEN** the check does not report it

#### Scenario: A real #0
- **WHEN** an Atom01 objekt of August 2022 is shown at #0
- **THEN** the check does not report it

### Requirement: A Cosmo read that disagrees is found
A Cosmo read that confirms an objekt's serial SHALL be reported when the objekt is shown at another serial above 0. A read SHALL NOT be reported when a manual anchor gives that same objekt its shown serial, or when reads are not enabled for that kind of collection. A read the worker has never tried to apply SHALL be left out for one hour after the objekt was last seen in Cosmo, and reported after that.

#### Scenario: The worker could not apply a read
- **WHEN** a read confirms an objekt as #1990, the worker has tried to apply it, and the objekt is shown at #1663
- **THEN** the check reports it

#### Scenario: A read recorded a minute ago
- **WHEN** a read disagrees with the shown serial and the worker has not tried to apply it yet
- **THEN** the check does not report it

#### Scenario: A read the worker never came to
- **WHEN** a read disagrees with the shown serial, the worker has never tried to apply it, and the objekt was last seen in Cosmo two hours ago
- **THEN** the check reports it

#### Scenario: A manual anchor outranks the read
- **WHEN** a manual anchor gives a token #38, the token is shown at #38, and a read says #32
- **THEN** the check does not report it

#### Scenario: Online reads are not enabled
- **WHEN** reads are enabled for physical collections only and a read of an online objekt disagrees with its shown serial
- **THEN** the check does not report it

### Requirement: A repeat of our own count is found
Two or more objekts of one collection shown at the same serial above 0 SHALL be reported when at least one of them has a calculated serial: it was minted on or after the v1 cutoff, and neither a Cosmo read nor a manual anchor gives it that serial. A repeat with no calculated serial SHALL NOT be reported, since Cosmo made it. An objekt whose stored serial holds for it alone SHALL NOT count as a holder, since its neighbours are counted without it.

#### Scenario: The count repeats a confirmed serial
- **WHEN** a read confirms one objekt as #68 and the count gives another objekt of the collection #68
- **THEN** the check reports the repeat

#### Scenario: Cosmo repeated a serial before the cutoff
- **WHEN** two objekts minted before the cutoff are both #1
- **THEN** the check does not report them

#### Scenario: Cosmo confirms both holders
- **WHEN** two objekts minted after the cutoff are shown at the same serial and a read confirms each of them
- **THEN** the check does not report them

#### Scenario: A serial that holds for one objekt
- **WHEN** `cream02-hayeon-348a` token 29519351 is #38 by a serial stored for it alone, and the count gives token 29519357 #38 too
- **THEN** the check does not report them

### Requirement: Known repeats are left out by name
A repeat that the owner knows of and that cannot be settled yet SHALL be left out by its collection and serial. Any other repeat in the same collection SHALL still be reported.

#### Scenario: A known repeat
- **WHEN** the only repeat found is `atom01-jiwoo-108a` #3078
- **THEN** the check reports nothing wrong

#### Scenario: A new repeat beside a known one
- **WHEN** `atom01-jiwoo-108a` also holds #4000 twice, one of the two calculated
- **THEN** the check reports #4000 and not #3078

### Requirement: One report reaches the owner
A check that finds something SHALL make one error report for the whole run, which reaches the error tracker where one is set up. The report SHALL give the count of each kind found and up to five examples of each, by collection, serial and token. It SHALL NOT name an owner, a nickname or an account. A check that finds nothing SHALL log one line that says so and gives how many Cosmo reads it compared. A check that fails SHALL report the failure and SHALL NOT say that nothing is wrong.

#### Scenario: Two kinds found
- **WHEN** the check finds 10 objekts at #0 and 23 repeats
- **THEN** one error gives both counts with five examples of each

#### Scenario: Nothing found
- **WHEN** the check finds nothing
- **THEN** the log has one line that says none is wrong and how many Cosmo reads were compared out of those recorded, and no error is reported

#### Scenario: A read of the database fails
- **WHEN** one of the check's database reads fails
- **THEN** the failure is reported and the log does not say that nothing is wrong
