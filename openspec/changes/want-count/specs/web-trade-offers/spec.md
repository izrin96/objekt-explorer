# Spec Delta

## ADDED Requirements

### Requirement: Copies past the want count
Where the offer is on a post with a want list, each give of a collection on it by hand SHALL, past that collection's want count (see `web-lists` Want count), carry the warning "They want {count}", in the order the gives were added, whether the post is open or closed. The warning SHALL never disable Send, and the server SHALL NOT refuse an offer for it. Only the sender SHALL see it.

#### Scenario: One past the count
- **WHEN** "hunting", the want list of rin.trades's "doubles", wants SeoYeon 204Z 3 times, and the sender gives four copies of it on "doubles"
- **THEN** the first three carry no mark, the fourth reads "They want 3", and Send stays enabled

#### Scenario: Wanted once
- **WHEN** "hunting" wants SeoYeon 204Z once and the sender gives two copies
- **THEN** the second reads "They want 1"

#### Scenario: Closed post
- **WHEN** "doubles" is closed and the sender sends that offer
- **THEN** it is sent: a closed post refuses only collections not on its Want

#### Scenario: A copy removed
- **WHEN** the sender removes the first of four copies where three are wanted
- **THEN** no copy carries the mark

#### Scenario: Only through a rule
- **WHEN** "hunting" wants a collection only through a rule and the sender gives four copies of it
- **THEN** none carries "They want"

#### Scenario: Not on their Want
- **WHEN** a give's collection is not on "hunting"
- **THEN** it reads "Not on their Want", never "They want"

#### Scenario: Offer on no post
- **WHEN** the offer is on no post
- **THEN** no give carries "They want"

#### Scenario: The recipient
- **WHEN** rin.trades opens that offer
- **THEN** no objekt carries a mark about the count, and "Not on your wants" shows as before

### Requirement: Gives the recipient asked for and the want count
In a counter on a post with a want list, an objekt the recipient asked for in the countered offer SHALL never carry "They want {count}", but SHALL take up the count, so that another copy of its collection past the count carries it. Adding matches to an offer SHALL keep adding one copy of each matched collection, whatever its want count.

#### Scenario: Asked for, then one more
- **WHEN** the recipient asked for SeoYeon 204Z #88, the counter asks for one more objekt on their "doubles", whose "hunting" wants SeoYeon 204Z once, and it gives #88 and #91
- **THEN** #88 carries no mark and #91 reads "They want 1"

#### Scenario: Matches added
- **WHEN** the builder adds its matches, the partner wants SeoYeon 204Z 3 times and the sender holds five copies
- **THEN** You give gets one copy of SeoYeon 204Z
