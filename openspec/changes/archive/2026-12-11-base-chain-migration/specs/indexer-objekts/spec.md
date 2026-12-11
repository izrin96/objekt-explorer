# Spec Delta

## ADDED Requirements

### Requirement: A re-mint of a known objekt is not a mint
When Cosmo moves chains and mints again a token id the system already records, the system SHALL NOT record that mint as a transfer, SHALL keep the objekt's mint time, received time, serial, collection and transferability, and SHALL NOT fetch Cosmo metadata or read chain transferability for it.

#### Scenario: Re-mint to the same person
- **WHEN** objekt 3016220, minted in 2024 and owned by wallet A, is minted on Base to A's Base wallet
- **THEN** objekt 3016220 has one mint in its history, dated 2024, its received time is unchanged, and its owner is A's Base wallet

#### Scenario: New token during the move
- **WHEN** token 31619900, which the system does not record, is minted on Base
- **THEN** it is recorded as a mint like any other, with metadata and chain transferability

### Requirement: A re-mint to a different person is a transfer
When a re-mint of a known objekt goes to a wallet that is not its recorded owner's wallet on the new chain, the system SHALL record a transfer from the recorded owner to the receiver at the re-mint's time and transaction, and SHALL move the objekt and its received time as for any transfer.

#### Scenario: Cosmo re-minted to someone else
- **WHEN** objekt 9646365 is owned by wallet A, whose Base wallet is A2, and Base mints it to wallet C2
- **THEN** a transfer of 9646365 from A2 to C2 is recorded at the re-mint's block time, and C2 owns it

#### Scenario: Spun objekt given back
- **WHEN** objekt 8524719 is owned by the spin address and Base mints it to wallet B2
- **THEN** a transfer of 8524719 from the spin address to B2 is recorded, and its history still holds one mint

### Requirement: A late re-mint extends the address map
When a re-mint of a known objekt arrives for an owner that has no entry in the address map, the system SHALL record the pair (recorded owner → receiver) as a new, unapplied map entry and SHALL move the objekt's owner without recording a transfer.

#### Scenario: Account re-minted days later
- **WHEN** wallet D holds 40 objekts, has no map entry, and a week after the move Base mints one of them to wallet D2
- **THEN** the map gains D → D2 marked unapplied, that objekt is owned by D2, and no transfer is recorded for it

### Requirement: Transferability changes sent through user operations are read
The system SHALL record a transferability change whether Cosmo sends it as a transaction to the objekt contract or inside a user operation executed through the ERC-4337 EntryPoint. A user operation that failed SHALL be ignored. Gravity reveals SHALL be read the same way.

#### Scenario: Change inside a user operation
- **WHEN** a Cosmo relayer account executes a user operation that marks tokens 31700001 and 31700002 not transferable
- **THEN** both objekts are not transferable once that block is indexed

#### Scenario: Failed user operation
- **WHEN** a user operation carrying a transferability change is included in a block but reports failure
- **THEN** no transferability change is recorded from it

#### Scenario: Reveal inside a user operation
- **WHEN** a gravity reveal for poll 302 is executed through a user operation
- **THEN** the revealed candidates are matched to that poll's votes as before

### Requirement: Chain positions keep one order across chains
Every stored chain position (the block of a transferability change, a vote, a held transfer, a list event, and the height a Cosmo read was taken at) SHALL compare as earlier than any position on the chain Cosmo moved to, and positions recorded on one chain SHALL keep their order.

#### Scenario: Old change against a new read
- **WHEN** a transferability change was recorded at Abstract block 90,000,000 and a connected account's Cosmo read is taken at Base height 67,600,000
- **THEN** the change counts as older than the read

### Requirement: COMO balances follow the current chain
COMO balances SHALL be the balances on the chain Cosmo currently uses, counted from that chain's first COMO event. The COMO ledger that receives a copy of every mint SHALL NOT be recorded as a holder.

#### Scenario: Balance after the move
- **WHEN** wallet A2 received 30 COMO on Base and its owner's Abstract wallet held 12
- **THEN** A2's balance is 30 and no balance is recorded for the Abstract wallet

#### Scenario: Ledger copy
- **WHEN** a COMO mint sends 5 to wallet A2 and 5 to the ledger address
- **THEN** only A2's balance changes
