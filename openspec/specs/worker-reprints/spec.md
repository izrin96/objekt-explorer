# worker-reprints Specification

## Purpose
Works out which objekts are reprints from Cosmo's Reprint Series sale, from stored transfers and grid locks, with Cosmo's own answer winning wherever a connected account gave one.

## Requirements

### Requirement: Bought in the sale
An online tripleS or ARTMS objekt minted while the shop sold its season and class, or within one hour after, SHALL be a reprint when no spin produced it. The shop sells both artists on the same days. It sells the First of one season a day, for 24 hours from 15:00 UTC: Atom01 from 2026-12-27, Binary01 from 2026-12-28, Cream01 from 2026-12-29, Divine01 from 2026-12-30 and Ever01 from 2026-12-31. The Double of all five is on sale from 2026-12-27 15:00 UTC to 2027-01-01 15:00 UTC.

#### Scenario: Several bought at once
- **WHEN** rin.t receives three Atom01 JiWoo 116Z in one transaction during the sale
- **THEN** all three are reprints

#### Scenario: One bought
- **WHEN** rin.t, who spun nothing in the 10 minutes before, receives one Atom01 JiWoo 107Z during the sale
- **THEN** it is a reprint

#### Scenario: An ARTMS Double bought
- **WHEN** rin.t, who spun nothing in the 10 minutes before, receives one Binary01 Choerry 316Z during the sale
- **THEN** it is a reprint

#### Scenario: A First outside its season's day
- **WHEN** rin.t receives an Atom01 First at 2026-12-29 03:00 UTC, with no spin in the 10 minutes before
- **THEN** it is not a reprint, since only Binary01's First is on sale

#### Scenario: A physical objekt scanned during the sale
- **WHEN** rin.t scans a physical Ever01 Double and its offline objekt is minted during the sale
- **THEN** it is not a reprint

#### Scenario: Another season
- **WHEN** rin.t buys a Divine02 First during the sale
- **THEN** it is not a reprint

### Requirement: Spun from a reprint
The objekt a spin produced SHALL be a reprint when the objekt spun was one, and SHALL NOT be one when it was not, during the sale and after it. A spin and its result SHALL be paired as `web-spin-results` says under Spin reward pairing and Objekts that arrive together, except that a Special matched to a grid's lock SHALL NOT be taken for a spin's result.

#### Scenario: A reprint spun
- **WHEN** rin.t spins a reprint and receives Ever01 Lynn 113Z 15 seconds later
- **THEN** Ever01 Lynn 113Z is a reprint

#### Scenario: An original spun during the sale
- **WHEN** rin.t spins an original and receives Ever01 Mayu 101Z 15 seconds later
- **THEN** Ever01 Mayu 101Z is not a reprint

#### Scenario: Bought right after a spin
- **WHEN** rin.t spins an original, and a minute later receives eight objekts bought in one transaction
- **THEN** the eight are reprints, and none is taken for the spin's result

#### Scenario: A grid right after a spin
- **WHEN** rin.t spins a reprint, grids four originals 2 minutes later and receives a Special, and then receives Ever01 Lynn 113Z from the spin
- **THEN** the Special is not a reprint and Ever01 Lynn 113Z is

### Requirement: Made in a grid with a reprint
An online Special objekt SHALL be a reprint when any objekt locked for its grid was one. The grid's objekts SHALL be the First objekts of the Special's owner, season, member and edition that became non-transferable in one transaction within 60 seconds of its mint. Several such transactions SHALL be matched to the owner's Specials in time order, each once. With none, the Special SHALL stay undecided.

#### Scenario: One reprint among four
- **WHEN** rin.t grids three originals and one reprint of Atom01 JiWoo and receives a Special
- **THEN** the Special is a reprint

#### Scenario: Only originals
- **WHEN** rin.t grids four originals during the sale
- **THEN** the Special is not a reprint

#### Scenario: Two grids in a row
- **WHEN** rin.t grids four originals, and 40 seconds later four reprints of the same member and season
- **THEN** the first Special is not a reprint and the second is

#### Scenario: Two editions in a row
- **WHEN** rin.t grids 109Z to 116Z of Atom01 JiWoo, one of them a reprint, and 5 seconds later 117Z to 120Z, all originals
- **THEN** the 2nd edition Special is a reprint and the 3rd edition one is not

#### Scenario: No lock found
- **WHEN** a Special is minted with no such lock near it
- **THEN** it is undecided, and the site shows no mark on it

### Requirement: Cosmo's answer wins
Where Cosmo's variant was read for an objekt, it SHALL decide, whatever the rules above say, and objekts spun or gridded from that one SHALL follow it. A disagreement SHALL be counted in the worker's log.

#### Scenario: Cosmo says reprint
- **WHEN** Cosmo reads `REPRINT` for a Special the site left undecided
- **THEN** it is a reprint

#### Scenario: Cosmo says original
- **WHEN** the site worked out a reprint and Cosmo then reads no variant for it
- **THEN** it is not a reprint, and the run logs one disagreement

### Requirement: Decided once a spin can no longer change it
The site SHALL decide an objekt only once it was minted more than 15 minutes ago, and SHALL reach every objekt minted since the sale opened, however late the first run is. Running again SHALL change nothing that has no new facts.

#### Scenario: First run after the sale
- **WHEN** the worker first runs this on 2027-01-05
- **THEN** every reprint since the opening is marked, chains of spins and grids included

### Requirement: The owner compares before anything shows
An operator SHALL be able to run a read-only report that compares, for every objekt with a Cosmo variant, Cosmo's answer with the site's own, by how the objekt was minted, and counts the undecided ones. It SHALL refuse to run on a connection that can write.

#### Scenario: Before the web release
- **WHEN** the operator runs the report
- **THEN** it prints agreements and disagreements for bought, spun and gridded objekts, names the tokens that disagree, and writes nothing
