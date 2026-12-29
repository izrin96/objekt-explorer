# worker-cosmo-objekt-data

## MODIFIED Requirements

### Requirement: What is recorded per objekt
For each objekt read, the site SHALL record, by token id: its collection, Cosmo's serial, whether Cosmo lets it be sent, Cosmo's non-transferable reason, whether it was used for a grid, Cosmo's variant or that it has none, when it was read, and when the chain last saw the token received as of the read. It SHALL NOT record which user, session, nickname or address the read came from, nor Cosmo's minted, acquired or updated dates.

#### Scenario: A challenge reward
- **WHEN** rin.t's page lists token 41200001 as serial 12, not transferable for `challenge-reward`, used for a grid
- **THEN** the record for 41200001 holds serial 12, not transferable, `challenge-reward`, used for a grid and the read time, and nothing naming rin.t or its owner

#### Scenario: A reprint
- **WHEN** rin.t's page lists Atom01 JiWoo 107Z with the variant `REPRINT`, beside an original with none
- **THEN** the first record holds `REPRINT`, and the second holds that Cosmo gave no variant, which differs from a record read before variants were kept

#### Scenario: An unknown variant
- **WHEN** a page lists an objekt with a variant the site does not know
- **THEN** it is recorded, the objekt is not marked a reprint, and the run logs one warning with a count

## ADDED Requirements

### Requirement: The variant needs its own consent
Cosmo's variant SHALL be recorded only from a session connected or reconnected after the consent text named it. Every other session SHALL keep contributing what it does today.

#### Scenario: Connected before
- **WHEN** rin.t connected before the text named the variant, holds a reprint, and is synced
- **THEN** the objekt's serial and transferability are recorded, and its variant is not

#### Scenario: Reconnected
- **WHEN** rin.t reconnects and is synced
- **THEN** the variant of each of rin.t's objekts is recorded
