# Spec Delta

## ADDED Requirements

### Requirement: No price named before sending
On a post tagged WTB, while You give holds an objekt, You get holds none, and the offer has no top-up and no note, the offer page SHALL show "No price named. Add a top-up, or write the price in the note." directly above the line over Send that says when the offer expires, so it is on screen whenever Send is, on a phone too. A screen reader SHALL hear it on Send. It SHALL NOT stop the offer from being sent, and SHALL NOT show on a counter that is on no post.

#### Scenario: Selling to a Buy post
- **WHEN** the sender adds HyeRin 301Z #1203 under You give on "looking for", tagged WTB, with no top-up and no note
- **THEN** the line shows above "The offer expires in 7 days.", and Send offer can be pressed

#### Scenario: On a phone
- **WHEN** the same sender is on a phone, where Send stays at the bottom of the screen, and hasn't scrolled to the note
- **THEN** the line is on screen above Send

#### Scenario: Top-up opened
- **WHEN** the sender then presses Add a money top-up
- **THEN** the line goes, and the amount asks to be filled as it does today

#### Scenario: Note written
- **WHEN** the sender writes "6,000 KRW" as the note instead
- **THEN** the line goes, and comes back if the note is cleared

#### Scenario: Swap post that would also pay
- **WHEN** Offer on names "doubles", tagged WTT and WTB, and the sender gives one objekt and asks for none
- **THEN** the line shows, and it goes once the sender asks for an objekt

#### Scenario: Partner whose only post is a Buy post
- **WHEN** rin.trades has no have or sale list on Trade, and the sender gives an objekt on their Buy post "looking for", tagged WTB
- **THEN** the line shows

#### Scenario: Post that doesn't pay
- **WHEN** the post is tagged WTT alone, or WTS alone, and the sender gives an objekt and asks for none
- **THEN** no such line shows

## MODIFIED Requirements

### Requirement: Choosing the post
A **Buy post** is a want list of the partner's on Trade, with at least one entry, that leads its own post: no have or sale list is paired with it.

When the partner has a have or sale list on Trade (One post per offer), the builder's header SHALL hold an **Offer on** choice: each of those lists, then each of their Buy posts, each by its tags, label and name (see Tags of the post an offer is on), with no "No post". A counter SHALL offer no Buy post. With exactly one choice it SHALL instead read the line "Offer on {post}", with no choice. Where it opens is in Where Offer on opens. You get's button SHALL read "Add from {post}" and its picker SHALL show only that post, with no List choice. With two or more have or sale lists, a line under You get SHALL say another post takes a separate offer; with one, no such line shows. A pick from another list SHALL be one that can't be sent, "Not on {post}".

While Offer on names a Buy post, the offer asks for nothing: You get SHALL have no Add button, and a line under You get SHALL take the place of the line about another post. On a Buy post tagged WTB it SHALL say "{post} is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on."; on one open to swaps only, "{post} is a Buy post, so an offer on it asks for nothing. To ask for objekts, change Offer on." Every You get pick is then one that can't be sent, "Not on {post}". The offer may give objekts and a top-up, and is sent naming the Buy post.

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
- **WHEN** You get holds nothing and the sender changes Offer on to "looking for", tagged WTB
- **THEN** You get has no Add button, the line under You get reads "looking for is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on.", and an offer giving HyeRin 301Z #1203 for a top-up is sent on "looking for"

#### Scenario: Choosing a Buy post open to swaps only
- **WHEN** the sender changes Offer on to "looking for", tagged WTT and not WTB
- **THEN** the line under You get reads "looking for is a Buy post, so an offer on it asks for nothing. To ask for objekts, change Offer on.", and says nothing about paying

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

### Requirement: No price named on the card
On an offer card, the owner of the post an offer is on SHALL see "No price named." when the offer holds no money and either:
- it is on their sale post, asks for their objekts and gives none; or
- it is on a post of theirs tagged WTB, gives them objekts and asks for none.

When the offer also has a note, the line SHALL read "No price named. Check the note." The line SHALL show whichever way the offer was sent, since the site can't tell a pressed button from a top-up left out. The sender's own card SHALL not show it.

#### Scenario: Asked for a price
- **WHEN** a buyer sent an offer on rin.trades's sale post "spares" with "Ask for their price"
- **THEN** rin.trades's card reads "Nothing" under You get, and "No price named."

#### Scenario: With a note
- **WHEN** the offer also carries the note "how much for both?"
- **THEN** the line reads "No price named. Check the note." above the note

#### Scenario: Have post
- **WHEN** an offer on "doubles", a have list, asks for objekts, gives none and holds no money
- **THEN** the card shows no such line

#### Scenario: Sold to a Buy post
- **WHEN** a seller's offer on rin.trades's Buy post "looking for", tagged WTB, gives HyeRin 301Z #1203, asks for nothing and holds no money
- **THEN** rin.trades's card reads "Nothing" under You give, and "No price named.", and the seller's card has no such line

#### Scenario: Sold to a Buy post, with a price
- **WHEN** the same offer has rin.trades pay 6,000 KRW
- **THEN** the card shows the top-up and no such line

#### Scenario: Swap post that would also pay
- **WHEN** an offer on "doubles", tagged WTT and WTB, gives its owner an objekt, asks for nothing and holds no money
- **THEN** the owner's card reads "No price named."

#### Scenario: Want post open to swaps only
- **WHEN** an offer on a want post tagged WTT alone gives its owner an objekt, asks for nothing and holds no money
- **THEN** the card shows no such line

#### Scenario: Post off Trade
- **WHEN** rin.trades takes "looking for" off Trade after such an offer was sent
- **THEN** rin.trades's card shows no such line
