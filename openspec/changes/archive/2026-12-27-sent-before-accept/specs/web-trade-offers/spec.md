# Spec Delta

## ADDED Requirements

### Requirement: Ask before ending an offer with a sent objekt
When an open offer holds an objekt marked as already sent, Decline and Withdraw SHALL first open a dialog. It SHALL name the objekt, or the number of them, say who sent it, and say that ending the offer doesn't return it and that a return is settled in chat. Its actions SHALL be Keep offer, and Decline anyway or Withdraw anyway. Only the second starts the 5-second hold (see Offer lifecycle). Without such an objekt, both SHALL work as before.

#### Scenario: Decline what the partner sent
- **WHEN** mina sent the user SeoAh 203Z #722 while their offer was open, and the user presses Decline
- **THEN** a dialog titled "SeoAh 203Z #722 was already sent" reads "mina sent it to you. Declining doesn't send it back: settle any return in chat."

#### Scenario: Withdraw what the user sent
- **WHEN** the user sent mina #722 from their own open offer, and presses Withdraw
- **THEN** the dialog reads "You sent it to mina. Withdrawing doesn't bring it back: settle any return in chat."

#### Scenario: Both sent
- **WHEN** the user sent 2 of the offer's objekts, mina sent 1, and the user presses Decline
- **THEN** the dialog is titled "3 objekts were already sent" and says that the user sent 2 and mina sent 1

#### Scenario: Keep offer
- **WHEN** the user chooses Keep offer, or closes the dialog
- **THEN** nothing is sent, the offer stays open, and focus returns to the button that opened the dialog

#### Scenario: Decline anyway
- **WHEN** the user chooses Decline anyway
- **THEN** the dialog closes, the card shows "Declining…" with Undo in focus, and the offer is declined after 5 seconds

#### Scenario: Marked while the dialog is closed
- **WHEN** the user presses Decline before the transfer has been recorded
- **THEN** no dialog shows, and the decline is held for 5 seconds as before

### Requirement: Ended offer with a sent objekt
The card of an offer that ended without a trade and holds an objekt marked as already sent SHALL say so, to both parties: that the objekt, or how many, was sent before the offer ended, that it isn't returned automatically, and that a return is settled in chat. This SHALL hold for a declined, withdrawn, countered, cancelled or expired offer.

#### Scenario: Expired
- **WHEN** an offer expires after mina sent SeoAh 203Z #722
- **THEN** both people's cards read "SeoAh 203Z #722 was sent before this offer ended. It isn't returned automatically: settle any return in chat."

#### Scenario: Cancelled
- **WHEN** an offer in which 2 objekts were sent is cancelled because an objekt left its wallet
- **THEN** the card shows that reason, and says that 2 objekts were sent before the offer ended

#### Scenario: Accepted
- **WHEN** an offer with a sent objekt is accepted
- **THEN** its card shows no such line, since the trade records the transfer

### Requirement: Keeping an objekt that was already sent
An offer that counters or replaces the open offer SHALL be allowed to keep, from the same giver, a specific objekt that this giver has sent to the other party since the open offer was sent, as long as the receiver still holds it. The objekt SHALL be marked as sent on the new offer from the start, with the time of that transfer, and SHALL no longer be marked on the older one. An objekt whose transfer already verified a trade SHALL be refused as before. Every other rule for what an offer may give and ask for SHALL apply as before.

#### Scenario: Counter keeps it
- **WHEN** mina offers SeoAh 203Z #722 for #80 and sends #722 at once, and the user counters with #722 for #81
- **THEN** the counter is sent, #722 is marked as already sent on it, and the older offer no longer marks it

#### Scenario: Sent a moment ago
- **WHEN** the user counters after the transfer was recorded but before the card marked it
- **THEN** the counter is sent, with #722 marked as already sent

#### Scenario: A second counter
- **WHEN** mina counters that counter and keeps #722
- **THEN** #722 is still marked as already sent, with the time it was first sent

#### Scenario: Counter leaves it out
- **WHEN** the user's counter doesn't hold #722
- **THEN** the older offer, now Countered, keeps the mark and says that #722 was sent before it ended

#### Scenario: Sender replaces their own offer
- **WHEN** mina, who already sent #722, sends another offer that still gives #722 while the first is open
- **THEN** the new offer is sent with #722 marked as already sent

#### Scenario: Replacing an offer the partner already sent for
- **WHEN** the user, who asked mina for #80 from their list and received it, sends another offer that asks for #80 while the first is open
- **THEN** it is refused as not listed, since #80 left mina's list when it was sent

#### Scenario: Named as another collection
- **WHEN** mina already sent SeoAh 203Z #722, and a request made outside the app replaces the offer giving that same objekt as another collection
- **THEN** it is refused for that objekt, and the open offer stays as it was

#### Scenario: No open offer
- **WHEN** the offer was declined, and mina makes a new offer giving #722, which the user still holds
- **THEN** it is refused, since mina no longer holds #722

#### Scenario: The open offer ends meanwhile
- **WHEN** the open offer ends between the user's check and the moment their offer is stored
- **THEN** the offer is refused, and nothing is stored

## MODIFIED Requirements

### Requirement: Objekts sent before the accept
When a specific objekt of an open offer has moved from its giver to the other party since the offer was sent, the offer card SHALL mark that objekt as already sent, for both parties. The mark SHALL stay as it was when the offer ends without a trade, and SHALL not show once the offer is accepted. The mark SHALL appear within 3 minutes of the indexer recording the transfer, without a reload, and go away the same way if the objekt goes back to its giver while the offer is open. Any-copy items are never marked.

#### Scenario: One side sent
- **WHEN** only the sender has sent their objekt
- **THEN** within 3 minutes the card marks that objekt as sent, for both parties

#### Scenario: Sent back
- **WHEN** the sender's objekt was marked as sent, and the recipient sends it back to the sender
- **THEN** within 3 minutes the mark goes away, and the offer stays open

#### Scenario: Any-copy item
- **WHEN** an offer asks for any copy of Nien 205Z, and the recipient has sent one copy
- **THEN** the any-copy item is not marked

#### Scenario: Sent before the offer
- **WHEN** the giver sent the objekt to the other party before the offer was made
- **THEN** it is not marked as sent

#### Scenario: Offer ended
- **WHEN** mina's SeoAh 203Z #722 was marked as sent, and the offer then expires
- **THEN** the card still marks #722 as sent, for both parties

#### Scenario: Returned after the end
- **WHEN** the offer has ended, and the recipient sends #722 back to mina
- **THEN** the mark stays, since it says what had happened when the offer ended

### Requirement: Checks before sending
Before an offer is sent, each specific objekt SHALL be checked against current on-chain ownership:
- each one must be owned by an address linked to the side that gives it;
- each one must be transferable;
- none may be in an accepted trade that is still in progress.

An objekt that the offer keeps from the one it takes over from, and that was already sent, SHALL pass these checks (see Keeping an objekt that was already sent).

An offer that fails any of these checks SHALL be refused, naming the objekt. An objekt that is already in another of the user's own open offers SHALL show a warning naming that offer, and SHALL still be sendable. An open offer between two other members SHALL show nothing: no one learns what other members are offering.

#### Scenario: Not transferable
- **WHEN** the user adds Kaede Divine01 322Z #14, which is not transferable
- **THEN** the builder marks it "Not transferable" and it can't be added

#### Scenario: Already offered elsewhere
- **WHEN** the user adds JiWoo Cream01 108Z #88, which is in their own open offer O-874
- **THEN** the builder shows "Also in your open offer O-874" and the offer can still be sent

#### Scenario: In someone else's offer
- **WHEN** the user adds HeeJin A2 201Z #290, which is in open offer O-171 between two other members
- **THEN** the builder shows no warning about it, and the offer can still be sent

#### Scenario: Reserved
- **WHEN** the user adds an objekt that is part of an accepted trade in progress
- **THEN** the offer is refused for that objekt

#### Scenario: Promised to a trade asking for any copy
- **WHEN** the user holds JiWoo D333Z #76 and #80, an accepted trade in progress asks them for any copy of D333Z, and they add both to an offer
- **THEN** the offer is refused naming #80, the last added, as already promised to a trade in progress; with #80 taken out, #76 can be sent
