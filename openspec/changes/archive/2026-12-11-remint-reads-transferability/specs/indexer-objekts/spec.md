# Spec Delta

## MODIFIED Requirements

### Requirement: A re-mint of a known objekt is not a mint
When Cosmo moves chains and mints again a token id the system already records, the system SHALL NOT record that mint as a transfer, SHALL keep the objekt's mint time, received time, serial and collection, and SHALL NOT fetch Cosmo metadata for it. Its transferability is not kept: it follows "Transferability at a re-mint comes from the chain".

#### Scenario: Re-mint to the same person
- **WHEN** objekt 3016220, minted in 2024 and owned by wallet A, is minted on Base to A's Base wallet
- **THEN** objekt 3016220 has one mint in its history, dated 2024, its received time is unchanged, and its owner is A's Base wallet

#### Scenario: New token during the move
- **WHEN** token 31619900, which the system does not record, is minted on Base
- **THEN** it is recorded as a mint like any other, with metadata and chain transferability

## ADDED Requirements

### Requirement: Transferability at a re-mint comes from the chain
When a token id the system already records is minted again on the chain Cosmo moved to, the objekt's transferability SHALL become the objekt contract's own value for that token at the re-mint's block, whoever receives the re-mint other than the spin address. A change on that chain at or before the re-mint's block SHALL only be able to make the objekt not transferable, a change recorded on the chain Cosmo left SHALL NOT count, and a later change SHALL replace the value as usual.

#### Scenario: Gridded objekt the old chain left transferable
- **WHEN** objekt 2443630 is stored as transferable and Base re-mints it to its owner's Base wallet with the contract reporting it not transferable at that block
- **THEN** objekt 2443630 is not transferable

#### Scenario: Objekt the old chain had closed
- **WHEN** objekt 1224446 is stored as not transferable from a change recorded on Abstract, and Base re-mints it with the contract reporting it transferable at that block
- **THEN** objekt 1224446 is transferable

#### Scenario: Re-mint the owner already holds
- **WHEN** wallet D's objekts were already moved to Base wallet D2 by the address map, and Base later mints one of them, stored as transferable, to D2 with the contract reporting it not transferable
- **THEN** that objekt is not transferable, and its owner and received time are unchanged

#### Scenario: Spun objekt given back
- **WHEN** objekt 8524719 is owned by the spin address, stored as not transferable, and Base mints it to wallet B2 with the contract reporting it transferable
- **THEN** objekt 8524719 is owned by B2 and transferable

#### Scenario: Closed just before the re-mint
- **WHEN** a transferability change on Base marks token 5120044 not transferable two blocks before Base re-mints it, and the contract reports it transferable at the re-mint's block
- **THEN** objekt 5120044 is not transferable

#### Scenario: Change after the re-mint
- **WHEN** objekt 2443630 is re-minted not transferable and a later change on Base marks it transferable
- **THEN** objekt 2443630 is transferable after the change is indexed

### Requirement: A re-mint to the spin address keeps its transferability
An objekt re-minted to the spin address SHALL keep its stored transferability, since the spin address's objekts are kept not transferable whatever the chain reports.

#### Scenario: Re-mint to the spin address
- **WHEN** objekt 8524720 is owned by the spin address, stored as not transferable, and Base mints it to the spin address with the contract reporting it transferable
- **THEN** objekt 8524720 stays not transferable and no transferability change is recorded for it

### Requirement: A re-mint that changes transferability is a chain change
When a re-mint's chain value differs from the objekt's stored transferability, the system SHALL record a transferability change for that token at the re-mint's block, so a value written earlier from a connected account's Cosmo read counts as older than the re-mint.

#### Scenario: Cosmo read taken before the re-mint
- **WHEN** a connected account's Cosmo read of objekt 2443630 was taken at Base height 68,400,000, and the objekt is re-minted at height 68,500,000 with a value that differs from the stored one
- **THEN** a transferability change for token 2443630 exists at height 68,500,000, and the Cosmo read counts as older than it

#### Scenario: Re-mint that agrees
- **WHEN** objekt 3016220 is stored as transferable and is re-minted with the contract reporting it transferable
- **THEN** no transferability change is recorded for it

### Requirement: A held re-mint keeps its chain transferability
When a re-mint is held because a transfer of the same token is already held, its transferability at the re-mint's block SHALL be recorded with it, and the objekt SHALL take that value when the held transfers are replayed, unless a later transferability change replaces it.

#### Scenario: Re-mint behind a held transfer
- **WHEN** a transfer of token 50123 is held for missing metadata, and a later re-mint of token 50123 reads not transferable
- **THEN** after the replay objekt 50123 is not transferable

### Requirement: A failed re-mint read is retried
When the transferability of a re-minted token cannot be read from the chain, the system SHALL NOT process that re-mint with the stored value: indexing SHALL stop at that point and retry.

#### Scenario: RPC down during a re-mint
- **WHEN** objekt 3016220 is re-minted and the chain read for it fails
- **THEN** neither its owner nor its transferability changes from that attempt, and the re-mint is indexed once the read succeeds
