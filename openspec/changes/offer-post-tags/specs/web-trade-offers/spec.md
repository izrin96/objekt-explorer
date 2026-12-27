# Spec Delta

## ADDED Requirements

### Requirement: Tags of the post an offer is on
Where the builder or a sent offer names the post it is on, that post's tags SHALL stand before the name, the same and in the same order as on Trade (see `web-trade-browse`, Posts from lists on Trade): in Offer on's choices, in Offer on when closed, and in the line "Offer on {post}" in the builder, on the offer card and on the offer page. Offer on's choices SHALL also show the post's label between the two. A post off Trade, or a line that names a list whose post is gone, SHALL show no tags.

#### Scenario: Choices
- **WHEN** rin.trades has on Trade the have list "doubles" as `#P-003` and the sale list "spares", open to swaps, as `#P-004`, and the sender opens Offer on
- **THEN** it offers WTT `#P-003` doubles, then WTS WTT `#P-004` spares, and neither shows a Have or Sale badge

#### Scenario: Three tags
- **WHEN** rin.trades's sale list "spares", open to swaps, is paired with the want list "hunting", open to swaps or buying, and both are on Trade
- **THEN** "spares" carries WTS, WTT and WTB, in that order, in Offer on and on the card of an offer sent on it

#### Scenario: Post made without lists
- **WHEN** Offer on offers rin.trades's Swap post `#P-007`, made in the composer
- **THEN** the choice reads WTT `#P-007`, with the label once

#### Scenario: Want post open to swaps
- **WHEN** Offer on offers "looking for", a want list on its own open to swaps only
- **THEN** it carries WTT, not WTB, as on Trade

#### Scenario: Closed
- **WHEN** Offer on is on "spares", tagged WTS and WTT, and its menu is closed
- **THEN** it reads "Offer on", then WTS, WTT and "spares", with no label

#### Scenario: One post
- **WHEN** rin.trades's only post on Trade is "doubles", a have list
- **THEN** the builder's line reads "Offer on doubles" with WTT before "doubles"

#### Scenario: Sent offer
- **WHEN** an offer on "doubles", tagged WTT, is sent
- **THEN** the line "Offer on doubles" on both people's cards and on the offer page has WTT before "doubles"

#### Scenario: Post edited after the offer
- **WHEN** an offer on "spares", tagged WTS, was sent, and rin.trades then opens the post to swaps
- **THEN** both cards show WTS and WTT before "spares" on their next load

#### Scenario: Post taken off Trade
- **WHEN** an offer on "doubles" was sent, and rin.trades takes the post off Trade or deletes the post and keeps the list
- **THEN** both cards read "Offer on doubles" with no tags

#### Scenario: Word order
- **WHEN** a Korean or Japanese reader sees the line
- **THEN** the tags stand right before the post's name, wherever that language puts the name in the sentence

#### Scenario: Screen reader
- **WHEN** a screen reader user moves through Offer on's choices
- **THEN** each tag is read by its words, "Want to trade" for WTT, as on Trade

#### Scenario: Narrow screen
- **WHEN** Offer on is on a post with three tags and a name too long for the row, at 390 px
- **THEN** the page does not scroll sideways, the tags show in full, and the name is cut at the end

#### Scenario: Where a list is chosen
- **WHEN** the sender opens the List choice of You give's picker
- **THEN** each list keeps its list type badge, Have, Sale or General, with no tags

## MODIFIED Requirements

### Requirement: Choosing the post
A **Buy post** is a want list of the partner's on Trade, with at least one entry, that leads its own post: no have or sale list is paired with it.

When the partner has a have or sale list on Trade (One post per offer), the builder's header SHALL hold an **Offer on** choice: each of those lists, then each of their Buy posts, each by its tags, label and name (see Tags of the post an offer is on), with no "No post". A counter SHALL offer no Buy post. With exactly one choice it SHALL instead read the line "Offer on {post}", with no choice. Where it opens is in Where Offer on opens. You get's button SHALL read "Add from {post}" and its picker SHALL show only that post, with no List choice. With two or more have or sale lists, a line under You get SHALL say another post takes a separate offer; with one, no such line shows. A pick from another list SHALL be one that can't be sent, "Not on {post}".

While Offer on names a Buy post, the offer asks for nothing: You get SHALL have no Add button, and a line under You get SHALL say "{post} is a Buy post, so an offer on it asks for nothing. To ask for objekts, change Offer on." in place of the line about another post. Every You get pick is then one that can't be sent, "Not on {post}". The offer may give objekts and a top-up, and is sent naming the Buy post.

When the partner has no have or sale list on Trade, the header SHALL have no Offer on choice. When the builder started from one of their Buy posts (its Make offer, its matches, or a row whose lead post it is), it SHALL read the line "Offer on {Buy post}"; You get asks for nothing, since they list nothing to ask for.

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
- **WHEN** You get holds nothing and the sender changes Offer on to "looking for"
- **THEN** You get has no Add button, the line under You get reads "looking for is a Buy post, so an offer on it asks for nothing. To ask for objekts, change Offer on.", and an offer giving HyeRin 301Z #1203 for a top-up is sent on "looking for"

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
- **THEN** the header reads "Offer on looking for" as a line, You get has no Add button, and an offer giving objekts or a top-up is sent on "looking for"
