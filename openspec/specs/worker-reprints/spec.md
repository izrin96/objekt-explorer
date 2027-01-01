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
- **WHEN** rin.t receives an Atom01 First at 2026-12-29 03:00 UTC without COMO, with no spin in the hour before
- **THEN** it is not a reprint, since only Binary01's First is on sale and it was not bought

#### Scenario: A physical objekt scanned during the sale
- **WHEN** rin.t scans a physical Ever01 Double and its offline objekt is minted during the sale
- **THEN** it is not a reprint

#### Scenario: Another season
- **WHEN** rin.t buys a Divine02 First during the sale
- **THEN** it is not a reprint

### Requirement: Spun from a reprint
The objekt a spin produced SHALL be a reprint when the objekt spun was one, and SHALL NOT be one when it was not, during the sale and after it. A spin and its result SHALL be paired as `web-spin-results` says under Spin reward pairing and Objekts that arrive together, with two exceptions. A Special matched to a grid's lock SHALL NOT be taken for a spin's result. Neither SHALL a Double, nor anything that reached the same address in one transaction with a Double.

#### Scenario: A reprint spun
- **WHEN** rin.t spins a reprint and receives Ever01 Lynn 113Z 15 seconds later
- **THEN** Ever01 Lynn 113Z is a reprint

#### Scenario: An original spun during the sale
- **WHEN** rin.t spins an original and receives Ever01 Mayu 101Z 15 seconds later
- **THEN** Ever01 Mayu 101Z is not a reprint

#### Scenario: Bought right after a spin
- **WHEN** rin.t spins an original, and a minute later receives eight objekts bought in one transaction
- **THEN** the eight are reprints, and none is taken for the spin's result

#### Scenario: A Double bought right after a spin
- **WHEN** rin.t spins an original that breaks, and four minutes later receives one Double of the same season during the sale
- **THEN** the Double is a reprint

#### Scenario: A First and a Double bought together
- **WHEN** rin.t spins an original that breaks, and a minute later receives a First and a Double on sale in one transaction
- **THEN** both are reprints

#### Scenario: A grid right after a spin
- **WHEN** rin.t spins a reprint, grids four originals 2 minutes later and receives a Special, and then receives Ever01 Lynn 113Z from the spin
- **THEN** the Special is not a reprint and Ever01 Lynn 113Z is

### Requirement: Made in a grid with a reprint
An online Special objekt SHALL be a reprint when any objekt locked for its grid was one. The grid's objekts SHALL be First objekts of the Special's owner, season, member and edition, made non-transferable in one transaction less than 2 minutes from its mint. Grids SHALL be matched to the owner's Specials in time order, each once, with the smallest sum of time gaps. With none, the Special SHALL stay undecided.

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

#### Scenario: A Special that comes late
- **WHEN** rin.t's Special comes 72 seconds after its lock, and 30 seconds later a second grid of the same edition is locked and gives its Special
- **THEN** each Special goes by its own grid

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

### Requirement: A First or Double with no explanation
For an online First or Double of the sale's artists and seasons that no spin explains and that was minted outside its own sale, the job SHALL read the mint's receipt from the chain. COMO minted to the owner in the same user operation, in an amount over 0, SHALL mean it was bought, and none SHALL mean it was spun. When the receipt cannot be read, the job SHALL write nothing for that span and try it again on its next run.

#### Scenario: Two people in one transaction
- **WHEN** a transaction mints a First without COMO to rin.t and, in another operation, a First with COMO to somebody else
- **THEN** rin.t's First counts as spun

#### Scenario: The receipt cannot be read
- **WHEN** the chain does not answer for such a mint
- **THEN** the run fails, no mark is written or taken off for that span, and the next run starts from it

### Requirement: Bought late or spun late
A First or Double its receipt shows as bought SHALL be a reprint when its own sale had opened and the whole sale ended no more than 7 days before. One shown as spun SHALL follow the owner's latest spin of that artist and season in the 60 minutes before that has no result yet, and with no such spin SHALL NOT be a reprint.

#### Scenario: Delivered late
- **WHEN** rin.t receives a paid Atom01 First 11 hours after Atom01's day ended
- **THEN** it is a reprint

#### Scenario: Paid long after the sale
- **WHEN** rin.t receives a paid Atom01 First on 2027-01-09
- **THEN** it is not a reprint

#### Scenario: Paid before its own sale
- **WHEN** rin.t receives a paid Ever01 First on 2026-12-28
- **THEN** it is not a reprint

#### Scenario: A result that comes late
- **WHEN** rin.t spins a reprint and receives an Atom01 First without COMO 32 minutes later, after Atom01's day
- **THEN** it is a reprint

#### Scenario: The latest spin has its result
- **WHEN** rin.t spins an original, then a reprint that gives a First at once, and 30 minutes later receives a First without COMO, after its season's day
- **THEN** the late First is not a reprint

### Requirement: Several grids locked in one transaction
A transaction that made several full editions of one owner, season, member and edition non-transferable SHALL count as that many grids. A Special matched to it SHALL be decided only when every one of those grids that could be its own gives the same answer, and SHALL otherwise stay undecided. A grid with a copy minted after the Special could not be its own.

#### Scenario: Several grids in one transaction
- **WHEN** one transaction locks two grids of 117Z to 120Z for rin.t, each with a reprint in it, and two Specials follow
- **THEN** both Specials are reprints

#### Scenario: Several grids that differ
- **WHEN** one transaction locks two grids of 117Z to 120Z for rin.t, one with a reprint and one of originals, and two Specials follow
- **THEN** both Specials are undecided
