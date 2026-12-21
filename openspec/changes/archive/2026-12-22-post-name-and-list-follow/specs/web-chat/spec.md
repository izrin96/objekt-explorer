# Spec Delta

## MODIFIED Requirements

### Requirement: Post card label
A post card read live SHALL show its post's label (`#P-001`, see `web-trade-browse` Post label) after its title, in monospace, so two posts of one person read apart, and the post's name, when it has one, on a line of its own under the title, cut to one line. A card whose post is gone SHALL show neither. A view from the build before carries no number or name and SHALL show none.

#### Scenario: Label on the card
- **WHEN** kaede.k sends a post card for mina's post `#P-003`
- **THEN** the card reads mina's post `#P-003` with its tags

#### Scenario: Post removed
- **WHEN** mina deletes that post
- **THEN** the card says "Post removed" and shows no label

#### Scenario: Name on the card
- **WHEN** kaede.k sends a post card for mina's post `#P-003`, named "Spare SeoYeons"
- **THEN** the card reads mina's post `#P-003` with its tags, and "Spare SeoYeons" under it

#### Scenario: Renamed after sending
- **WHEN** mina renames that post "Last SeoYeons" after the card was sent
- **THEN** the card reads "Last SeoYeons" the next time the thread loads
