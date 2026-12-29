# web-trade-offers

## MODIFIED Requirements

### Requirement: Choosing the post
A **Buy post** is a want list of the partner's on Trade, with at least one entry, that leads its own post: no have or sale list is paired with it.

When the partner has a have or sale list on Trade (One post per offer), the builder's header SHALL hold an **Offer on** choice: each of those lists, then each of their Buy posts, each by its tags, label and name (see Tags of the post an offer is on), with no "No post". A counter SHALL offer no Buy post. With exactly one choice it SHALL instead read the line "Offer on {post}", with no choice. Where it opens is in Where Offer on opens. You get's button SHALL read "Add from {post}" and its picker SHALL show only that post, with no List choice. With two or more have or sale lists, a line under You get SHALL say another post takes a separate offer; with one, no such line shows. A pick from another list SHALL be one that can't be sent, "Not on {post}".

While Offer on names a Buy post, the offer asks for nothing: You get SHALL have no Add button, and a line under You get SHALL take the place of the line about another post. Only a Buy post open to buying only SHALL be called one on screen: "{post} is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on." On one open to swaps only the line SHALL say "{post} lists only what {name} wants. To ask for their objekts, change Offer on."; on one open to swaps or buying, "{post} lists only what {name} wants, and they can also pay. To ask for their objekts, change Offer on." Every You get pick is then one that can't be sent, "Not on {post}". The offer may give objekts and a top-up, and is sent naming the Buy post.

When the partner has no have or sale list on Trade, the header SHALL have no Offer on choice. When the builder started from one of their Buy posts (its Make offer, its matches, or a row whose lead post it is), it SHALL read the line "Offer on {Buy post}"; You get asks for nothing, since they list nothing to ask for. When that Buy post is open to swaps, the line under You get SHALL also say to message them first to swap.

#### Scenario: From a post
- **WHEN** the sender chooses Make offer on rin.trades's post "doubles"
- **THEN** Offer on reads "doubles", You get's button reads "Add from doubles", and its picker shows only the entries of "doubles", with no List choice

#### Scenario: From a Market listing
- **WHEN** the sender chooses Make offer on rin.trades's Market listing from the sale list "spares"
- **THEN** Offer on reads "spares"

#### Scenario: From chat
- **WHEN** the sender opens the builder from their conversation with rin.trades, whose lists on Trade are "doubles" then "spares"
- **THEN** Offer on reads "doubles" and offers "doubles" and "spares" only, with no "No post"

#### Scenario: One post
- **WHEN** rin.trades's only have or sale list on Trade is "doubles", and rin.trades has no Buy post
- **THEN** the header reads "Offer on doubles" as a line, with no choice to open, You get's button reads "Add from doubles", and no line under You get speaks of another post

#### Scenario: One have post and one Buy post
- **WHEN** rin.trades has the have list "doubles", paired with the want list "wishlist", and the Buy post "looking for", open to buying only, on Trade, and the sender opens the builder from their conversation with rin.trades
- **THEN** Offer on reads "doubles" and offers "doubles", then "looking for" with the WTB tag; "wishlist" is not offered, and no line under You get speaks of another post

#### Scenario: Choosing a Buy post
- **WHEN** You get holds nothing and the sender changes Offer on to "looking for", tagged WTB and not WTT
- **THEN** You get has no Add button, the line under You get reads "looking for is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on.", and an offer giving HyeRin 301Z #1203 for a top-up is sent on "looking for"

#### Scenario: Choosing a Buy post open to swaps only
- **WHEN** the sender changes Offer on to "looking for", tagged WTT and not WTB
- **THEN** the line under You get reads "looking for lists only what rin.trades wants. To ask for their objekts, change Offer on.", and says nothing about a Buy post or paying

#### Scenario: Choosing a Buy post open to swaps or buying
- **WHEN** the sender changes Offer on to "looking for", tagged WTT and WTB
- **THEN** the line under You get reads "looking for lists only what rin.trades wants, and they can also pay. To ask for their objekts, change Offer on."

#### Scenario: Choosing a Buy post with asks
- **WHEN** the sender has two picks from "doubles" and changes Offer on to "looking for"
- **THEN** both picks are outlined with "Not on looking for", You get's banner counts them, and Send is disabled until they are removed or Offer on goes back to "doubles"

#### Scenario: Counter
- **WHEN** the user counters rin.trades's offer, and rin.trades has "doubles" and the Buy post "looking for" on Trade
- **THEN** the header reads "Offer on doubles" as a line, and "looking for" is not offered

#### Scenario: Gives only
- **WHEN** the sender gives HyeRin 301Z #1203 for 6,000 KRW and asks for nothing
- **THEN** Offer on still names one of rin.trades's posts, and the offer is sent

#### Scenario: Changing the post
- **WHEN** the sender has two picks from "doubles" and changes Offer on to "spares"
- **THEN** both picks are outlined with "Not on spares", You get's banner counts them, and Send is disabled until they are removed or Offer on goes back

#### Scenario: Partner with no lists
- **WHEN** rin.trades has no have or sale list on Trade
- **THEN** the header has no Offer on choice

#### Scenario: Partner whose only post is a Buy post
- **WHEN** rin.trades has no have or sale list on Trade and the Buy post "looking for", and the sender chooses Make offer on "looking for"
- **THEN** the header reads "Offer on looking for" as a line, You get has no Add button and says that rin.trades has nothing on Trade to ask for, and an offer giving objekts or a top-up is sent on "looking for"

#### Scenario: Partner whose only post is a want post that swaps
- **WHEN** rin.trades has no have or sale list on Trade and the want post "looking for", open to swaps only, and the sender chooses Make offer on it
- **THEN** the line under You get reads "rin.trades has nothing on Trade to ask for. To swap, message them first. You can still offer objekts or a top-up."
