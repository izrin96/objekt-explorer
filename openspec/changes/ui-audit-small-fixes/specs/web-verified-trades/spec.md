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
- **THEN** My trades shows the trade as In progress, as it does any running trade, and the conversation is listed and counted under Needs you, while its row and strip say "They send first" and "they send first"

#### Scenario: Trade blocked party
- **WHEN** staff trade block binary.bin while both parties of a running trade still owe, and the user has more unfinished trades
- **THEN** both pages have binary.bin sending first: binary.bin's banner reads "We suggested you send first", and the user's reads "Let binary.bin send first"

#### Scenario: Block lifted
- **WHEN** staff lift that block before either has sent
- **THEN** the suggestion follows the other rules again, and the user is suggested to send first

#### Scenario: The other party sent before the suggested one
- **WHEN** both parties give, the user was suggested to send first and still owes SeoAh 203Z #722, and everything binary.bin gives has verified
- **THEN** the user's banner reads "Your turn: send SeoAh 203Z #722 to binary.bin", then "binary.bin has sent everything, so it's your turn.", and nothing says it is a suggestion
