# Spec Delta

## ADDED Requirements

### Requirement: Offers an accept would cancel
While an offer card shows Accept, it SHALL say above its actions which of the viewer's other open offers accepting would cancel, naming the other person of each:
- one: "Accepting also cancels your offer with {name}."
- two: "Accepting also cancels your offers with {a} and {b}."
- three or more: the two newest named, the rest counted, "{a}, {b} and {count} more".

Each name SHALL link to that conversation, and the count to My trades. Accept SHALL work as without the line.

#### Scenario: One other offer
- **WHEN** rin.trades's offer asks mina for Lynn 312Z #301, and jinsoul.blue's open offer to mina asks for #301 too
- **THEN** mina's card for rin.trades's offer reads "Accepting also cancels your offer with jinsoul.blue.", and jinsoul.blue links to their conversation

#### Scenario: An offer the viewer sent
- **WHEN** mina's own open offer to jinsoul.blue gives #301, and rin.trades's offer asks mina for #301
- **THEN** mina's card for rin.trades's offer says that accepting also cancels the offer with jinsoul.blue

#### Scenario: Five other offers
- **WHEN** #301 is in five other open offers of mina's, the newest with jinsoul.blue and then with haseul.k
- **THEN** the card reads "Accepting also cancels your offers with jinsoul.blue, haseul.k and 3 more.", and "3 more" links to My trades

#### Scenario: Accepting anyway
- **WHEN** mina presses Accept under the line, on an offer that opens no dialog
- **THEN** the offer is accepted on that one press, and the offers named are cancelled

#### Scenario: Nothing to cancel
- **WHEN** no other open offer of mina's holds an objekt of rin.trades's offer
- **THEN** the card has no such line

#### Scenario: The sender's card
- **WHEN** rin.trades looks at the same offer, which has no Accept for them
- **THEN** their card has no such line

### Requirement: Which offers the accept line counts
The line SHALL count exactly the viewer's open offers that the accept would cancel: sent or received, not expired, and holding a specific objekt that the accepted offer also holds. It SHALL not count offers for another copy or for any serial. When the accept would cancel offers between the other person and someone else, the line SHALL not say so or hint at it.

#### Scenario: A second copy
- **WHEN** rin.trades asks mina for Lynn 312Z #301, and jinsoul.blue's open offer asks mina for Lynn 312Z #415
- **THEN** the card has no line about jinsoul.blue, and that offer stays open after the accept

#### Scenario: Any serial
- **WHEN** rin.trades asks mina for #301, and jinsoul.blue's open offer asks mina for Lynn 312Z with any serial
- **THEN** the card has no line about jinsoul.blue, and that offer stays open after the accept

#### Scenario: This offer asks for any serial
- **WHEN** rin.trades's offer asks mina for Lynn 312Z with any serial, and jinsoul.blue's open offer asks mina for #301
- **THEN** the card has no line about jinsoul.blue, since the accept cancels nothing

#### Scenario: The other person's offers
- **WHEN** rin.trades's offer gives mina HeeJin 101Z #80, and #80 is also in an open offer between rin.trades and jinsoul.blue
- **THEN** mina's card says nothing about it

#### Scenario: An objekt that was sent early
- **WHEN** rin.trades already sent mina #80 from this offer, and mina has put #80 in an open offer to jinsoul.blue
- **THEN** mina's card says that accepting also cancels the offer with jinsoul.blue

#### Scenario: An expired offer
- **WHEN** the only other offer with #301 expired an hour ago
- **THEN** the card has no such line

### Requirement: The accept line in the accept dialogs
When Accept opens a dialog first (see Confirm a lopsided accept, and Confirm an accept that brings nothing), the dialog SHALL carry the same sentence, without links.

#### Scenario: Lopsided offer
- **WHEN** rin.trades offers mina 17 objekts for #301, #301 is also in jinsoul.blue's open offer, and mina presses Accept
- **THEN** the dialog names the counts as before and also reads "Accepting also cancels your offer with jinsoul.blue."

### Requirement: The accept line follows the viewer's offers
The line SHALL be read again each time the card opens and whenever one of the viewer's offers changes, without a reload. While it has not been read, or when it can't be read, the card SHALL show no line and no error, and Accept SHALL work.

#### Scenario: The other offer ends
- **WHEN** the card names jinsoul.blue, and jinsoul.blue withdraws their offer while mina is looking
- **THEN** the line goes away without a reload

#### Scenario: A new offer in another chat
- **WHEN** mina opens rin.trades's chat, then sends jinsoul.blue an offer with #301, and goes back to rin.trades's chat
- **THEN** the card names jinsoul.blue

#### Scenario: The read fails
- **WHEN** the read for the line fails
- **THEN** the card looks as it does today, and pressing Accept accepts the offer
