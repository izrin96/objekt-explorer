# Spec Delta

## MODIFIED Requirements

### Requirement: Payment line on the next step
In a trade in progress with a top-up, the banner SHALL tell the payer, on Your turn and Their turn, to agree with the payee when to pay the amount outside the site if they haven't paid yet, and the payee, on Your turn only, to agree on payment before they send. Neither line SHALL tell the payer to pay before the payee has sent, nor say who goes first. On Your turn it SHALL be a line of its own under the body; on Their turn it SHALL replace "Nothing to do on your side." Both lines SHALL say the site can't see payments. The site SHALL keep no paid state, so the payer's line stays while those states last.

#### Scenario: The buyer waits
- **WHEN** the user bought an objekt from binary.bin for $10.00, and binary.bin has not sent it
- **THEN** the banner reads "Waiting for binary.bin to send their part", then "If you haven't paid yet, agree with binary.bin when to pay $10.00. You pay outside the site, and we can't see payments.", and not "Nothing to do on your side."

#### Scenario: The seller sends
- **WHEN** binary.bin opens the same trade
- **THEN** the banner reads that it is their turn to send, and to agree on payment with the user before sending, naming $10.00

#### Scenario: Objekts and money
- **WHEN** the user owes an objekt and $5.00 for binary.bin's objekt, and has sent nothing
- **THEN** Your turn names the objekt to send, and the line to agree when to pay $5.00 shows under it

#### Scenario: The payee has sent
- **WHEN** both owe objekts, binary.bin is paid the top-up and has sent everything
- **THEN** binary.bin's banner reads Their turn with "Nothing to do on your side." and no payment line

#### Scenario: No money in the trade
- **WHEN** a trade in progress carries no top-up
- **THEN** no payment line shows in any state

#### Scenario: Another state
- **WHEN** a cancel request, a different copy or a stuck objekt decides the banner
- **THEN** no payment line shows, and the exchange still names the top-up

## ADDED Requirements

### Requirement: Different copies after a trade ends
A different copy that was sent in a trade, and that verified no transfer, SHALL stay on the trade page after the trade ends: its arrival SHALL stay in the Timeline with its serial and transaction hash, for both people, whatever the receiver decided about it. An ended trade offers no decision, deadline or action on it, and its leg SHALL keep reading Not sent.

#### Scenario: Declined copy, then the trade expires
- **WHEN** binary.bin owed the user HyeRin 301Z #1203 and sent #1207, the user declined it, nothing else was sent, and the trade failed after 14 days
- **THEN** both people's Timeline shows #1207 arriving, with its transaction hash, and #1203 reads Not sent

#### Scenario: Cancelled by agreement
- **WHEN** a trade is cancelled by agreement while a different copy waits on a decision
- **THEN** the Timeline shows that copy's arrival with its hash, with no deadline, and the page offers no Accept or Decline

### Requirement: What an ended trade says was sent
The exchange's summary line SHALL read "Nothing was sent" only when no transfer verified and no different copy was sent. When only different copies were sent, it SHALL say so. A failed trade in which no transfer verified SHALL not say that a transfer was verified.

#### Scenario: Only a different copy
- **WHEN** a trade fails after 14 days in which binary.bin sent only #1207 for #1203, and the user declined it
- **THEN** the summary line reads "Only a different copy was sent"

#### Scenario: A different copy, then an objekt leaves
- **WHEN** the user declined #1207, no transfer verified, and an objekt the trade asks for then went to someone else
- **THEN** the status card reads "An objekt went to someone else after a different copy was sent. You can report a problem."

#### Scenario: Nothing at all
- **WHEN** a trade ends with no verified transfer and no different copy
- **THEN** the summary line reads "Nothing was sent"
