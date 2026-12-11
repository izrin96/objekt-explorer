# Spec Delta

## ADDED Requirements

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
