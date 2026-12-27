# Spec Delta

## MODIFIED Requirements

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
