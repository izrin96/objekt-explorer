# Spec Delta

## ADDED Requirements

### Requirement: Late map entries are applied without a stop
A map entry added after the bulk rewrite SHALL be applied to the app database and to the indexer history by the system itself, with the indexer, the worker and the site running, within 10 minutes of the entry becoming final. An entry SHALL be marked applied only once both databases hold it. A failed attempt SHALL leave the entry unapplied and be tried again.

#### Scenario: Account re-minted a day after the cutover
- **WHEN** Cosmo re-mints wallet A's objekts to wallet A2 on 2026-12-10 at 07:13 UTC, and A has a profile linked to account `rin.trades`, 2 lists and 340 past transfers
- **THEN** by 07:25 UTC the profile and its 2 lists are at A2, the 340 transfers name A2, and the entry A → A2 is marked applied, with no service stopped

#### Scenario: Entry in a block that can still be dropped
- **WHEN** the entry A → A2 was written in a block the indexer has not yet finalised
- **THEN** no row changes for it, and it is applied on a later run once the block is final

#### Scenario: App database fails mid-entry
- **WHEN** the app database refuses the write for entry A → A2
- **THEN** the indexer history still names A, the entry stays unapplied, and the next run tries it again

### Requirement: An entry the app rewrite refuses is applied nowhere
An entry SHALL be left unapplied in both databases and reported when its new wallet is the new wallet of another entry, when profiles at its two addresses are linked to different site accounts, or when its new wallet is itself an old wallet of another entry. The report SHALL repeat at most once an hour.

#### Scenario: Two old wallets on one new wallet
- **WHEN** entries A → S2 and B → S2 both exist and B → S2 is unapplied
- **THEN** B's transfers, objekts and profile keep address B, the entry stays unapplied, and the worker reports one entry waiting for the owner

### Requirement: An unapplied entry never reads as a moved objekt
While a map entry is unapplied, the trade verifier SHALL NOT cancel an offer as moved or as not transferable for a party whose address is either side of that entry, and SHALL leave a trade with such a party as it is: no leg verified, recorded as away or broken, and no trade expired. An offer's own expiry SHALL run as usual. Once the entry is applied, the verifier SHALL judge those offers and trades again.

#### Scenario: Open offer during a late re-mint
- **WHEN** account `rin.trades` at wallet A has an open offer giving objekt 31334546, Cosmo re-mints that objekt to A2, and the entry A → A2 is unapplied when the verifier runs
- **THEN** the offer stays open and no notice is sent

#### Scenario: After the entry is applied
- **WHEN** the entry A → A2 has been applied and objekt 31334546 is in wallet A2
- **THEN** the verifier reads the offer as held and leaves it open

#### Scenario: Objekt really sent away
- **WHEN** the entry A → A2 has been applied and objekt 31334546 was sent from A2 to wallet C2
- **THEN** the verifier cancels the offer as moved

#### Scenario: Running trade during a late re-mint
- **WHEN** a trade has an open leg from wallet A, and the entry A → A2 is unapplied when the verifier runs
- **THEN** the trade and its legs are unchanged by that run, and the next run after the entry is applied matches the leg against sends from A2

#### Scenario: Offer expiry is not held back
- **WHEN** an offer of a party with an unapplied entry passes its expiry time
- **THEN** the offer expires
