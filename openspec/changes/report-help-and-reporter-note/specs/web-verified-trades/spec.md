## ADDED Requirements

### Requirement: Get help
While a trade is in progress or has failed, either party SHALL be able to choose Get help from its actions menu, from the moment the trade is accepted. It SHALL open a dialog that says the request goes to the site's staff and not to the other party, asks what happened (required) and offers "Share this conversation with moderators", on by default. Sending it files a help request (see Help requests in `web-moderation`) and confirms that staff will reply in the bell.

#### Scenario: Locked trade in its first hour
- **WHEN** one leg of a trade accepted 10 minutes ago has verified and the user opens the actions menu
- **THEN** Cancel trade shows disabled with its locked note, and Get help can be used

#### Scenario: Sent
- **WHEN** the user writes "I accepted the wrong offer, we agreed on 1 objekt" and sends
- **THEN** the dialog closes with a note that staff will reply in the bell, and the other party is not notified

#### Scenario: Already asked
- **WHEN** the user opens Get help on a trade where their earlier help request is still open
- **THEN** the dialog says a request on this trade is already open and offers nothing to send

## MODIFIED Requirements

### Requirement: Trade actions menu
The Trading with card's menu, and on phones the bottom bar's, SHALL hold Report a problem, Get help, and, while the trade is in progress, Cancel trade. While Cancel trade can't be used, the menu SHALL also hold Ask to cancel (see Ask to cancel), unless a request is open: the status card then carries it. An action that can't be used yet SHALL show disabled with its reason:
- Report a problem, with the date it opens;
- Cancel trade, with "Cancelling is locked after the first verified transfer", or, while the indexer is behind, its refusal;
- Ask to cancel, after a decline, with the time it opens again.

A disabled action SHALL stay reachable by keyboard with its reason read out. With no action left, the menu SHALL not show.

#### Scenario: Cancel locked
- **WHEN** one leg has verified and the user opens the menu
- **THEN** Cancel trade shows disabled with "Cancelling is locked after the first verified transfer", followed by Ask to cancel

#### Scenario: Request open
- **WHEN** either party has asked to cancel and the user opens the menu
- **THEN** the menu holds no Ask to cancel, and the status card shows the request

#### Scenario: Report not open yet
- **WHEN** a trade accepted on Oct 10 is still in progress on Oct 12
- **THEN** Report a problem shows disabled with "Opens on Oct 13", and Get help can be used

#### Scenario: Cancel while the indexer is behind
- **WHEN** no leg has verified and the indexer is behind
- **THEN** Cancel trade shows disabled with "We can't see the latest transfers yet. Try again in a few minutes."

#### Scenario: Completed trade
- **WHEN** the user opens a completed trade
- **THEN** no actions menu shows

### Requirement: Stalled trades
72 hours after accept, each party whose turn it is SHALL be reminded, once per trade. It is a party's turn while the trade page's next step for them is Your turn (see Next-step states), unless both parties give, the partner is suggested to send first, and the partner has not sent everything they give (see Who sends first). While it is nobody's turn, the reminder SHALL be held, and SHALL go out once it is somebody's. A party skipped when the trade's reminder goes out SHALL NOT be reminded later.

A trade SHALL offer Report a problem in any of these cases:
- it is still in progress 3 days after accept;
- it has failed;
- it was cancelled and carries a top-up (see Report a cancelled money trade).

Report a problem files a report against the other party, with the trade attached.

#### Scenario: Reminder
- **WHEN** 72 hours pass after accept, only the user gives objekts, and their leg is still waiting
- **THEN** the user gets one reminder notification for that trade

#### Scenario: Report after a week
- **WHEN** a trade is still in progress 3 days after accept
- **THEN** its page offers Report a problem, which opens the report dialog with the trade attached

#### Scenario: Not yet
- **WHEN** a trade accepted 2 days ago is still in progress
- **THEN** Report a problem shows disabled with the date it opens, and Get help can be used

#### Scenario: Cancelled with no money
- **WHEN** a trade with no top-up is cancelled
- **THEN** its page offers no Report a problem, and a request to report it with the trade attached is refused

#### Scenario: Both still owe
- **WHEN** 72 hours pass after accept, neither party has sent, and binary.bin was suggested to send first
- **THEN** binary.bin gets the reminder, and the user gets none

#### Scenario: Suggested party has sent
- **WHEN** 72 hours pass after accept, binary.bin was suggested first and has sent everything, and the user still owes an objekt they can send
- **THEN** the user gets the reminder

#### Scenario: Different copy waits on the partner
- **WHEN** 72 hours pass after accept, and the user's only waiting leg holds a different copy that binary.bin has not decided on
- **THEN** nobody is reminded, and once binary.bin declines it, the user gets the reminder

#### Scenario: Cancel request open
- **WHEN** 72 hours pass after accept while a request to cancel is unanswered
- **THEN** nobody is reminded, and once it is declined or withdrawn, whoever's turn it is to send gets the reminder

#### Scenario: Objekt can't be sent
- **WHEN** 72 hours pass after accept, and the only objekt still owed can't be transferred
- **THEN** nobody is reminded until it can be

### Requirement: Next-step states
While a trade is in progress, the banner SHALL show the first state that applies:
1. The partner asked to cancel: the viewer must answer.
2. The viewer asked to cancel, awaiting the partner.
3. A different copy the viewer received and must decide on.
4. Your turn: the viewer owes a transfer they can send.
5. Stuck: an objekt the viewer owes can't be sent.
6. A different copy the viewer sent, awaiting the partner.
7. Their turn.

An ended trade SHALL show completed, failed or cancelled.

#### Scenario: They asked to cancel
- **WHEN** binary.bin asked to cancel, and the user still owes a leg
- **THEN** the amber banner reads "binary.bin asked to cancel this trade", says objekts already sent are not returned automatically, and offers Decline and Accept, Accept asking for confirmation first

#### Scenario: You asked to cancel
- **WHEN** the user asked to cancel, and binary.bin hasn't answered
- **THEN** the amber banner reads "You asked binary.bin to cancel this trade", says the trade carries on until they answer, and offers Withdraw

#### Scenario: Cancelled by agreement
- **WHEN** the user opens a trade cancelled by agreement
- **THEN** the grey banner reads "Trade cancelled" and "You and binary.bin agreed to cancel this trade.", with Make a new offer

#### Scenario: Your turn, suggested first
- **WHEN** neither party has sent, and the user was suggested to send SeoAh 203Z #722 first
- **THEN** the card reads "Your turn: send SeoAh 203Z #722 to binary.bin", then "We suggested you send first. It's a suggestion: nothing stops either of you.", shows "Send to binary.bin in Cosmo", and offers Cancel trade

#### Scenario: Their turn
- **WHEN** every leg the user gives is verified, and binary.bin's leg is waiting
- **THEN** the banner reads "Waiting for binary.bin to send their part" and "Nothing to do on your side."

#### Scenario: Their turn after a week
- **WHEN** the same trade is still in progress 3 days after accept
- **THEN** the banner also offers Report a problem

#### Scenario: Different copy, you decide
- **WHEN** binary.bin sent #1188 for a leg asking for #722, and the copy is pending
- **THEN** the amber banner reads "binary.bin sent #1188, this trade asks for #722", shows the asked and sent copies side by side and when it counts as accepted, and offers Decline and Accept #1188, Accept asking for confirmation first

#### Scenario: A decision outranks your turn
- **WHEN** the user still owes a leg, and a different copy for a leg they receive is pending
- **THEN** the banner shows the decision, and once it is made, shows Your turn

#### Scenario: Different copy, they decide
- **WHEN** the user's only waiting leg holds a pending copy they sent
- **THEN** the amber banner reads "You sent #1188, this trade asks for #722", says binary.bin can accept it or the user can send #722, and when it counts as accepted, with no action

#### Scenario: Stuck
- **WHEN** binary.bin's leg verified, and the only objekt the user owes reads as non-transferable
- **THEN** the amber banner says the objekt can't be sent right now, and that the trade waits and ends as failed at its expiry if it still hasn't arrived

#### Scenario: Stuck beside a sendable leg
- **WHEN** the user owes two legs, one stuck and one they can send
- **THEN** the banner shows Your turn for the sendable one, with a warning line that the other can't be sent right now

#### Scenario: Completed
- **WHEN** the user opens a completed trade they can still rate
- **THEN** the green banner reads "Trade complete. How did it go?" with the rating controls

#### Scenario: Failed, delivered
- **WHEN** the user's leg verified, and the trade failed because binary.bin never sent theirs
- **THEN** the red banner reads "Trade failed" with the failed reason, the rating controls, and Report a problem

#### Scenario: Failed, not delivered
- **WHEN** binary.bin opens that same failed trade
- **THEN** their banner shows the failed reason and Report a problem, and no rating controls

#### Scenario: Cancelled by the partner
- **WHEN** binary.bin cancelled the trade
- **THEN** the grey banner reads "Trade cancelled" and "binary.bin cancelled this trade.", with Make a new offer

### Requirement: Trade timeline
The side panel SHALL hold one Timeline for every trade state, in time order: Proposed, Accepted, the verified transfers, each different copy's arrival and deadline, and each cancel request with how it was answered or withdrawn. Transfers by one party verified on the same day SHALL fold into one row ("You sent 14 of 18", "binary.bin sent 7 of 22") that opens to each transfer with its objekt, serial and hash; a day with a single transfer from that party shows it as its own row with its hash. While in progress it adds the reminder, Report a problem opening, Today, the expiry (saying how it would end) and rating, undated. Once ended it adds how it ended and when rating closes. Past rows are done, Today indigo, later rows hollow.

#### Scenario: Mid-trade
- **WHEN** a trade accepted 2 days ago has one verified transfer, by the user
- **THEN** the Timeline lists Accepted, "You sent …" with its hash, Today, the reminder, Report a problem opens, the expiry and Rate the trade, past rows done, Today indigo and later rows hollow

#### Scenario: Many transfers in a day
- **WHEN** the user's 14 transfers verified on Oct 25
- **THEN** the Timeline shows one row "You sent 14 of 18" dated Oct 25, which opens to the 14 transfers, each with its serial and hash

#### Scenario: Expiry would fail
- **WHEN** one leg has verified, or a different copy is held
- **THEN** the expiry row reads "Ends as failed if still unfinished"

#### Scenario: Expiry would cancel
- **WHEN** no leg has verified and no different copy is held
- **THEN** the expiry row reads "Ends as cancelled if still unfinished"

#### Scenario: Completed
- **WHEN** the user opens a completed trade
- **THEN** the Timeline lists Proposed, Accepted, the transfers by day with their hashes, and Completed with its date

#### Scenario: Cancelled by agreement
- **WHEN** the user opens a trade binary.bin asked to cancel on Oct 30 at 11:22 and the user accepted at 11:27
- **THEN** the Timeline lists the verified transfers, "binary.bin asked to cancel" at 11:22, and "Cancelled by agreement" at 11:27

#### Scenario: Request the trade outlived
- **WHEN** binary.bin asked to cancel, and the last leg verified before the user answered
- **THEN** the Timeline shows "binary.bin asked to cancel" with "No answer before the trade ended", and Completed

#### Scenario: Paused expiry
- **WHEN** the expiry has passed while the indexer is behind
- **THEN** the expiry row is marked paused, not done, and sits before Today

#### Scenario: Full rules
- **WHEN** the user opens the Timeline's How trades work link
- **THEN** the rules for reminders, different copies, Report a problem and expiry show
