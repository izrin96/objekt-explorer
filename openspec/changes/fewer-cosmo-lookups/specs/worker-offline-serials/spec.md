# worker-offline-serials Delta

## ADDED Requirements

### Requirement: Discovery asks Cosmo only about tokens nothing else answers
When discovery needs to know whether a token belongs to a collection, it SHALL use the indexer's record for a minted token, then an answer Cosmo gave earlier for that collection, and SHALL ask the Cosmo metadata API only when neither exists. A minted token with no collection yet counts as not answered by the indexer. The ranges discovery returns SHALL be those it would return by asking Cosmo about every token.

#### Scenario: A minted neighbour
- **WHEN** token 29553111 between two mints of `cream02-yooyeon-356a` is minted by another collection
- **THEN** discovery ends the range before it without asking Cosmo about 29553111 or any token past it in that gap

#### Scenario: One new mint in a large collection
- **WHEN** `summer26-dohun-201a` holds 225 ranges whose gaps were all answered before, and one token mints outside them
- **THEN** discovery asks Cosmo only about tokens around the new mint, and gets the same ranges as a discovery that asks about every gap

#### Scenario: An unminted token never asked about
- **WHEN** an unminted token lies between a collection's last range and its new mint, and no earlier answer covers it
- **THEN** discovery asks Cosmo about it

### Requirement: Cosmo's answers are remembered per collection
The worker SHALL keep each answer Cosmo gives discovery about a token, as belonging or not belonging to the collection, and SHALL keep the answers of a discovery that failed or paused. A "not found" answer SHALL NOT be kept. The kept answers SHALL be Cosmo's own, never the stored ranges, which refinement and the grids may have changed.

#### Scenario: The Cosmo API fails partway
- **WHEN** discovery gets 400 answers and the next call fails
- **THEN** no range or serial is written, and the next run's discovery does not ask about those 400 tokens again

#### Scenario: A token Cosmo does not know
- **WHEN** Cosmo answers "not found" for a token, and a later discovery reaches it while it is still unminted
- **THEN** discovery asks about it again

### Requirement: A mint that contradicts a remembered answer wins
When the indexer shows a token minted by another collection and the remembered answer says it belongs to this one, discovery SHALL follow the indexer, and SHALL ask Cosmo again about the unminted tokens remembered as belonging in the same unbroken stretch.

#### Scenario: A foreign mint on a remembered token
- **WHEN** tokens 510 to 540 are remembered as a collection's own and another collection mints 520
- **THEN** the next discovery of that collection treats 520 as another collection's and asks again about the unminted tokens from 510 to 540, and about no other remembered token

### Requirement: Serial jobs share one limit on metadata calls
The worker SHALL have at most 20 Cosmo metadata calls in flight at once across the online serial job, the offline serial job and the verifier's passes.

#### Scenario: Both serial jobs meet a busy drop
- **WHEN** the online and the offline job each process 5 new collections in the same minute
- **THEN** no more than 20 metadata calls are in flight, and the rest wait their turn

### Requirement: A long discovery is spread over runs
In a scheduled run, discovery SHALL stop for a collection once it has made 3,000 metadata calls, and SHALL go on from the kept answers in the next run that processes the collection. Until its discovery completes, the collection's ranges and serials SHALL stay as they are. Other collections in the run SHALL not be affected.

#### Scenario: A large collection not yet remembered
- **WHEN** a discovery needs 7,000 calls and nothing about the collection is remembered
- **THEN** two runs make 3,000 calls each and write nothing for it, and the third makes the last 1,000, stores the ranges and numbers the new mint

#### Scenario: A new drop in the same run
- **WHEN** one collection's discovery pauses at 3,000 calls and another collection of the run needs 60
- **THEN** the other collection is numbered in that run

### Requirement: Metadata calls are counted
The hourly heartbeat lines of the serial jobs and the verifier SHALL give the number of metadata calls made, the number answered "not found", and the number of discoveries paused.

#### Scenario: An hour with one discovery
- **WHEN** the only discovery of an hour made 62 calls, 3 of them "not found"
- **THEN** the hour's heartbeat line shows 62 lookups and 3 not found
