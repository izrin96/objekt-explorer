## ADDED Requirements

### Requirement: Staff replies
A staff reply to a report or help request SHALL create a notification for its reporter, holding the reply's text and what it answers: "Your report about <name>" for a report, "Your help request about trade #<id>" for a help request, which links to that trade. It SHALL be listed under All, SHALL not be grouped with others, and SHALL have no setting to turn it off. It SHALL name no sanction and no moderator.

#### Scenario: Reply to a report
- **WHEN** a moderator replies to dawn.objekts's report about yyn_shop
- **THEN** dawn.objekts's bell shows "Your report about yyn_shop" with the reply's text, under All and not under Trades or Alerts

#### Scenario: Reply to a help request
- **WHEN** a moderator replies to dawn.objekts's help request on trade #2210
- **THEN** dawn.objekts's bell shows "Your help request about trade #2210" with the reply's text, and opening it goes to trade #2210

#### Scenario: Offers turned off
- **WHEN** dawn.objekts has turned Offers and Trades off and a moderator replies to their help request
- **THEN** the staff reply still appears in the bell

#### Scenario: Open tab
- **WHEN** dawn.objekts has the site open while a moderator replies
- **THEN** the bell's unread count goes up without a reload
