# Spec Delta

## ADDED Requirements

### Requirement: A way out when an objekt can't be sent
While the banner shows Stuck (see Next-step states) and the viewer may ask to cancel (see Ask to cancel), the card SHALL offer Ask to cancel, which opens the same dialog as the menu's. Until the viewer may ask again after a decline, only the menu SHALL show it, with the time it opens. While every objekt the viewer still owes is stuck, You get SHALL not read "After you send": it reads "Waiting for them" while the partner still owes an objekt.

#### Scenario: Ask from the card
- **WHEN** binary.bin's leg verified, and the only objekt the user owes reads as non-transferable
- **THEN** the card says the objekt can't be sent right now and offers Ask to cancel, and confirming it opens the request

#### Scenario: Declined an hour ago
- **WHEN** binary.bin declined the user's request an hour ago, and the objekt still can't be sent
- **THEN** the card offers no Ask to cancel, and the menu shows it disabled with the time it opens again

#### Scenario: Both still owe
- **WHEN** one of binary.bin's two legs verified, and the only objekt the user owes can't be sent
- **THEN** You get reads "Waiting for them"

#### Scenario: One stuck, one to send
- **WHEN** the user owes one objekt that can't be sent and one that can, binary.bin owes one, and binary.bin was not suggested to send first
- **THEN** the card shows Your turn without Ask to cancel, and You get reads "After you send"

## MODIFIED Requirements

### Requirement: Who sends first
The trade page SHALL suggest which party sends first, the same way to both. When only one party gives objekts (a cash buy or sale), that party is suggested. Otherwise:
- a banned party sends first, then a trade blocked one, when the other isn't under the same sanction (see The partner can't trade);
- on a tie, the party with more unfinished trades sends first;
- on a tie, the party with fewer verified trades sends first;
- on a tie, the newer account sends first.

When both parties give, the next-step banner SHALL carry the suggestion while it shows Your turn, saying it is a suggestion that stops neither party. Once the partner has sent everything they give, whoever was suggested, the Your turn banner SHALL say that the partner sent everything and that it is the viewer's turn, and SHALL carry no suggestion. In every other in-progress state, the trade's clock SHALL carry it in one line. It SHALL say when the suggested party has already sent ("You did, so it's their turn"). While the partner is the suggested party and has not sent everything they give, the Your turn banner SHALL say that the partner sends first and SHALL NOT say that it is the viewer's turn; the Inbox row and the chat strip SHALL say the same (see Deal line wording in `web-chat`). The trade SHALL still count as waiting on the viewer in Needs you, so it isn't forgotten if the partner never sends. The suggestion SHALL NOT block either party.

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
- **THEN** My trades lists the trade under Needs you, and the conversation is listed and counted under Needs you, while its row and strip say "They send first" and "they send first"

#### Scenario: Trade blocked party
- **WHEN** staff trade block binary.bin while both parties of a running trade still owe, and the user has more unfinished trades
- **THEN** both pages have binary.bin sending first: binary.bin's banner reads "We suggested you send first", and the user's reads "Let binary.bin send first"

#### Scenario: Block lifted
- **WHEN** staff lift that block before either has sent
- **THEN** the suggestion follows the other rules again, and the user is suggested to send first

#### Scenario: The other party sent before the suggested one
- **WHEN** both parties give, the user was suggested to send first and still owes SeoAh 203Z #722, and everything binary.bin gives has verified
- **THEN** the user's banner reads "Your turn: send SeoAh 203Z #722 to binary.bin", then "binary.bin has sent everything, so it's your turn.", and nothing says it is a suggestion

### Requirement: Next-step deadline
From the `sm` breakpoint up, the card's deadline SHALL sit at its trailing edge as a label over a value, with a short note under it. Below it, the label, the value and the note SHALL follow one another on one line between the status chip and the title, at the size of the body text, wrapping only where they don't fit. It reads:
- while in progress, "Ends", the time left until the trade's expiry, and its date;
- for a different copy, "Decide", the time left until it counts as accepted, and its date;
- on an ended trade that can be rated, "Rate by <date>" until the viewer has rated, then the date until which the rating can change;
- otherwise, "Ended" and when the trade ended.

Past the expiry while the indexer is behind, it SHALL read "Paused" with the date it was due, never a negative count.

#### Scenario: Ends in
- **WHEN** a trade accepted on Oct 8 is open on Oct 17
- **THEN** the deadline reads "Ends", "in 5 days", "Oct 22"

#### Scenario: Expiry held
- **WHEN** a trade passed its 14 days on Oct 22 while the indexer is behind
- **THEN** the deadline reads "Ends", "Paused", "Was Oct 22"

#### Scenario: Copy deadline
- **WHEN** a pending copy counts as accepted in 2 days
- **THEN** the receiver's deadline reads "Decide", "2 days left" and its date

#### Scenario: On a phone
- **WHEN** a trade accepted on Oct 8 is open on Oct 17 at 390 px
- **THEN** one line under the status chip reads "Ends in 5 days · Oct 22", starting where the title starts, and nothing of the deadline stands under the buttons

### Requirement: Still on a want list
On the trade page, You get SHALL list each collection the viewer received in a verified leg that was, before the leg verified, and still is a hand-added entry on one of their want lists with the switch off. Each list SHALL have one box, which names the list once and holds a line for each such objekt, with its want count when above 1, and Remove, which reads "Remove all {count}" when the count is above 1 and names its objekt to assistive technology. Under its lines the box SHALL hold, once, Remove what I get in trades, with a line saying that it takes off this list what this trade delivered and does the same for later trades. When a line goes, keyboard focus SHALL move to the next Remove in its box, else to the heading of The exchange. Remove SHALL take the collection off, whatever its count. Remove what I get in trades SHALL turn the list's switch on and lower each collection the page lists for that list by the copies of it this trade has delivered to the viewer, taking it off at zero. While the switch stays on, repeating it SHALL lower nothing more. The message after each SHALL say whether the collection left the list or its count went down, and after Remove what I get in trades also that later trades will do this too. The partner SHALL never see the line.

#### Scenario: Offered after the trade
- **WHEN** the user received HaSeul 302Z in a verified leg, and it is on their want list "keepers", whose switch is off
- **THEN** You get has a box that says what is still on their want list "keepers", with HaSeul 302Z and its Remove, and Remove what I get in trades under it

#### Scenario: Remove
- **WHEN** the user activates Remove on that line
- **THEN** HaSeul 302Z leaves "keepers", the line goes, and the switch on "keepers" stays off

#### Scenario: Always remove
- **WHEN** the user activates Remove what I get in trades
- **THEN** HaSeul 302Z leaves "keepers" and the switch on "keepers" is on

#### Scenario: Always remove with two lines
- **WHEN** the user received HaSeul 302Z and HeeJin 301Z, both still on "keepers", and activates Remove what I get in trades in the box of "keepers"
- **THEN** both leave "keepers", both lines go, and the switch on "keepers" is on

#### Scenario: Added after the trade
- **WHEN** the user adds HaSeul 302Z to "keepers" a week after its leg was verified
- **THEN** the trade page shows no line for it

#### Scenario: Not yet verified
- **WHEN** the leg sending the user HaSeul 302Z is still waiting
- **THEN** You get shows no such line

#### Scenario: The partner's view
- **WHEN** the partner opens the same trade
- **THEN** their You give shows no such line

#### Scenario: Wanted three times
- **WHEN** the user received one HaSeul 302Z in a verified leg, and "keepers", whose switch is off, wants it 3 times
- **THEN** its line in the box of "keepers" reads HaSeul 302Z, wanted 3 times, and offers Remove all 3

#### Scenario: Remove with a count
- **WHEN** the user activates Remove all 3 on that line
- **THEN** HaSeul 302Z leaves "keepers" completely, and the switch stays off

#### Scenario: Always remove with a count
- **WHEN** the user instead activates Remove what I get in trades
- **THEN** "keepers" wants HaSeul 302Z 2 times, its switch is on, the line goes, and the message says the count went down

#### Scenario: Two copies delivered, one added since
- **WHEN** a trade delivered two copies of HaSeul 302Z, "keepers" wanted it 3 times then, and the user has raised it to 4 since
- **THEN** the line says it is wanted 4 times

#### Scenario: A copy verified at the same moment
- **WHEN** the user activates Remove what I get in trades while another copy in the same trade is being verified
- **THEN** both copies lower the count

#### Scenario: Always remove sent twice
- **WHEN** the same Remove what I get in trades request reaches the server twice
- **THEN** "keepers" wants HaSeul 302Z 2 times

#### Scenario: Three objekts on one list
- **WHEN** the user received HaSeul 302Z, HeeJin 301Z and Choerry 303Z, all still on "keepers"
- **THEN** You get shows one box for "keepers" with three lines, each with its Remove, and Remove what I get in trades once

#### Scenario: One objekt on two lists
- **WHEN** the user received HaSeul 302Z, which is still on "keepers" and on "someday"
- **THEN** You get shows a box for each list, each with HaSeul 302Z

#### Scenario: Read out
- **WHEN** a screen reader reaches the buttons of a box with two objekts
- **THEN** it reads "Remove HaSeul 302Z" and "Remove HeeJin 301Z", not "Remove" twice
