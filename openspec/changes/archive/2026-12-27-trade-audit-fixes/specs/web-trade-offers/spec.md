# Spec Delta

## MODIFIED Requirements

### Requirement: Who a top-up starts with
A top-up SHALL start with the other person as payer when the sender hands objekts over for money: while Offer on names a Buy post, and whenever You give holds an objekt and You get holds none, on any post, in a first offer or a counter. Otherwise it SHALL start with the sender. The payer SHALL follow this until the sender picks one or types an amount.

#### Scenario: Selling to a Buy post
- **WHEN** Offer on names rin.trades's Buy post "looking for", the sender gives HyeRin 301Z #1203 and opens the top-up
- **THEN** "rin.trades pays" is picked and the amount is empty

#### Scenario: Answering a request for a price
- **WHEN** the seller counters an offer that asked for 2 objekts, gave nothing and held no money, and opens the top-up
- **THEN** the other person is picked as payer

#### Scenario: A have post
- **WHEN** Offer on names "doubles", You give holds nothing, and the sender opens the top-up
- **THEN** "You pay" is picked

#### Scenario: Picked by hand
- **WHEN** the sender picks "You pay" on "looking for" and then changes the picks
- **THEN** "You pay" stays picked

#### Scenario: Selling to a have post
- **WHEN** Offer on names "doubles", paired with "hunting", the sender gives HyeRin 301Z #1203, asks for nothing and opens the top-up
- **THEN** "rin.trades pays" is picked and the amount is empty

#### Scenario: Then asking for an objekt
- **WHEN** the sender then adds an objekt from "doubles" under You get, with no payer picked and no amount typed
- **THEN** "You pay" is picked

### Requirement: Ask for one objekt of a post
Started from one collection of a Trade post's have or sale list, the builder SHALL be addressed to that post and ask for that collection under You get, as a copy the sender may ask for on that list: any copy where the list names the collection or hides its serials, else the first copy that list offers that can be sent, whichever of the partner's other lists also hold that copy. You get's picker SHALL open on that list. With no such copy, the pick SHALL show as one that can't be sent (see Picks that can't be sent).

#### Scenario: Collection entry
- **WHEN** the sender starts from SeoYeon 204Z on rin.trades's have list "doubles", which names the collection with no copy
- **THEN** You get holds any copy of SeoYeon 204Z from "doubles", and You get's picker opens on "doubles"

#### Scenario: Hidden serials
- **WHEN** "doubles" hides its serials
- **THEN** You get holds any copy of SeoYeon 204Z, with no serial shown

#### Scenario: Entries that name copies
- **WHEN** "doubles" names SeoYeon 204Z #12 and #40, and #12 is in an accepted trade still in progress
- **THEN** You get holds #40, and the sender MAY swap it for another copy in the picker

#### Scenario: Nothing left to ask for
- **WHEN** rin.trades no longer holds any copy of SeoYeon 204Z that "doubles" names
- **THEN** You get holds SeoYeon 204Z outlined as a pick that can't be sent, with its reason, and Send is disabled until it is removed

#### Scenario: While it looks
- **WHEN** the partner's lists are still loading
- **THEN** the asked objekt shows as loading, as a counter's any-copy ask does, and Send stays disabled

#### Scenario: Copy also on another list
- **WHEN** rin.trades names SeoYeon 204Z #12 on "doubles" and on "spares", which shows serials, and the sender starts from it on "spares"
- **THEN** You get holds #12 from "spares", not a copy in any serial

#### Scenario: One of two copies also on another list
- **WHEN** "spares" names SeoYeon 204Z #12 and then #40, both can be sent, #12 is also on "doubles", and the sender starts from SeoYeon 204Z on "spares"
- **THEN** You get holds #12

## ADDED Requirements

### Requirement: Copies and counts of the chosen post
What the builder shows and checks for a pick under You get SHALL be read through the list of the post chosen under Offer on, as the picker and the server read it, whatever other lists of the partner's hold the same copies. This covers whether a copy is on the post, how many copies any serial can take, and the trade ratio its entry asks. A pick by serial that the newly chosen post also offers by serial SHALL stay a pick that can be sent when Offer on changes.

#### Scenario: Any serial counts one post
- **WHEN** rin.trades hides serials, "doubles" names two SeoYeon 204Z copies and "spares" a third, Offer on names "spares", and the sender picks SeoYeon 204Z in any serial
- **THEN** the pick reads "Any serial · 1 available", as its tile in the picker does

#### Scenario: The post's last copy goes
- **WHEN** rin.trades then sells the copy on "spares" and the page reads their lists again
- **THEN** the pick is outlined as one that can't be sent, and Send is disabled until it is removed or Offer on changes to "doubles"

#### Scenario: Changing to a post with the same copy
- **WHEN** You get holds SeoYeon 204Z #12 from "doubles", "spares" also shows #12 by serial, and the sender changes Offer on to "spares"
- **THEN** #12 stays a pick that can be sent, with the ratio "spares" asks for it, if any

### Requirement: Picking back what they offered
In a counter, an objekt the partner offered in the countered offer SHALL count as their own offered objekt whenever it is under You get, also after the sender took it out and picked it again from a post. It SHALL not make the counter one that asks for something new, and SHALL need no post.

#### Scenario: Taken out and picked again
- **WHEN** rin.trades offers SeoYeon 204Z #12, which is also on their open post "doubles", their post "spares" is closed, and the user counters, removes #12, picks it again from "doubles", and gives an objekt that is on none of their Wants
- **THEN** the give is marked "Not on their Want" as refused and Send is disabled, as when #12 was never taken out

### Requirement: No linked profile
Make offer and Buy pressed by a signed-in person with no linked Cosmo profile SHALL say that a linked profile is needed to make offers, and SHALL offer the link steps with a way back to where they pressed it (see `web-cosmo-link` Way back after linking). Accept refused because a side has no linked profile SHALL say which side: the reader, with the link steps, or the other person, with no link.

#### Scenario: First purchase
- **WHEN** a signed-in person with no linked profile activates "Buy for $6.00" on rin.trades's post
- **THEN** they read "Link a Cosmo profile to make offers", and its button opens the link steps

#### Scenario: Message keeps its words
- **WHEN** the same person activates Message
- **THEN** they read "Link a Cosmo profile to send messages"

#### Scenario: The sender unlinked
- **WHEN** the user accepts an offer whose sender has since unlinked every profile
- **THEN** the refusal reads "The other person has no linked Cosmo profile anymore, so this offer can't be accepted", with no button to link one
