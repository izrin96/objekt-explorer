# Spec Delta

## ADDED Requirements

### Requirement: Post card label
A post card read live SHALL show its post's label (`#P-001`, see `web-trade-browse` Post label) after its title, in monospace, so two posts of one person read apart. A card whose post is gone SHALL show no label. A view from the build before carries no number and SHALL show none.

#### Scenario: Label on the card
- **WHEN** kaede.k sends a post card for mina's post `#P-003`
- **THEN** the card reads mina's post `#P-003` with its tags

#### Scenario: Post removed
- **WHEN** mina deletes that post
- **THEN** the card says "Post removed" and shows no label
