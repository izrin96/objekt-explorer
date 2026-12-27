# Spec Delta

## ADDED Requirements

### Requirement: Card labels in normal case
A post card's strip labels SHALL be written in normal case, as Browse writes them: "Have 24", "Want 12", "Sale 9". Where this spec writes HAVE, WANT or SALE, it names such a label and not its letters. An offer card's side labels SHALL be written the same way: "You give · 3", "You get · 2".

#### Scenario: A swap post in chat
- **WHEN** a conversation shows a card of a post with 24 copies on its have list and 12 on its want list
- **THEN** its strips are labelled "Have 24" and "Want 12"

#### Scenario: An offer in chat
- **WHEN** a conversation shows a full offer card in which the viewer gives 3 objekts and gets 2
- **THEN** its sides are labelled "You give · 3" and "You get · 2"
