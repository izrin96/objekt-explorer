# Spec Delta

## ADDED Requirements

### Requirement: The partner can't trade
This narrows Next-step banner, Next-step states, Tone of the next-step card and Where to send on your turn. While a trade is in progress, the viewer's step is Your turn, and the partner is under an active ban or trade block, is the one who sends first (see Who sends first) and still owes an objekt, the banner SHALL NOT tell the viewer to send. It SHALL say that the partner's account can't trade right now, and SHALL NOT name the sanction, its reason or its end. Once everything the partner gives has verified, or the sanction ends, the banner SHALL show Your turn as usual.

#### Scenario: Trade blocked partner
- **WHEN** binary.bin is trade blocked, both still owe, and the user owes SeoAh 203Z #722
- **THEN** the indigo card has the chip "In progress · they send first", the title "Let binary.bin send first", and the body "Their account can't trade right now. Send only after theirs is verified.", still shows "Send to binary.bin in Cosmo", and offers Cancel trade while the user can cancel

#### Scenario: Banned partner, nothing verified
- **WHEN** binary.bin is banned, both still owe, and no leg has verified
- **THEN** the amber card has the chip "In progress · don't send", the title "Don't send to binary.bin", and the body "Their account can't trade right now. You can cancel this trade.", offers Cancel trade, and shows no "Send to"

#### Scenario: Banned partner, something verified
- **WHEN** binary.bin is banned, one of the user's two objekts has verified, and binary.bin still owes theirs
- **THEN** the body reads "Their account can't trade right now. If their part doesn't arrive, the trade ends by itself on Jan 9.", and the card offers no Cancel trade

#### Scenario: Partner has sent everything
- **WHEN** binary.bin is banned or trade blocked, everything they give has verified, and the user still owes an objekt in a trade with no top-up
- **THEN** the banner reads "Your turn: send …" as for any partner

#### Scenario: Banned partner still sends
- **WHEN** a banned binary.bin sends the objekt they owe in Cosmo
- **THEN** its leg verifies as usual, and the user's banner turns to Your turn

#### Scenario: The viewer's objekt left their wallet
- **WHEN** binary.bin is banned or trade blocked, both still owe, and the user's SeoAh 203Z #722 has left their wallet
- **THEN** the note under the body reads "Your SeoAh 203Z #722 left your wallet. Bring it back by Jan 2, 01:16, or the trade ends.", with no word about sending it

#### Scenario: Both are trade blocked
- **WHEN** both parties are trade blocked and still owe, and the user has more unfinished trades
- **THEN** the user's banner reads "Your turn: send …", as for any party who sends first, and binary.bin's reads "Let {user} send first"

#### Scenario: Another step comes first
- **WHEN** binary.bin is banned, and a cancel request is open or a different copy waits on the user
- **THEN** the banner shows that step, as for any partner

#### Scenario: Only a block between the two
- **WHEN** the user blocked binary.bin, who is under no sanction
- **THEN** the banner is unchanged

### Requirement: The exchange with a banned partner
This narrows You give and You get and Show what needs you. While both parties give and the partner is banned and still owes an objekt, the objekts the viewer could send SHALL group under "Don't send these" in place of "Send these", each with the Waiting mark, SHALL NOT count under the exchange's Needs you filter, and SHALL NOT be counted by the status card's "Show the N that need you".

#### Scenario: Two objekts owed
- **WHEN** the banner reads "Don't send to binary.bin" and the user owes two objekts
- **THEN** You give shows both under one "Don't send these" group, You get reads "Waiting for them", and the card offers no "Show the 2 that need you"

#### Scenario: Selected objekt
- **WHEN** the user picks one of those two
- **THEN** its line on what happens next reads "Their account can't trade right now.", not that they should send it; when the objekt has also left the user's wallet, that warning comes first and the line follows it

#### Scenario: A copy to decide first
- **WHEN** a different copy from the banned binary.bin waits on the user, who also owes two objekts
- **THEN** the banner shows the decision, "Decide on these" counts under Needs you, and the two objekts stay under "Don't send these"

#### Scenario: Trade blocked partner
- **WHEN** the banner reads "Let binary.bin send first"
- **THEN** You give keeps Send these and You get reads "Waiting for them", as for any partner who sends first

### Requirement: Payment with a banned partner
This narrows Payment line on the next step. With a banned partner, no line SHALL tell the viewer to agree on payment. A viewer who pays SHALL be told, on Your turn and Their turn, not to pay if they haven't yet. A viewer who is paid SHALL see no payment line while the partner owes an objekt; when the partner owes none, Your turn SHALL say that the account can't trade right now, and to send only if the money has already come. A trade block changes no payment line.

#### Scenario: Buying from a banned account
- **WHEN** the user bought an objekt for $10.00 from binary.bin, who was then banned and has not sent it
- **THEN** the banner reads "Waiting for binary.bin to send their part", then "If you haven't paid $10.00 yet, don't. You pay outside the site, and we can't see payments."

#### Scenario: Selling to a banned account
- **WHEN** the user sold SeoAh 203Z #722 for $10.00 to binary.bin, who was then banned
- **THEN** the title stays "Your turn: send SeoAh 203Z #722 to binary.bin", and the payment line reads "binary.bin's account can't trade right now. Send only if they have already paid you $10.00. We can't see payments."

#### Scenario: Buying from a trade blocked account
- **WHEN** binary.bin is trade blocked instead
- **THEN** the line to agree when to pay $10.00 shows as usual

### Requirement: Reminders while a party can't trade
This narrows Stalled trades. The 72-hour reminder SHALL NOT go to a banned party, nor to a party whose partner is banned and either still owes an objekt or pays the top-up. It SHALL be held as while it is nobody's turn. A trade blocked party SHALL be reminded as any party who sends first.

#### Scenario: Trade blocked partner
- **WHEN** 72 hours pass after accept, both still owe, and binary.bin is trade blocked
- **THEN** binary.bin gets the reminder, and the user gets none

#### Scenario: Banned partner
- **WHEN** 72 hours pass after accept, both still owe, and binary.bin is banned
- **THEN** nobody is reminded

#### Scenario: Banned partner has sent
- **WHEN** 72 hours pass after accept in a trade with no top-up, binary.bin is banned and has sent everything, and the user still owes an objekt they can send
- **THEN** the user gets the reminder

#### Scenario: Sold to a banned account
- **WHEN** 72 hours pass after accept, and the user has not sent an objekt they sold for money to binary.bin, who is banned
- **THEN** nobody is reminded

#### Scenario: Ban lifted
- **WHEN** the ban ends while the reminder is held and both still owe
- **THEN** the party suggested to send first gets it

## MODIFIED Requirements

### Requirement: Who sends first
The trade page SHALL suggest which party sends first, the same way to both. When only one party gives objekts (a cash buy or sale), that party is suggested. Otherwise:
- a banned party sends first, then a trade blocked one, when the other isn't under the same sanction (see The partner can't trade);
- on a tie, the party with more unfinished trades sends first;
- on a tie, the party with fewer verified trades sends first;
- on a tie, the newer account sends first.

When both parties give, the next-step banner SHALL carry the suggestion while it shows Your turn, saying it is a suggestion that stops neither party. In every other in-progress state, the trade's clock SHALL carry it in one line. It SHALL say when the suggested party has already sent ("You did, so it's their turn"). While the partner is the suggested party and has not sent everything they give, the Your turn banner SHALL say that the partner sends first and SHALL NOT say that it is the viewer's turn; the Inbox row and the chat strip SHALL say the same (see Deal line wording in `web-chat`). The trade SHALL still count as waiting on the viewer in Needs you, so it isn't forgotten if the partner never sends. The suggestion SHALL NOT block either party.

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
- **THEN** My trades shows the trade as In progress, as it does any running trade, and the conversation is listed and counted under Needs you, while its row and strip say "They send first" and "they send first"

#### Scenario: Trade blocked party
- **WHEN** staff trade block binary.bin while both parties of a running trade still owe, and the user has more unfinished trades
- **THEN** both pages have binary.bin sending first: binary.bin's banner reads "We suggested you send first", and the user's reads "Let binary.bin send first"

#### Scenario: Block lifted
- **WHEN** staff lift that block before either has sent
- **THEN** the suggestion follows the other rules again, and the user is suggested to send first
