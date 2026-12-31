# Spec Delta

## ADDED Requirements

### Requirement: A cancelled offer's notification names the objekt
The notification of an offer cancelled because an objekt in it went SHALL say who traded which objekt, whose wallet it left, or whose can no longer be transferred, in the words of the offer card (see `web-trade-offers` Who ended a cancelled offer), beside the partner's name. It SHALL name one objekt for each person and count the rest. When the card names nobody, the notification SHALL give the general reason.

#### Scenario: The partner's objekt
- **WHEN** jinsoul.blue trades Lynn 312Z #301, which their open offer to the user gives
- **THEN** the user's bell shows "Your offer with jinsoul.blue was cancelled: jinsoul.blue traded Lynn 312Z #301" with the chip O-881

#### Scenario: The reader's own
- **WHEN** the user trades HeeJin 101Z #80 and two more objekts that jinsoul.blue asked for
- **THEN** the user's bell shows "Your offer with jinsoul.blue was cancelled: You traded HeeJin 101Z #80 and 2 more"

#### Scenario: Left the wallet
- **WHEN** Lynn 312Z #301, which jinsoul.blue's offer gives, leaves their wallet outside an offer
- **THEN** the user's bell shows "Your offer with jinsoul.blue was cancelled: Lynn 312Z #301 left jinsoul.blue's wallet", and jinsoul.blue's ends with "Lynn 312Z #301 left your wallet"

#### Scenario: Both people's objekts
- **WHEN** the offer is cancelled because one objekt left each of their wallets
- **THEN** the notification names both, the reader's own first

#### Scenario: Written earlier
- **WHEN** the bell lists a cancelled offer's notification from before objekts were recorded
- **THEN** it reads as it did, with the general reason

#### Scenario: Cancelled by a block
- **WHEN** an offer is cancelled by a block
- **THEN** the notification says only that the offer was cancelled, and its response names no reason, person or objekt
