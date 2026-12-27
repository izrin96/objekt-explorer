# Spec Delta

## MODIFIED Requirements

### Requirement: Who sends first
The trade page SHALL suggest which party sends first, the same way to both. When only one party gives objekts (a cash buy or sale), that party is suggested. Otherwise:
- the party with more unfinished trades sends first;
- on a tie, the party with fewer verified trades sends first;
- on a tie, the newer account sends first.

When both parties give, the next-step banner SHALL carry the suggestion while it shows Your turn, saying it is a suggestion that stops neither party. In every other in-progress state, the trade's clock SHALL carry it in one line. It SHALL say when the suggested party has already sent ("You did, so it's their turn"). While the partner is the suggested party and has not sent everything they give, the Your turn banner SHALL say that the partner sends first and SHALL NOT say that it is the viewer's turn. The suggestion SHALL NOT block either party.

#### Scenario: Newer trader
- **WHEN** binary.bin has 31 verified trades and the user has 2, and neither has unfinished trades
- **THEN** the user's banner reads "We suggested you send first", and binary.bin's banner says the user sends first

#### Scenario: Unfinished outweighs verified
- **WHEN** binary.bin has 31 verified trades and 1 unfinished, and the user has 2 verified and none unfinished
- **THEN** both see that binary.bin was suggested to send first

#### Scenario: Suggested party sent
- **WHEN** the user was suggested, has sent everything they give, and binary.bin still owes
- **THEN** the user's banner shows Their turn, and the clock reads "We suggested you send first. You did, so it's their turn."

#### Scenario: Partner suggested first
- **WHEN** both parties give, neither has sent, the user owes SeoAh 203Z #722, and binary.bin was suggested to send first
- **THEN** the chip reads "In progress · they send first", the title "binary.bin sends first, then you send SeoAh 203Z #722", and the body "It's a suggestion: nothing stops either of you.", and the card still shows "Send to binary.bin in Cosmo" and offers Cancel trade

#### Scenario: Suggested partner sent part
- **WHEN** binary.bin was suggested first and one of the two objekts they give has verified
- **THEN** the user's banner still says binary.bin sends first

#### Scenario: Suggested partner sent everything
- **WHEN** binary.bin was suggested first, everything they give has verified, and the user still owes SeoAh 203Z #722
- **THEN** the chip reads "In progress · your turn", and the title "Your turn: send SeoAh 203Z #722 to binary.bin"

#### Scenario: Still counted as the user's turn elsewhere
- **WHEN** binary.bin was suggested first and has not sent, and the user owes an objekt they can send
- **THEN** My trades, the Inbox row and the chat strip show the trade as they do for any trade in Your turn

### Requirement: You give and You get
The trade page SHALL show the legs in one card, The exchange, with a summary line and two sides, You give and You get, side by side from `sm` and stacked below it; on an ended trade, a side that moved reads You gave or You got. Each side SHALL say where it stands: Sent · verified, Waiting for them, You owe this, After you send, Different copy, Verified or Not sent. Each objekt SHALL be a small card in a grid that fits as many cards a row as the side's width allows, at least four, with:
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
- **THEN** the sides read You gave and You got

#### Scenario: Cancelled before anything moved
- **WHEN** the user opens a trade cancelled before any leg verified
- **THEN** the sides still read You give and You get, each "Not sent", with every card under Not sent, since a side counts as moved only once one of its legs verified, or its top-up on a completed trade
