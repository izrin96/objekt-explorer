# Spec Delta

## MODIFIED Requirements

### Requirement: Stalled trades
72 hours after accept, each party who still owes a transfer SHALL be reminded once. A trade SHALL offer Report a problem in any of these cases:
- it is still in progress 3 days after accept;
- it has failed;
- it was cancelled and carries a top-up (see Report a cancelled money trade).

Report a problem files a report against the other party, with the trade attached.

#### Scenario: Reminder
- **WHEN** 72 hours pass after accept and the user's leg is still waiting
- **THEN** the user gets one reminder notification for that trade

#### Scenario: Report after a week
- **WHEN** a trade is still in progress 3 days after accept
- **THEN** its page offers Report a problem, which opens the report dialog with the trade attached

#### Scenario: Cancelled with no money
- **WHEN** a trade with no top-up is cancelled
- **THEN** its page offers no Report a problem, and a request to report it with the trade attached is refused

### Requirement: What an agreed cancel counts as
A trade cancelled by agreement SHALL count as cancelled everywhere: toward neither party's verified nor unfinished trades, with no feedback, and with Report a problem only when it carries a top-up (see Report a cancelled money trade). Legs that verified SHALL keep their transfers on the page and in the Timeline. Waiting legs, and any wrong copy still pending on them, SHALL close without being accepted. Returning what was sent SHALL be left to the two parties.

#### Scenario: Nobody at fault
- **WHEN** T-516 is cancelled by agreement after the user's 6 legs verified
- **THEN** neither party's verified or unfinished count changes, and neither page offers rating controls

#### Scenario: Sent objekts on record
- **WHEN** the user opens T-516 after the agreed cancel
- **THEN** the six verified transfers still show with their hashes in the exchange and the Timeline, and none of the other legs is reserved

#### Scenario: Agreed, with money
- **WHEN** binary.bin was to pay the user $40.00 in T-516, the user's 6 legs verified, and both agreed to cancel
- **THEN** both pages offer Report a problem for 14 days, and still no rating controls

## ADDED Requirements

### Requirement: Report a cancelled money trade
For 14 days after a trade with a top-up is cancelled, for any reason, both parties SHALL be able to use Report a problem from its status card and its actions menu, with the trade attached. While they can, the card SHALL say that anything already paid or sent is to be settled in chat, and until which date a problem can be reported. After that neither SHALL show, and a request to report it with the trade attached SHALL be refused.

#### Scenario: The seller cancels after the buyer paid
- **WHEN** the user was to pay binary.bin $40.00 for SeoAh 203Z #722, and binary.bin cancelled the trade yesterday, on Dec 25
- **THEN** the user's grey card reads "Trade cancelled" with "binary.bin cancelled this trade.", says a problem can be reported until Jan 8, and offers Report a problem beside Make a new offer

#### Scenario: Nothing was sent for 14 days
- **WHEN** a trade with a top-up expires with no verified transfer
- **THEN** both parties' cancelled card offers Report a problem

#### Scenario: The payee's side
- **WHEN** binary.bin, who was to be paid, opens the same cancelled trade
- **THEN** their card and menu offer Report a problem too

#### Scenario: Window over
- **WHEN** the user opens a money trade that was cancelled 15 days ago
- **THEN** neither the card nor the menu offers Report a problem, the card names no report date, and a request to report it with the trade attached is refused

#### Scenario: Reported once already
- **WHEN** the user already reported binary.bin less than 24 hours ago
- **THEN** the report is refused with the usual limit message

### Requirement: Money warning before a cancel
In a trade with a top-up, the dialogs that end it as cancelled, Cancel trade and Accept on a cancel request, SHALL say what to do about money first: the payer, to settle with the payee what they already paid; the payee, to return what they were already paid. Both SHALL name the amount and say that the trade can be reported for 14 days after it is cancelled. The warning SHALL not stop the cancel.

#### Scenario: The payee cancels
- **WHEN** the user is to be paid $40.00 by binary.bin and chooses Cancel trade
- **THEN** the dialog says to return the $40.00 first if binary.bin already paid it, and that the trade can be reported for 14 days, and Cancel trade still works

#### Scenario: The payer accepts a cancel request
- **WHEN** binary.bin, who is to be paid, asked to cancel, and the user presses Accept
- **THEN** the dialog tells the user to settle the $40.00 with binary.bin first if they already paid it

#### Scenario: No money
- **WHEN** a trade with no top-up is cancelled
- **THEN** both dialogs read as before

### Requirement: Fault in a failed money trade
This narrows Feedback and Reputation. When a trade with a top-up fails and only the payee still owed a transfer, the site can't tell whether they were paid, so neither party SHALL be at fault: the trade SHALL count toward nobody's unfinished trades, and both parties SHALL be able to rate the other for 14 days after it ended. Neither rating control SHALL say that the other didn't send their part. When only the payer still owed a transfer, or both did, Feedback and Reputation apply unchanged.

#### Scenario: The buyer never paid
- **WHEN** the user sold 6 objekts to binary.bin for $60.00, sent 4, was never paid and stopped, and the trade fails after 14 days
- **THEN** neither unfinished count changes, and both trade pages offer "Rate your trade with …" and Report a problem

#### Scenario: The seller was paid and stopped
- **WHEN** binary.bin paid the $60.00, and the user still sent only 4 of the 6 objekts
- **THEN** the same happens, since the site can't tell the two apart: binary.bin can rate the user Negative and report the trade

#### Scenario: The payer owes objekts
- **WHEN** the user owes binary.bin an objekt and $5.00, binary.bin has sent everything, and the trade fails because the user never sent the objekt
- **THEN** the user's unfinished count goes up by one, and only binary.bin can rate

#### Scenario: Both still owed
- **WHEN** a trade with a top-up fails while both parties still owed a transfer
- **THEN** neither unfinished count changes, and neither page offers rating controls

#### Scenario: No money
- **WHEN** a trade with no top-up fails because binary.bin never sent their part
- **THEN** binary.bin's unfinished count goes up by one, and only the user can rate

#### Scenario: Rating from Messages
- **WHEN** a sale failed with only the payee owing, and its seller opens the conversation without having rated
- **THEN** the conversation offers to rate the trade, as it does for a trade the user can rate
