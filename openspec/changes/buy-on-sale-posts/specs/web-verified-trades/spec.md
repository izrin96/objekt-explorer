# Spec Delta

## ADDED Requirements

### Requirement: Payment line on the next step
In a trade in progress with a top-up, the banner SHALL tell the payer, on Your turn and Their turn, to pay the amount outside the site if they haven't yet, and the payee, on Your turn only, to agree on payment before they send. On Your turn it SHALL be a line of its own under the body; on Their turn it SHALL replace "Nothing to do on your side." Both lines SHALL say the site can't see payments. The site SHALL keep no paid state, so the payer's line stays while those states last.

#### Scenario: The buyer waits
- **WHEN** the user bought an objekt from binary.bin for $10.00, and binary.bin has not sent it
- **THEN** the banner reads "Waiting for binary.bin to send their part", then "Pay binary.bin $10.00 outside the site, if you haven't yet. We can't see payments.", and not "Nothing to do on your side."

#### Scenario: The seller sends
- **WHEN** binary.bin opens the same trade
- **THEN** the banner reads that it is their turn to send, and to agree on payment with the user before sending, naming $10.00

#### Scenario: Objekts and money
- **WHEN** the user owes an objekt and $5.00 for binary.bin's objekt, and has sent nothing
- **THEN** Your turn names the objekt to send, and the line to pay $5.00 shows under it

#### Scenario: The payee has sent
- **WHEN** both owe objekts, binary.bin is paid the top-up and has sent everything
- **THEN** binary.bin's banner reads Their turn with "Nothing to do on your side." and no payment line

#### Scenario: No money in the trade
- **WHEN** a trade in progress carries no top-up
- **THEN** no payment line shows in any state

#### Scenario: Another state
- **WHEN** a cancel request, a different copy or a stuck objekt decides the banner
- **THEN** no payment line shows, and the exchange still names the top-up

### Requirement: Tone of the next-step card
The next-step card's tone SHALL be indigo for your turn and their turn, amber for a different copy, a stuck objekt or a cancel request, green when completed, red when failed, and grey when cancelled.

#### Scenario: Your turn
- **WHEN** the user opens a trade where it is their turn
- **THEN** the card is indigo

#### Scenario: Cancel request
- **WHEN** the user opens a trade with an open cancel request
- **THEN** the card is amber

### Requirement: Where to send on your turn
On your turn the next-step card SHALL say "Send to", the nickname of the partner's default profile and "in Cosmo", then "or" and the nickname of each of their other linked profiles. When the partner chose a profile to receive at (see Receive at on the trade page), it SHALL name only that one. A transfer to any linked profile SHALL verify the leg. A profile with no nickname SHALL show its shortened address. The card SHALL not offer to copy an address.

#### Scenario: No nickname
- **WHEN** it is the user's turn, and the partner's only linked profile has no nickname
- **THEN** the card names its shortened address, with no button to copy it

#### Scenario: Sent to another linked profile
- **WHEN** binary.bin chose to receive at binary_b, and the user sends the objekt to binary.bin instead
- **THEN** the transfer verifies the leg

## MODIFIED Requirements

### Requirement: Next-step banner
Under the breadcrumb (and the indexer strip, when shown), the trade page SHALL show one status card with a tone, the status chip, a title, one line of body, any payment line, a deadline, the action its state names, and the stepper. The card SHALL be the only place on the page that states the ended reason, and Accept and Decline for a different copy or a cancel request. The page SHALL fill at most one button as primary: Open chat is filled only when the card has no primary action.

#### Scenario: Ended reason once
- **WHEN** the user opens a trade cancelled because an objekt left the wallet
- **THEN** the grey card reads "Trade cancelled" with the reason, and no other line on the page repeats it

#### Scenario: Indexer behind once
- **WHEN** the indexer is behind and two legs are waiting
- **THEN** the notice shows once, in the strip above the card, and neither the card nor any leg repeats when transfers were last seen

#### Scenario: One primary
- **WHEN** the user opens a trade where it is their turn
- **THEN** the card has no filled button, and Open chat is the only filled button on the page

#### Scenario: Partner with two profiles
- **WHEN** it is the user's turn, and binary.bin also has the linked profile binary_b
- **THEN** the card reads "Send to binary.bin in Cosmo" and "or binary_b", with no button to copy anything

#### Scenario: Partner chose where to receive
- **WHEN** it is the user's turn, and binary.bin, who also has the linked profile binary_b, chose to receive at binary_b
- **THEN** the card reads "Send to binary_b in Cosmo", with no "or" line

#### Scenario: Make a new offer
- **WHEN** the user opens a cancelled trade
- **THEN** the card offers Make a new offer, which opens the offer builder for the same partner
