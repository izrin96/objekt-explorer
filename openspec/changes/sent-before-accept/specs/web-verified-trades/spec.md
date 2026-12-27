# Spec Delta

## MODIFIED Requirements

### Requirement: Legs verify from on-chain transfers
Each leg of an in-progress trade SHALL verify on its own, with nobody confirming it by hand, once the indexer records the matching transfer (the receiver can also close a waiting leg by hand, see Receiver confirms a leg):
- **Specific objekt**: that objekt moves from an address of the giver to an address of the receiver, after the offer was sent, or no earlier than the time it was already marked as sent when that offer kept it from the one before (see `web-trade-offers` Keeping an objekt that was already sent); or, after the accept, it moves to an address of the receiver from any address, so an objekt routed through another wallet (such as the giver's other account) still delivers.
- **Any copy**: an objekt of that collection moves the same way, no earlier than 10 minutes before the accept (the party accepting may have sent it just before pressing Accept).

An address counts for a party if it was linked to them when the trade was accepted, or is linked to them now. A move between two of the giver's own addresses SHALL not count, and SHALL not break the leg.

One transfer SHALL verify at most one leg. A transfer is identified by its transaction hash and token, so this SHALL hold even after the indexer is rebuilt from the chain. When more than one waiting leg could take the same transfer:
- a leg naming that specific objekt SHALL take it before any-copy legs;
- among the rest, the leg of the trade accepted first SHALL take it.

One copy sent back and forth SHALL count as one delivery. When the giver sends an objekt to the receiver, the receiver passes it back, and the giver sends it again, the later send SHALL not verify a leg if an earlier send of it, since that leg's window opened, verified a leg. The receiver can still mark such a leg received (see Receiver confirms a leg).

A verified leg SHALL record the transaction hash and time. When the last leg verifies, the trade SHALL become Completed.

A leg SHALL verify within 3 minutes of the indexer recording its transfer, even if a live update was missed.

#### Scenario: Both legs verify
- **WHEN** the user sends HyeRin 301Z #1203 to binary.bin, and binary.bin sends a copy of Nien 205Z back
- **THEN** both legs show Verified with their transaction hashes, and T-1042 shows Completed

#### Scenario: Own wallets first
- **WHEN** the giver moves the objekt from one of their linked addresses to another, then to the receiver
- **THEN** the leg verifies on the second transfer and is never marked broken

#### Scenario: Through another account's wallet
- **WHEN** after the accept the giver moves HyeRin 301Z #1203 to a wallet linked to their other account, and that wallet sends #1203 to the receiver
- **THEN** the leg verifies with the second transfer and is never marked broken

#### Scenario: Worker restarted
- **WHEN** the transfer happens while the worker is restarting
- **THEN** the leg still verifies within 3 minutes of the worker coming back

#### Scenario: Sent with the offer
- **WHEN** the giver sends HyeRin 301Z #1203 right after sending the offer, and the receiver accepts an hour later
- **THEN** the leg verifies with that transfer

#### Scenario: A copy sent before the accept
- **WHEN** binary.bin sends the user a copy of Nien 205Z for another deal, and the user accepts an offer asking binary.bin for any copy of Nien 205Z the next day
- **THEN** that earlier transfer doesn't verify the any-copy leg

#### Scenario: Two trades between the same pair
- **WHEN** T-1040 and T-1042 each ask binary.bin for any copy of Nien 205Z, T-1040 was accepted first, and binary.bin sends one copy
- **THEN** T-1040's leg verifies, and T-1042's stays Waiting

#### Scenario: Indexer rebuilt
- **WHEN** the indexer is rebuilt from the chain while a trade with a verified any-copy leg has another trade's any-copy leg waiting for the same collection
- **THEN** the transfer that already verified the first leg doesn't verify the second

#### Scenario: One copy sent back and forth
- **WHEN** T-1040 and T-1042 each ask binary.bin for any copy of Nien 205Z, binary.bin sends #88 and T-1040's leg verifies, the user sends #88 back, and binary.bin sends #88 again
- **THEN** T-1042's leg stays Waiting, whether the second send is read in the same check as the first or days later

#### Scenario: Sent again for a later trade
- **WHEN** binary.bin's #88 verified T-1040's leg, the user sent it back, and binary.bin sends #88 again for T-1050, which the user accepted the next day
- **THEN** T-1050's any-copy leg verifies with the new send

#### Scenario: Sent before a counter
- **WHEN** the giver sends SeoAh 203Z #722 during the first offer, the receiver counters and keeps #722, and the giver accepts the counter
- **THEN** the leg for #722 verifies with that transfer

### Requirement: Offer upkeep
An open offer SHALL be marked Expired, and both parties notified, within 3 minutes of its 7-day expiry. An open offer whose specific objekt has left its owner's linked addresses SHALL be Cancelled, unless the objekt was sent to the other party of the offer and is still with them (see `web-trade-offers` Objekts sent before the accept), with the reason "an objekt left the wallet", and both parties notified.

#### Scenario: Objekt sold on Market
- **WHEN** an open offer's give objekt is transferred to someone else
- **THEN** the offer shows Cancelled with the reason, and both parties are notified

#### Scenario: Sent to the other party
- **WHEN** an open offer's give objekt is sent to the other party, who keeps it
- **THEN** the offer stays open, with that objekt marked as already sent

#### Scenario: Passed on by the receiver
- **WHEN** the other party then sends that objekt to somebody else
- **THEN** the offer shows Cancelled with the reason, and its card says that the objekt was sent before the offer ended

### Requirement: Objekts that can no longer be transferred
Within 3 minutes of the indexer recording that a specific objekt became non-transferable:
- **Open offer:** an open offer naming it on either side, unless it was already sent to the other party and is still with them, SHALL be Cancelled with the reason "an objekt can no longer be transferred", and both parties notified.
- **In-progress trade, nothing sent yet:** a trade giving it in a leg that hasn't verified, with no leg verified yet, SHALL be Cancelled with the same reason. Both parties SHALL be notified, and every reservation of the trade SHALL be released.
- **In-progress trade, something already sent:** both parties SHALL be notified once that the objekt can't be sent right now. The trade SHALL stay in progress. While the objekt stays non-transferable, its leg is **stuck**: the trade page SHALL say so on that leg's card for both parties, and in the next-step banner (see Next-step states). A stuck leg is still owed: if the trade fails, it counts toward its giver's unfinished trades, since the owner can make an objekt non-transferable themselves by gridding it.

If the objekt becomes transferable again, its leg SHALL stop being stuck.

#### Scenario: Before anything was sent
- **WHEN** an objekt the user gives in T-1042 becomes non-transferable, and no leg has verified
- **THEN** T-1042 shows Cancelled with "an objekt can no longer be transferred", and both parties are notified

#### Scenario: After the other side sent
- **WHEN** binary.bin's leg verified, and then the objekt the user still owes becomes non-transferable
- **THEN** both parties are notified, the trade stays in progress, the leg's card shows it's stuck, and the user's banner says it can't be sent right now

#### Scenario: Open offer
- **WHEN** an objekt named in open offer O-882 becomes non-transferable
- **THEN** O-882 shows Cancelled with the reason, and both parties are notified

#### Scenario: Used by the person who received it
- **WHEN** mina sent the user SeoAh 203Z #722 while their offer was open, and the user then uses #722 so that it can't be transferred
- **THEN** the offer stays open, and accepting it records #722 as delivered
