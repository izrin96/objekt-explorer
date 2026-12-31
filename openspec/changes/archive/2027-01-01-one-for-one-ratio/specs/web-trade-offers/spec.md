# Spec Delta

## MODIFIED Requirements

### Requirement: What picks come to under a post's ratio
On a have post whose ratio is any G for T, the picks under You get that follow it SHALL come to T of the sender's for every G of them, started ones included. The line under You get SHALL add to that each pick with its own ratio at that ratio, and each set at its number, or one for each of its objekts at that objekt's own ratio. A give with its own ratio can lower or raise it. It SHALL read "These for {asked} of yours. You give {given}.", in the words of What they ask for the picks.

#### Scenario: Two ordinary picks and one with its own
- **WHEN** the post trades any 2 for 1, Lynn 312Z has its own ratio 2, and the sender picks 2 ordinary objekts and Lynn
- **THEN** they come to 1 + 2, and the line opens "These for 3 of yours."

#### Scenario: Own ratio replaces
- **WHEN** the post trades any 2 for 1 and the sender picks only Lynn 312Z, at its own 2
- **THEN** the line opens "This one for 2 of yours.", not 1 and not 4

#### Scenario: One for several
- **WHEN** the post trades any 1 for 2 and the sender picks 3 objekts that follow it, giving 6
- **THEN** the line reads "These for 6 of yours. You give 6."

#### Scenario: One for one
- **WHEN** the post trades any 1 for 1 and the sender picks 3 objekts that follow it, giving 3
- **THEN** the line reads "These for 3 of yours. You give 3."

#### Scenario: Swap in fours
- **WHEN** the post trades any 4 for 4 and the sender picks 8
- **THEN** the line opens "These for 8 of yours."

#### Scenario: A started round
- **WHEN** the post trades any 8 for 8 and the sender picks 9, giving 8
- **THEN** the line reads "These for 16 of yours. You give 8."

#### Scenario: Part of a round
- **WHEN** the post trades any 3 for 1 and the sender picks 4 that follow it, giving 2
- **THEN** the line reads "These for 2 of yours. You give 2."

#### Scenario: Own number beside the post's
- **WHEN** the post trades any 1 for 2, Lynn 312Z has its own ratio 10, and the sender picks Lynn and 2 ordinary objekts, giving 14
- **THEN** the line reads "These for 14 of yours. You give 14."

#### Scenario: With a set
- **WHEN** the post trades any 3 for 1, and the sender picks 3 that follow it and a set of 4 that wants 6
- **THEN** the line opens "These for 7 of yours."

#### Scenario: Any serial
- **WHEN** the post trades any 2 for 1 and the sender picks 4 copies of one collection in any serial, none with its own ratio
- **THEN** the line opens "These for 2 of yours."

#### Scenario: A pick that can't be sent
- **WHEN** the post trades any 2 for 1, You get holds 3 objekts that follow it, and one of them can't be sent
- **THEN** the line counts the other two and opens "These for 1 of yours."

#### Scenario: Kept in a fix
- **WHEN** the post trades any 2 for 1, and the user fixes an offer, keeping Lynn 312Z, which rin.trades had offered and lists at its own 10, and adding 1 objekt that follows the post
- **THEN** the line opens "These for 1 of yours.": rin.trades's own offer set Lynn's terms, not the listing

#### Scenario: A set in a fix
- **WHEN** the post trades any 3 for 1, and a fix restores a set of 4 that wants 6
- **THEN** the line opens "These for 6 of yours."

### Requirement: A new offer meets the post's ratio
A new offer on a have post with a ratio of its own SHALL give at least as many objekts as the picks ask for (see What picks come to under a post's ratio), whether the post is open or closed to other offers. One that gives fewer SHALL be refused and nothing SHALL be stored. Giving more SHALL be allowed. The post's ratio and the lists as they are when the offer is sent SHALL decide.

#### Scenario: Short
- **WHEN** "doubles" is in a post at any 1 for 2, and a request asks for 3 objekts that follow it and gives 4
- **THEN** the offer is refused, and nothing is sent

#### Scenario: Enough, and more
- **WHEN** the same offer gives 6, or 7
- **THEN** it is sent

#### Scenario: One for one
- **WHEN** the post trades any 1 for 1, and the sender asks for 3 objekts that follow it and gives 2
- **THEN** the page reads "They ask for 3 of yours. Add 1 more, or pay a top-up.", and the server refuses such an offer

#### Scenario: One for one, met
- **WHEN** the sender gives 3 or more, or pays a top-up
- **THEN** the offer is sent

#### Scenario: One for one beside an own ratio
- **WHEN** the post trades any 1 for 1, Lynn 312Z has its own ratio 10, and the sender asks for Lynn and 2 others and gives 3
- **THEN** the offer is refused, since the picks ask for 12

#### Scenario: Closed post
- **WHEN** the post is closed to other offers and the sender gives 4 objekts that are all on its Want
- **THEN** the offer is refused for giving too few

#### Scenario: A started round
- **WHEN** the post trades any 8 for 8, and the sender asks for 9 and gives 9
- **THEN** the offer is refused, since 9 picks ask for 16

#### Scenario: Several for one
- **WHEN** the post trades any 2 for 1, and the sender asks for 3 and gives 2
- **THEN** the offer is sent

#### Scenario: A set
- **WHEN** the post trades any 3 for 1, and the sender asks for a set of 4 that wants 6 and gives 5
- **THEN** the offer is refused, and it is sent with 6

#### Scenario: Asking for nothing
- **WHEN** an offer on the post gives 2 objekts and asks for none
- **THEN** it is sent

### Requirement: Posts with no ratio to meet
An offer SHALL never be refused for giving too few on a post with no ratio, a Sell or Buy post, a Swap post with only Wants, or a post from before the one ratio that keeps one on both sides. An objekt's own ratio and a set's number SHALL stay a hint there.

#### Scenario: One for one typed
- **WHEN** the owner typed 1 and 1 for the post while that still meant no ratio, and an offer asks for 3 objekts and gives 1
- **THEN** it is sent

#### Scenario: Ratio removed
- **WHEN** the owner took the ratio 1 for 1 off the post, and an offer asks for 3 objekts and gives 1
- **THEN** it is sent

#### Scenario: Only an own ratio
- **WHEN** the post has no ratio, Lynn 312Z has its own ratio 10, and an offer asks for Lynn and gives 1
- **THEN** it is sent

#### Scenario: A post from before
- **WHEN** a post keeps "Ratio for all" on both its lists and its owner never set one ratio, and an offer gives fewer than either
- **THEN** it is sent
