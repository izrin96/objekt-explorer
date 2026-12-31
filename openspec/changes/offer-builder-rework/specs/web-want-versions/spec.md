# Spec Delta

## MODIFIED Requirements

### Requirement: Giving a wanted version in an offer
Everything the offer builder and the server decide about You give from the recipient's wants SHALL go by the version of the copy given: matches added when the builder opens, what You give shows first, Wanted by name, the tags, "They want {count}", the want ratio, the not wanted refusal and "Not on your wants". Where the recipient wants both versions, each SHALL have its own count and ratio.

#### Scenario: Refused
- **WHEN** mia's post is closed to other offers and wants JiWoo 107Z as Original, and rin.t offers the reprint #1270
- **THEN** the send is refused as not wanted, naming it

#### Scenario: Past one version's count
- **WHEN** the post wants 1 Original and 2 RS, and rin.t gives two originals
- **THEN** the second carries "They want 1"

#### Scenario: Asked for in the countered offer
- **WHEN** mia had asked rin.t for the reprint #1270, and rin.t gives it in a counter
- **THEN** it is not refused and has no such label
