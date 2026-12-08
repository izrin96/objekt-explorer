# Spec Delta

## Purpose

Defines how the site keeps each person's history, profile and holdings together when Cosmo moves to a chain where every account has a new wallet address.

## ADDED Requirements

### Requirement: Wallets are paired by re-minted objekts
The address map SHALL pair an old-chain wallet with the new-chain wallet that received its objekts in the re-mint, matching by token id. An old wallet SHALL have at most one new wallet and a new wallet at most one old wallet.

#### Scenario: Wallet with objekts
- **WHEN** wallet A owned tokens 755465 and 1638771 at the freeze and Base holds both in wallet A2
- **THEN** the map holds A → A2

#### Scenario: One token went elsewhere
- **WHEN** wallet A's token 10548788 is in A2 on Base and its token 9646365 is in C2, and C2 is the new wallet of wallet C
- **THEN** the map holds A → A2, and 9646365 is treated as a re-mint to a different person

#### Scenario: Two candidates and neither is taken
- **WHEN** wallet A's two sampled tokens are in different Base wallets and neither is another wallet's new wallet
- **THEN** A gets no map entry and is reported for the owner to resolve

### Requirement: Nickname pairs fill and check the map
A wallet with no objekts SHALL be paired when a pre-freeze record of its Cosmo nickname and the current record of that nickname name different addresses. Where a wallet has both an objekt pair and a nickname pair, they SHALL agree, and a wallet where they disagree SHALL get no entry and be reported.

#### Scenario: Account with no objekts
- **WHEN** nickname `rin` was at wallet E before the freeze, is at wallet E2 now, and E owned no objekts
- **THEN** the map holds E → E2 with the nickname as its source

#### Scenario: Disagreement
- **WHEN** wallet F's objekts are in F2 on Base but its nickname is now at wallet G2
- **THEN** F has no map entry and the report lists both candidates

### Requirement: Mapped addresses are rewritten everywhere
For every map entry, every stored occurrence of the old address SHALL become the new address: transfer senders and receivers, objekt owners, votes, profiles, lists, pins, locks, Cosmo sessions, trade legs not yet verified, and link history. Addresses with no entry SHALL be left as they are. Applying the same entries twice SHALL change nothing the second time.

#### Scenario: History under the new address
- **WHEN** A → A2 is applied and wallet A sent objekt 6034860 to wallet B in April 2026
- **THEN** A2's profile lists that send with its April 2026 time, and B's mapped wallet as receiver

#### Scenario: Unmapped wallet
- **WHEN** wallet D has no map entry
- **THEN** D's transfers, objekts and profile keep address D

#### Scenario: Applied twice
- **WHEN** the same map entries are applied a second time
- **THEN** no row changes

### Requirement: An address with no map entry is never blanked
A stored transfer SHALL always name a sender and a receiver address. When a chain move leaves an address without a map entry, the transfer SHALL keep the address it had on the chain it happened on. Transfers of the 2025 Polygon → Abstract move stored with an empty sender or receiver SHALL get their Polygon address back.

#### Scenario: Blank side from the 2025 merge
- **WHEN** a 2023 transfer is stored with an empty sender because Polygon wallet P had no Abstract wallet
- **THEN** after the repair its sender is P, and its time, receiver and transaction are unchanged

#### Scenario: Repair run twice
- **WHEN** the repair runs a second time
- **THEN** no transfer changes

### Requirement: A past re-mint to a different person has its transfer
For each objekt the 2025 move re-minted to a wallet other than its last Polygon owner's Abstract wallet, the history SHALL hold one transfer from that owner's wallet to the receiver, at the re-mint's time and with the re-mint's transaction, so that the objekt's latest transfer names its owner.

#### Scenario: Token Cosmo re-minted to its previous holder
- **WHEN** token 513783 was last sent on Polygon from wallet B to wallet A, and the April 2025 re-mint gave it to B's Abstract wallet
- **THEN** its history ends with a transfer from A's wallet to B's wallet dated at that re-mint, and B's wallet owns it

#### Scenario: Token moved again since
- **WHEN** such a token was later sent on from the receiver on Abstract
- **THEN** the added transfer sits before that send, and the objekt's owner and received time are unchanged

### Requirement: A split profile is merged
When a profile already exists at a map entry's new address, the rewrite SHALL leave one profile at the new address that keeps the old profile's account link, banner, bio, settings, lists, pins and locks, and the newer profile's nickname and Cosmo id. When both profiles are linked to different site accounts, the rewrite SHALL change neither and report the pair.

#### Scenario: Nickname refresh split the profile
- **WHEN** the profile at A is linked to account `rin.trades` with 3 pins and no nickname, and a profile at A2 holds nickname `rin` with no link
- **THEN** after the rewrite one profile exists at A2 with nickname `rin`, linked to `rin.trades`, with the 3 pins

#### Scenario: Both linked
- **WHEN** the profile at A is linked to account X and the profile at A2 is linked to account Y
- **THEN** both profiles are unchanged and the pair is reported

### Requirement: Connected Cosmo accounts survive the rewrite
A live connected Cosmo session whose address is rewritten SHALL still open afterwards under its new address, with the same owner. A session that cannot be opened before the rewrite SHALL be marked dead, so its owner is asked to reconnect.

#### Scenario: Live session
- **WHEN** account `rin.trades` has a live session for wallet A and A → A2 is applied
- **THEN** the session is stored for A2 and the next sync reads it

### Requirement: A Cosmo account that changed address keeps its profile
When a nickname refresh finds the profile's Cosmo account, by Cosmo id, at a different address, the system SHALL move the profile to that address with everything attached to it and record the pair in the address map as unapplied. When the Cosmo id differs or is unknown on either side, the system SHALL keep today's behaviour: the nickname moves to a profile at the new address and the old profile keeps the rest.

#### Scenario: Same account, new wallet
- **WHEN** the profile at wallet H has Cosmo id 4411 and 2 lists, and Cosmo answers nickname `haerin` with id 4411 at wallet H2
- **THEN** the profile is at H2 with its 2 lists, and the map gains H → H2 marked unapplied

#### Scenario: Nickname taken by another account
- **WHEN** the profile at wallet H has Cosmo id 4411 and Cosmo answers its nickname with id 9000 at wallet K
- **THEN** a profile at K takes the nickname and the profile at H keeps its lists and link, without a nickname

### Requirement: Transaction links open the right explorer
A link to a transaction SHALL open the explorer of the chain that transaction is on: Abstract for transactions before the freeze of 2026-12-07 01:00 UTC, Base after it.

#### Scenario: Old trade leg
- **WHEN** staff open the transaction of a trade leg verified in November 2026
- **THEN** the link opens Abstract's explorer

#### Scenario: New trade leg
- **WHEN** staff open the transaction of a trade leg verified on 2026-12-20
- **THEN** the link opens Base's explorer
