# Spec Delta

## ADDED Requirements

### Requirement: A near buy in a purchase
When a near match with the verb buy is added to a purchase (see `web-trade-offers` You pay on a sale post), "You pay" SHALL say that the person only sells it, and its amount SHALL fill and follow as for any pick. An amount the sender typed or emptied, and a price they asked for, SHALL stay. When You give then gains an objekt, the top-up SHALL be open and blank with the same reason, unless the sender typed an amount.

#### Scenario: Buy from a sale post
- **WHEN** a near match with the verb buy, listed at 6,000 KRW on the sale post under Offer on, is added while You give holds nothing
- **THEN** "You pay" says the person only sells it, and its amount is 6,000 KRW

#### Scenario: Then a swap
- **WHEN** the sender then adds an objekt under You give
- **THEN** the top-up is open with "You pay" picked, no amount, and the line that the person only sells it

#### Scenario: After emptying the amount
- **WHEN** the sender emptied the amount, then adds such a match
- **THEN** the amount stays blank, and "You pay" says the person only sells it

### Requirement: A near sell in a purchase
When a near match with the verb sell is added to a purchase, the offer SHALL stop being one and an amount the site filled SHALL go. The top-up SHALL open as Top-up for a near sale or buy says, with the person as payer. An amount the sender typed SHALL stay, paid by the sender.

#### Scenario: Over a filled amount
- **WHEN** "You pay" follows at 9,000 KRW and the sender adds D337Z, which sodalove wants only to buy
- **THEN** the top-up is open with "sodalove pays" picked and no amount

#### Scenario: Over a typed amount
- **WHEN** the sender typed 8,000 KRW and adds D337Z
- **THEN** the top-up holds 8,000 KRW with "You pay" picked

## MODIFIED Requirements

### Requirement: Top-up for a near sale or buy

When Add it or Make offer with it adds a near match with the verb sell or buy to an offer with no top-up, the builder SHALL open the top-up with no amount, its payer set: the person for sell, the viewer for buy. (For a purchase, see A near buy in a purchase.) It SHALL say that the person wants it only to buy, or only sells it. The viewer can change the payer or remove the top-up. Remove matches SHALL also remove a top-up opened this way while it has no amount, and Undo SHALL bring it back.

#### Scenario: Sell
- **WHEN** D337Z is added to an offer to sodalove
- **THEN** the top-up opens with "sodalove pays" picked and the amount empty
