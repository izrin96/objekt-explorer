# Spec Delta

## MODIFIED Requirements

### Requirement: Show filter in the Inbox
The Inbox SHALL offer All, Unread and Needs you above its list. Unread lists conversations with unread messages; Needs you lists those whose state is marked "Needs you" in "Deal line wording". Both list muted conversations too. The choice SHALL live in the URL (`show`), apply on the server in the box's order and paging, and combine with search. My trades goes by the same rule, with a row for each offer and trade in place of one for each conversation (see `web-trade-offers`). The trade page's exchange uses the label for objekts.

#### Scenario: Needs you
- **WHEN** izrin96 has 6 Inbox conversations, of which haneul_07's trade waits on izrin96 to send and dalgom's offer waits on izrin96, and picks Needs you
- **THEN** the URL carries `show=needs-you`, and the list holds those two, newest first

#### Scenario: With search
- **WHEN** izrin96 searches "hane" with Needs you picked
- **THEN** only haneul_07's conversation is listed

#### Scenario: Other boxes
- **WHEN** izrin96 opens Requests
- **THEN** no chips show, and the Requests list is not narrowed by an earlier `show`
