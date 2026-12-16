# Spec Delta

## MODIFIED Requirements

### Requirement: Rule counts on a post
For a signed-in viewer, each rule tile SHALL, only when N is above zero, read "N you have" and carry the match ring, N being the rule's objekts on the viewer's bound have lists, still owned, by the rules of Matches to the signed-in viewer. A tile whose N is zero SHALL show its label and members with no count and no ring. A rule's objekts SHALL count in the person's header sentence, the list's count and Can swap like objekts added by hand.

#### Scenario: Counted like objekts
- **WHEN** that post's want list also holds the 3rd edition rule, of which the viewer has 2, and Kotone CC302, which the viewer has, and jinsoul.blue has 4 the viewer wants
- **THEN** the row reads "You can swap 4 · They have 4 you want · You have 5 they want"

#### Scenario: Signed out
- **WHEN** a visitor without a session sees the post
- **THEN** the rule tiles show their labels with no count and no ring

#### Scenario: Zero you have
- **WHEN** a signed-in viewer's bound have lists hold none of the objekts a rule tile covers
- **THEN** the tile shows its RULE badge, label and members, with no "0 you have" line and no ring
