## ADDED Requirements

### Requirement: Help requests
A party to a trade SHALL be able to send staff a help request about it (see Get help in `web-verified-trades`). A help request SHALL carry its trade, a required note of up to 500 characters and, when "Share this conversation with moderators" is on (the default), an excerpt of the trade's conversation kept as a report's excerpt is. It SHALL name no reason and accuse no one.

#### Scenario: Help with the conversation
- **WHEN** a user sends a help request from trade T-2210 with the note "I accepted the wrong offer" and sharing on
- **THEN** staff receive it with T-2210, the note and every message of that conversation

#### Scenario: Empty note
- **WHEN** a user sends a help request with no note
- **THEN** it is refused and nothing is filed

#### Scenario: Someone else's trade
- **WHEN** a request asks for help on a trade the requester isn't part of
- **THEN** it is refused

### Requirement: Help requests never count against the partner
A help request SHALL not appear among the reports against the trade's other party: not in their reason counts, flag counts, shared-excerpt count or report list. A mod action on the other party SHALL not close it. It SHALL not use up the requester's once-per-24-hours report of that party, and a report SHALL not block a help request. A requester SHALL have at most one open help request per trade. Help requests SHALL count toward the requester's daily report total.

#### Scenario: Partner's console stays clean
- **WHEN** dawn.objekts sends a help request on a trade with yyn_shop, and yyn_shop has no reports
- **THEN** yyn_shop has no row in the queue, and their account page lists no report

#### Scenario: Action on the partner
- **WHEN** a moderator warns yyn_shop for another user's report while dawn.objekts's help request on their trade is open
- **THEN** dawn.objekts's help request stays open

#### Scenario: Second request on the same trade
- **WHEN** dawn.objekts sends a help request on T-2210 while an earlier one on T-2210 is still open
- **THEN** it is refused, saying a request on this trade is already open

#### Scenario: Report after help
- **WHEN** dawn.objekts sends a help request on a trade with yyn_shop, then reports yyn_shop within the hour
- **THEN** the report is filed

### Requirement: Help requests in the console
The moderator console's queue SHALL list each account with open help requests as a row marked Help, keyed by the requester, apart from its report rows. The account page SHALL show the account's help requests, each with its trade (shown as for a report with a trade attached), note, excerpt, time and status.

#### Scenario: Help row
- **WHEN** dawn.objekts has one open help request and no reports against them
- **THEN** the queue shows a Help row for dawn.objekts, and opening it shows the request with T-2210 and its excerpt

### Requirement: Closing a help request
A help request SHALL offer Close, which needs no reason, notifies no one and takes it out of the queue. Close SHALL be the only way to close one; the account's mod actions act only on reports against it.

#### Scenario: Dismiss on the requester's page
- **WHEN** a moderator dismisses dawn.objekts, who has an open help request and no reports against them
- **THEN** the help request stays open and the Help row stays in the queue

#### Scenario: Close
- **WHEN** a moderator closes dawn.objekts's help request
- **THEN** the Help row leaves the queue, dawn.objekts gets no notification, and the request stays on dawn.objekts's account page as closed

### Requirement: Reply to the reporter
The console's account page SHALL offer Reply on each report and help request, open or closed, until it has a reply. A reply is up to 500 characters, sent once, and SHALL reach its reporter as a staff reply (see Staff replies in `web-notifications`). The page SHALL show the reply, who sent it and when. Closing or acting without a reply SHALL notify the reporter of nothing, as before.

#### Scenario: Reply after a fix
- **WHEN** a moderator replies "Trade #2210 is cancelled; your 6 objekts are free again" to dawn.objekts's report
- **THEN** dawn.objekts's bell shows that message as a staff reply, and the report shows the reply with the moderator's name and time

#### Scenario: One reply
- **WHEN** a report already has a reply
- **THEN** Reply is no longer offered on it, and a request to reply again is refused

#### Scenario: Reply to one of several reporters
- **WHEN** an account has open reports from mei_collects and rin.trades, and a moderator replies to mei_collects's report
- **THEN** only mei_collects is notified
