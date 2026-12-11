# indexer-objekts Specification

## Purpose
Defines how the indexer and worker record objekts and their transfers when Cosmo's metadata is missing, so every recorded objekt belongs to a real collection and no transfer is lost.

## Requirements

### Requirement: Only real collections are recorded
Every recorded objekt and transfer SHALL belong to a collection described by Cosmo's metadata. The system SHALL NOT create a placeholder collection for objekts whose metadata is missing.

#### Scenario: Mint while Cosmo is down
- **WHEN** token 50123 is minted and Cosmo's metadata request for it fails
- **THEN** no objekt 50123 and no transfer of it are recorded, and no collection is created for it

### Requirement: Transfers without metadata are held
A transfer of a token that has no recorded objekt SHALL be held, with its sender, receiver, time, transaction and position in the chain, when its metadata cannot be fetched. Held transfers SHALL be kept until replayed and never dropped.

#### Scenario: Held mint
- **WHEN** the metadata request for newly minted token 50123 fails
- **THEN** its mint is held with the receiver, the block time and the transaction hash

### Requirement: A held token stays held until replayed
Once a token has a held transfer, every later transfer of it SHALL be held too, even when its own metadata request succeeds, until the held transfers are replayed.

#### Scenario: Metadata returns on the next transfer
- **WHEN** token 50123's mint is held and, an hour later, its owner sends it on and that metadata request succeeds
- **THEN** the send is held as well, and objekt 50123 is not recorded from the send

#### Scenario: Mint and send in one batch
- **WHEN** token 50123 is minted and sent on within the same indexed batch, and only the mint's metadata request fails
- **THEN** both transfers are held

### Requirement: Known objekts keep their collection
A transfer of an objekt that is already recorded SHALL be recorded under the objekt's collection when its metadata request fails, and SHALL NOT be held.

#### Scenario: Send while Cosmo is down
- **WHEN** recorded objekt 40001 of collection atom01-seoyeon-101z is sent and the metadata request fails
- **THEN** the transfer is recorded under atom01-seoyeon-101z and the owner changes as usual

### Requirement: Held transfers are replayed
The system SHALL retry held tokens at least hourly. Once a token's metadata is available and every held transfer of it is final on chain, the system SHALL record the collection if new, the objekt, every held transfer in chain order, and the list events for each non-mint transfer, then release the held rows, all at once.

#### Scenario: Replay after Cosmo recovers
- **WHEN** Cosmo recovers and token 50123 has a held mint to wallet A and a held send from A to B
- **THEN** objekt 50123 is recorded with its mint time from the mint, owner B and received time from the send, both transfers are recorded, and one list event is recorded for the send

#### Scenario: Cosmo still down
- **WHEN** the hourly retry finds Cosmo still failing for token 50123
- **THEN** its transfers stay held and the next retry tries again

#### Scenario: Not yet final
- **WHEN** token 50123's metadata is available but its held send is in a block that is not yet final
- **THEN** nothing of token 50123 is replayed until that block is final

### Requirement: Replay applies held transferability
A transferability change recorded for a token before its objekt existed SHALL be applied when the objekt is replayed, the latest change winning.

#### Scenario: Transferability changed while held
- **WHEN** token 50123 is held and a transferability change marks it not transferable
- **THEN** the replayed objekt 50123 is not transferable

### Requirement: Held transfers are never reported as seen
Reads that hide unresolved objekts SHALL need no filter of their own: an objekt or transfer without metadata SHALL NOT appear in collection, objekt, ownership, activity, trade or offer results until it is replayed.

#### Scenario: Profile while held
- **WHEN** wallet A's mint of token 50123 is held
- **THEN** A's profile does not list objekt 50123, and lists it after the replay

### Requirement: Transferability at mint comes from the chain
A newly recorded objekt's transferability SHALL be the objekt contract's own value for that token at the mint's block. It SHALL NOT be inferred from the objekt's class or from Cosmo's metadata.

#### Scenario: First objekt minted non-transferable
- **WHEN** token 30938969, a First-class objekt, is minted and the contract reports it not transferable at that block
- **THEN** objekt 30938969 is recorded as not transferable

#### Scenario: Welcome objekt minted transferable
- **WHEN** a Welcome objekt is minted and the contract reports it transferable at that block
- **THEN** it is recorded as transferable

#### Scenario: Change after the mint
- **WHEN** token 30938969 is minted not transferable and a later transferability change marks it transferable
- **THEN** objekt 30938969 is transferable after the change is indexed

### Requirement: Held mints keep their chain transferability
When a mint is held for missing metadata, its transferability at the mint's block SHALL be recorded with it, and the replayed objekt SHALL take that value unless a later transferability change replaces it.

#### Scenario: Replay of a non-transferable mint
- **WHEN** token 50123 is minted not transferable, its mint is held, and Cosmo later recovers
- **THEN** the replayed objekt 50123 is not transferable

#### Scenario: Change while held
- **WHEN** token 50123 is minted not transferable, its mint is held, and a later change marks it transferable before the replay
- **THEN** the replayed objekt 50123 is transferable

### Requirement: A failed chain read is retried
When the transferability of a minted token cannot be read from the chain, the system SHALL NOT record that token's objekt with a guessed value: indexing SHALL stop at that point and retry.

#### Scenario: RPC down during a mint
- **WHEN** token 50123 is minted and the chain read for it fails
- **THEN** no objekt 50123 is recorded from that attempt, and the mint is indexed once the read succeeds

### Requirement: A re-mint of a known objekt is not a mint
When Cosmo moves chains and mints again a token id the system already records, the system SHALL NOT record that mint as a transfer, SHALL keep the objekt's mint time, received time, serial and collection, and SHALL NOT fetch Cosmo metadata for it. Its transferability is not kept: it follows "Transferability at a re-mint comes from the chain".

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

### Requirement: The Polygon spin pool is part of the record
Every objekt the spin address held when Cosmo left Polygon, and that Cosmo did not re-mint on Abstract, SHALL be recorded as an objekt held by the spin address, with the serial, mint time and received time the Polygon indexer recorded, its collection, and every Polygon transfer of the token in order. It SHALL be stored not transferable, as every objekt the spin address holds.

#### Scenario: Objekt spun on Polygon
- **WHEN** token 162217 was minted on Polygon in August 2022 with serial 70, moved once in June 2024 and was sent to the spin address in April 2025
- **THEN** the record holds objekt 162217 with serial 70, minted in August 2022, held by the spin address, not transferable, with three transfers: the mint, the move and the send to the spin address

#### Scenario: Collection renamed since Polygon
- **WHEN** a spin-pool objekt's Polygon collection is known today under a different slug
- **THEN** the objekt is recorded under today's collection

### Requirement: Restored history names current addresses
A restored transfer SHALL name each past owner by the address the rest of the record uses for that person: the Polygon wallet's Abstract wallet, then that wallet's Base wallet. The spin address and the null address SHALL stay as they are. A Polygon wallet with no known later wallet SHALL be recorded as that Polygon address in lowercase, never as an empty value.

#### Scenario: Sender who moved to Base
- **WHEN** a Polygon wallet that sent a token to the spin address later received an Abstract wallet and a Base wallet
- **THEN** the restored transfer's sender is the Base wallet, and the transfer appears in that person's history

#### Scenario: Wallet Cosmo never moved
- **WHEN** a past owner's Polygon wallet has no Abstract wallet
- **THEN** the restored transfer names the lowercased Polygon address

### Requirement: A spin-pool objekt won before the restore keeps its Base record
For a spin-pool objekt that was won on Base before the restore, the restore SHALL keep the objekt's owner, serial, received time and transferability, add its Polygon transfers, set its mint time to the Polygon mint, and turn its Base mint into a transfer from the spin address to the winner.

#### Scenario: Won two days before the restore
- **WHEN** token 4997746 was sent to the spin address on Polygon, was won on Base on 2026-12-08, and is recorded as minted to the winner that day
- **THEN** after the restore its history runs from the Polygon mint to the send to the spin address to a transfer from the spin address to the winner on 2026-12-08, its mint time is the Polygon mint, and its owner and serial are unchanged

### Requirement: The restore changes no other objekt
The restore SHALL NOT change the owner, serial, collection or transfers of any objekt outside the Polygon spin pool, and SHALL NOT write a transfer that already exists. Run twice, it SHALL change nothing the second time.

#### Scenario: Second run
- **WHEN** the restore has been applied and is applied again
- **THEN** no row is inserted or changed

#### Scenario: Objekt won while the restore runs
- **WHEN** a spin-pool objekt is won on Base after the restore read the record and before it writes that objekt
- **THEN** the restore treats it as won before the restore and writes no second objekt row
