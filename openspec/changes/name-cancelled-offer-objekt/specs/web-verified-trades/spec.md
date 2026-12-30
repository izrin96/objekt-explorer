# Spec Delta

## ADDED Requirements

### Requirement: Stuck legs
When a specific objekt becomes non-transferable in an in-progress trade where something was already sent, both parties SHALL be notified once that it can't be sent right now. The trade SHALL stay in progress. While the objekt stays non-transferable, its leg is **stuck**: the trade page SHALL say so on that leg's card for both parties, and in the next-step banner (see Next-step states). If the objekt becomes transferable again, its leg SHALL stop being stuck.

#### Scenario: Transferable again
- **WHEN** the objekt of a stuck leg becomes transferable again
- **THEN** the leg's card and the banner stop saying that it can't be sent

### Requirement: A stuck leg is still owed
A stuck leg SHALL still be owed: if the trade fails, it SHALL count toward its giver's unfinished trades, since the owner can make an objekt non-transferable themselves by gridding it.

#### Scenario: Fails while stuck
- **WHEN** binary.bin delivered everything, the user's last leg is stuck, and the trade fails
- **THEN** the trade counts toward the user's unfinished trades

## MODIFIED Requirements

### Requirement: Offer upkeep
An open offer SHALL be marked Expired, and both parties notified, within 3 minutes of its 7-day expiry. An open offer whose specific objekt has left its owner's linked addresses SHALL be Cancelled, saying what left whose wallet (see `web-trade-offers` Who ended a cancelled offer), and both parties notified, unless the objekt was sent to the other party of the offer and is still with them (see `web-trade-offers` Objekts sent before the accept).

#### Scenario: Objekt sold on Market
- **WHEN** an open offer's give objekt is transferred to someone else
- **THEN** the offer shows Cancelled and says that the objekt left the sender's wallet, and both parties are notified

#### Scenario: Sent to the other party
- **WHEN** an open offer's give objekt is sent to the other party, who keeps it
- **THEN** the offer stays open, with that objekt marked as already sent

#### Scenario: Passed on by the receiver
- **WHEN** the other party then sends that objekt to somebody else
- **THEN** the offer shows Cancelled with the general reason, and its card says that the objekt was sent before the offer ended

### Requirement: Objekts that can no longer be transferred
Within 3 minutes of the indexer recording that a specific objekt became non-transferable:
- an open offer naming it, unless it was sent to the other party and is still with them, SHALL be Cancelled, saying whose it was (see `web-trade-offers` Who ended a cancelled offer);
- a trade in progress with no leg verified yet SHALL be Cancelled with the reason "an objekt can no longer be transferred", releasing its reservations.

Both parties SHALL be notified. For a trade with something already sent, see Stuck legs.

#### Scenario: Before anything was sent
- **WHEN** an objekt the user gives in T-1042 becomes non-transferable, and no leg has verified
- **THEN** T-1042 shows Cancelled with "an objekt can no longer be transferred", and both parties are notified

#### Scenario: After the other side sent
- **WHEN** binary.bin's leg verified, and then the objekt the user still owes becomes non-transferable
- **THEN** both parties are notified, the trade stays in progress, the leg's card shows it's stuck, and the user's banner says it can't be sent right now

#### Scenario: Open offer
- **WHEN** an objekt the user gives in open offer O-882 becomes non-transferable
- **THEN** O-882 shows Cancelled, the other person's card says that the user's objekt can no longer be transferred, and both parties are notified

#### Scenario: Used by the person who received it
- **WHEN** mina sent the user SeoAh 203Z #722 while their offer was open, and the user then uses #722 so that it can't be transferred
- **THEN** the offer stays open, and accepting it records #722 as delivered
