# Spec Delta

## MODIFIED Requirements

### Requirement: Why a near match isn't counted

Opening the objekt drawer from a near match SHALL show one line at the top of its body, above the card, saying why it isn't counted, naming the person and both lists, and one link that fixes it on the viewer's side. With the verb sell, the link SHALL open Add to list for the objekt, offering only the viewer's sale lists bound to a Cosmo profile. Otherwise, when the viewer's list is in a post on Trade, it SHALL open the post composer on that post, which sets its Open to; when the list is in no post on Trade, it SHALL open the list's page, whose form sets its Open to.

#### Scenario: Sell
- **WHEN** the viewer opens JiWoo D337Z from sodalove's strip
- **THEN** the drawer reads that sodalove wants it for buying only and the viewer's copy is on "have 3", which only swaps, with the link "Add it to a sale list"

#### Scenario: Fixed
- **WHEN** the viewer adds D337Z to "spares sale" from that link
- **THEN** on the next load D337Z is ringed, the strip reads "3 you have", and its near line is gone

#### Scenario: Buy
- **WHEN** the viewer opens a near match with the verb buy, their want list "binary hunt" being Swaps only and in a post on Trade
- **THEN** the link reads "Open “binary hunt” to buying" and opens the composer on the post holding "binary hunt", where "also pay" can be ticked

#### Scenario: Buy, list in no post
- **WHEN** the viewer opens a near match with the verb buy, their want list "bulk hunt" being Swaps only and in no post on Trade
- **THEN** the link reads "Open “bulk hunt” to buying" and opens the page of "bulk hunt", where its form sets Open to
