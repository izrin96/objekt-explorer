# Spec Delta

## MODIFIED Requirements

### Requirement: You give and You get
The trade page SHALL show the legs in one card, The exchange, with a summary line and two sides, You get first and then You give, side by side from `sm` and as tabs below it; on an ended trade, a side that moved reads You got or You gave. Each side SHALL say where it stands: Sent · verified, Waiting for them, You owe this, After you send, Different copy, Verified or Not sent. Each objekt SHALL be a small card in a grid that fits as many cards a row as the side's width allows, at least four, with:
- its art, carrying a status mark;
- the member;
- the collection code with the serial, or "any copy".

The status mark SHALL name the leg's status to assistive technology: Verified, Waiting, Send this (a leg the viewer owes and can send), Different copy, or Not sent (once the trade ended without it). A verified card's art SHALL be dimmed. A waiting leg whose objekt can no longer be transferred, or is away from its giver, SHALL carry a warning mark, and its warning SHALL show with the card when it is selected (see Selected objekt).

Within a side, cards SHALL group under a heading with a count, in this order: Send these, Decide on these (a different copy waits on the viewer), Can't be sent (an objekt the viewer owes that can't be transferred, which waits on nobody), Waiting for them, Verified, Not sent. A group with no card is left out.

Transaction hashes SHALL appear in the Timeline, not on the cards. A side with no objekt SHALL read "Nothing".

#### Scenario: Swap in progress
- **WHEN** the user's SeoAh 203Z #722 has verified and binary.bin still owes any copy of SeoAh 203Z
- **THEN** You give reads "Sent · verified" with #722 under Verified, dimmed with a Verified mark, You get reads "Waiting for them" with "any copy" under Waiting for them, and neither card shows a hash

#### Scenario: Your turn
- **WHEN** the user owes SeoAh 203Z #722 and has not sent it, and binary.bin was not suggested to send first
- **THEN** You give reads "You owe this" with #722 under Send these, and You get reads "After you send"

#### Scenario: Partner suggested first
- **WHEN** the user owes SeoAh 203Z #722, and binary.bin was suggested to send first and has not sent
- **THEN** You give reads "You owe this" with #722 under Send these, and You get reads "Waiting for them"

#### Scenario: Forty objekts
- **WHEN** the user opens a trade where they give 18 objekts and get 22, at 1440 px
- **THEN** every card of both sides fits in about one screen of The exchange, each side grouped by status with what needs the user first

#### Scenario: Cash buy
- **WHEN** the user buys an objekt for a top-up paid outside
- **THEN** You give shows the top-up, marked paid outside and not verified, and You get shows the objekt

#### Scenario: Note
- **WHEN** the offer carried a note
- **THEN** the note is quoted at the foot of The exchange

#### Scenario: Owed but can't be sent
- **WHEN** the user owes Kotone 301A and it reads as non-transferable
- **THEN** its card sits under Can't be sent with its warning mark, and neither Needs you nor Waiting counts it

#### Scenario: Art opens the drawer
- **WHEN** the user picks an objekt's card and chooses View objekt
- **THEN** the objekt drawer opens for that collection

#### Scenario: Away mark
- **WHEN** Kotone 301A, which binary.bin owes, is away from binary.bin's wallet
- **THEN** its card under Waiting for them carries the warning mark, and selecting it shows that it left and when the trade breaks

#### Scenario: Ended
- **WHEN** the user opens a completed trade
- **THEN** the sides read You got and You gave

#### Scenario: Cancelled before anything moved
- **WHEN** the user opens a trade cancelled before any leg verified
- **THEN** the sides still read You get and You give, each "Not sent", with every card under Not sent, since a side counts as moved only once one of its legs verified, or its top-up on a completed trade

### Requirement: Trade page on phones
Below `sm`:
- the stepper SHALL keep all four steps with their labels;
- You get and You give SHALL be two toggle buttons, in that order, one pressed at a time, each naming its count, with the exchange's filters under them and four cards a row; the tab opens on the side holding what needs the viewer, else You get;
- the Trading with card and the Timeline SHALL follow the exchange, the Timeline folded behind a disclosure that reads "Timeline", the next event as "Next: …", and a chevron;
- a bar held at the bottom of the screen SHALL carry the state's primary action (Decline and Accept for a different copy, otherwise Open chat), plus Open chat when it is not the primary, and the actions menu, each at least 44 px tall;
- the status card SHALL not repeat a button the bar carries.

The page SHALL not scroll sideways.

#### Scenario: Phone width
- **WHEN** the trade page is shown at 390 px
- **THEN** You get and You give are tabs over four cards a row, the bottom bar holds the primary action and the menu, and the page doesn't scroll sideways

#### Scenario: Tab with what needs you
- **WHEN** the user opens at 390 px a trade where a different copy from binary.bin waits on them and they owe nothing
- **THEN** the You get tab is open

#### Scenario: Your turn on a phone
- **WHEN** it is the user's turn at 390 px
- **THEN** the card shows "Send to binary.bin in Cosmo" with nothing to copy, and the bottom bar holds Open chat, filled, and the menu

#### Scenario: Folded timeline
- **WHEN** the user opens the Timeline disclosure at 390 px
- **THEN** every Timeline row shows, and the chevron cue was visible before it opened

#### Scenario: Nothing needs the viewer
- **WHEN** the user opens at 390 px a trade where both sides are verified
- **THEN** the You get tab is open
