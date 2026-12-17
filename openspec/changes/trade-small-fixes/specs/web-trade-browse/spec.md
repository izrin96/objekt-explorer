# web-trade-browse

## ADDED Requirements

### Requirement: Edit post Save

On Edit post, Save SHALL stay disabled while the post has nothing to store. Touching the name or the description SHALL enable it, even when the old text is typed back. The kind, the options, the lists and Open to other offers SHALL enable it only while they differ from the stored post. A side started for the post SHALL enable it. Objekts, rules, ratios and side settings added to a list the post already has are saved at once and SHALL NOT enable it. A new post is not held back by this rule.

#### Scenario: Edit post opened and not touched

- **WHEN** the owner opens Edit post and changes nothing
- **THEN** Save is disabled

#### Scenario: Name typed back

- **WHEN** the owner renames the post and then types the old name back
- **THEN** Save stays enabled

#### Scenario: Option put back

- **WHEN** the owner turns on "I'd also pay" and then turns it off again, with nothing else changed
- **THEN** Save is disabled again

#### Scenario: Side started

- **WHEN** the owner starts a Has side on a Buy post
- **THEN** Save is enabled and stores the side

#### Scenario: Objekt added to a list of the post

- **WHEN** the owner adds an objekt to a list the post already has and changes nothing else
- **THEN** the objekt is saved at once and Save stays disabled
