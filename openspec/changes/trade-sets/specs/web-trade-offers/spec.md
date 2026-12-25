# Spec Delta

## ADDED Requirements

### Requirement: Sets are asked for whole
An offer that newly asks for an objekt of a set SHALL ask for every objekt of it, on the list the offer is on; else it SHALL be refused as asking for part of a set, naming the objekts asked for, and nothing SHALL be sent. A set missing an objekt SHALL be refused too. Two sets in one offer SHALL each be checked alone. The rule follows the list the offer is on: a copy that is loose on that list MAY be asked for alone, whatever sets it is in elsewhere.

#### Scenario: Three of four
- **WHEN** an offer on "spares" asks for three objekts of a set of 4
- **THEN** it is refused as part of a set, naming the three, and nothing is sent

#### Scenario: All four and a loose one
- **WHEN** an offer asks for the four objekts of the set and one loose objekt of "spares"
- **THEN** it is sent

#### Scenario: One whole set, one partial
- **WHEN** an offer asks for all of one set and two of another set's four
- **THEN** it is refused, naming the two

#### Scenario: A set missing an objekt
- **WHEN** an offer asks for all four objekts of a set by serial, and the owner has sent one of them away
- **THEN** it is refused for that objekt, and one that asks for the three left is refused as part of a set

#### Scenario: Loose on another list
- **WHEN** Lynn 101Z #12 is in a set on "spares" and loose on "doubles", and the offer is on "doubles"
- **THEN** #12 can be asked for alone

#### Scenario: Ungrouped since
- **WHEN** the owner ungroups the set after the sender picked it
- **THEN** the offer is sent as one for loose objekts

#### Scenario: The number wanted
- **WHEN** an offer asks for a set of 4 that wants 6 and gives 1 objekt
- **THEN** it is sent: the number is never a reason to refuse

### Requirement: Sets where serials are hidden
On a list that hides its serials, an offer SHALL ask for a set by naming it, with any copy of each of its collections. An ask for any copy that names no set SHALL reach loose copies only, there and on lists that show serials: asking for more of a collection than the list holds loose, while a set holds the rest, SHALL be refused as part of a set. Such a refusal SHALL name collections, never a serial or which copy is in the set.

#### Scenario: A set by name
- **WHEN** an offer names the set and asks for any copy of each of its four collections
- **THEN** it is sent

#### Scenario: A loose copy beside the set
- **WHEN** "quiet sale" hides serials and holds Lynn 101Z once in a set and once loose, and an offer asks for one copy of it in any serial
- **THEN** it is sent, for the loose copy's price

#### Scenario: A serial the buyer knows
- **WHEN** a buyer knows the serial of a copy in the set from an earlier offer, and a request newly asks for that copy by its objekt id
- **THEN** the offer is refused as unlisted, with the same answer as for the loose copy or for a copy on no list

#### Scenario: One too many
- **WHEN** the same offer asks for two copies of Lynn 101Z in any serial and names no set
- **THEN** it is refused as part of a set, naming Lynn 101Z and no serial

### Requirement: Copies a set needs
An accepted ask for any copy promises one until its trade ends (see Hidden serials stay hidden in offers). A set SHALL not be asked for while a collection of it has fewer copies on the list, transferable, not reserved and not promised, than it takes. On a list that shows serials, an ask for any copy that names no set SHALL never reach a set's own copy. Where they are hidden, a set that can be asked for SHALL keep back the copies it takes, and one that can't SHALL keep back none.

#### Scenario: The set was sold
- **WHEN** "quiet sale" hides serials and its set of 4 is in an accepted trade, and another buyer opens the picker
- **THEN** the set's tile is disabled, and an offer that names the set is refused

#### Scenario: A loose copy beside a sold set
- **WHEN** a second copy of Lynn 101Z is loose on "quiet sale" beside that sold set
- **THEN** the picker reads "Any serial · 1 available" for Lynn 101Z, and an offer for it is sent

#### Scenario: Only the set's own copy is left
- **WHEN** "spares" shows its serials, one objekt of a set is in a trade, and the loose copy of Lynn 101Z beside that set is in a trade too
- **THEN** the picker offers no copy of Lynn 101Z, though the set still holds one

#### Scenario: The loose copy was sold
- **WHEN** the loose copy of Lynn 101Z was accepted as any copy, and the set is still free
- **THEN** the set can be asked for, and no loose Lynn 101Z is offered

### Requirement: Sets in a counter
Objekts the partner put up in the offer being countered SHALL be kept without the rest of their set, and SHALL count toward the set when the counter newly asks for another objekt of it. On a list that hides serials, only asks that name the set SHALL count toward it, and adding the set SHALL take out the kept objekts of its collections. What an owner gives in their own offer or counter SHALL never be checked against their sets. Accepting an offer SHALL not check sets again.

#### Scenario: The owner splits their own set
- **WHEN** a buyer asks for a set of 4, and the owner counters giving two of the four
- **THEN** the counter is sent

#### Scenario: Keeping what they offered
- **WHEN** the buyer counters that and keeps just those two
- **THEN** it is sent

#### Scenario: Asking for one more
- **WHEN** the buyer keeps those two and newly asks for a third
- **THEN** it is refused as part of a set; asking for all four is sent

#### Scenario: Asking for a loose one
- **WHEN** the buyer keeps those two and newly asks for a loose objekt of the same list
- **THEN** it is sent

#### Scenario: Where serials are hidden
- **WHEN** the list hides serials, and the buyer who was offered two of the four adds the whole set to the counter
- **THEN** the two leave You get, the set takes their place, and it is sent

#### Scenario: Grouped after the offer
- **WHEN** the owner groups objekts of which an open offer asks for some, then accepts that offer
- **THEN** the accept goes through

### Requirement: Set tile in the picker
You get's picker SHALL show each set of the list it is on as one tile above the objekts, with its name, its label and up to four thumbnails. One press SHALL add all its objekts, another SHALL take them all out. Its objekts SHALL not be offered one by one. A set SHALL show while any of its objekts passes the filters and search. A set with an objekt in a trade in progress, or too few copies left (see Copies a set needs), SHALL be disabled and say so. A set missing an objekt SHALL not show.

#### Scenario: Add and remove
- **WHEN** the sender presses "Set of 4 · $9.00", then presses it again
- **THEN** You get gains 4 objekts, then loses them

#### Scenario: Only what I want
- **WHEN** the sender turns on Only what I want, and a set holds Lynn 103Z, the one they want
- **THEN** the set shows whole, with Lynn 103Z as its front picture

#### Scenario: Reserved
- **WHEN** one of the four is in an accepted trade still in progress
- **THEN** the tile is disabled with the reason the objekt's own tile would show

#### Scenario: Keyboard and screen reader
- **WHEN** a sender reaches the tile by keyboard
- **THEN** it is one stop, named by its name, its label and its objekts, and its pressed state is announced

### Requirement: No room for a set
A set SHALL be added whole or not at all. When You get has less room than the set needs under the limit of 200, its tile SHALL be disabled and say so.

#### Scenario: 198 picked
- **WHEN** You get holds 198 objekts and the sender looks at a set of 4
- **THEN** its tile is disabled and reads "No room for all 4", and nothing is added in part

### Requirement: A set among the picks
Under You get a picked set SHALL show as one card with its name, its label, its objekts' names and one Remove for all of it. When any objekt can't be sent, the whole card SHALL be outlined with that reason, and Send SHALL stay disabled until it is removed. When the set is gone or holds other objekts now, but any it had is still on that list, the reason SHALL say to pick it again from that list. A set that only lost an objekt can't be picked again, so it SHALL read as not on their lists.

#### Scenario: Remove
- **WHEN** the sender presses Remove on the set's card
- **THEN** all four leave You get, and focus moves as after any removal

#### Scenario: Gone after a refresh
- **WHEN** the partner's lists are read again, and neither the set nor any of its objekts is on that list
- **THEN** the card is outlined as not on their lists, and Send is disabled

#### Scenario: Grouped again at another price
- **WHEN** the seller ungroups a set that is picked and groups the same objekts at $12.00, and "spares" is read again
- **THEN** the card reads "This set has changed. Pick it again from spares.", Send is disabled, and the picker shows the set at $12.00

### Requirement: Matches found only in a set
When the builder adds matches or a near match, a collection with a loose copy on the list SHALL be added as that copy. One found only in a set SHALL add the whole set: the first one that can be asked for, if there is room. A set SHALL be added once, however many matches it holds, and no loose copy SHALL be added of a collection an added set already brings.

#### Scenario: One match in a set
- **WHEN** the sender wants Lynn 103Z, which rin.trades offers only in a set of 4
- **THEN** the builder opens with the whole set under You get

#### Scenario: A loose copy exists
- **WHEN** Lynn 103Z is also loose on that list
- **THEN** the builder adds the loose copy and no set

#### Scenario: Loose on another list
- **WHEN** Lynn 103Z #7 is loose on "doubles" and in a set on "spares", and the builder opens on "spares"
- **THEN** the whole set is added, not #7 alone

#### Scenario: Two matches in one set
- **WHEN** the sender wants two objekts of the same set
- **THEN** the set is added once

### Requirement: Ask for a set, or for an objekt only in one
Started from a set, or from an objekt opened in one, the offer page SHALL ask for all of it. Started from one objekt and no set, it SHALL ask for a loose copy on that list; with none, for the whole set that holds it, and SHALL say that the objekt goes only as part of one. When the named set is gone or missing an objekt, it SHALL ask for the loose copy, never for another set; with no loose copy the pick SHALL show as one that can't be sent.

#### Scenario: From one objekt
- **WHEN** a link asks for Lynn 101Z from "spares" and names no set, and "spares" holds it only in a set of 4
- **THEN** You get holds the set of 4, with a line saying Lynn 101Z only goes as part of it

#### Scenario: From an objekt opened in the set
- **WHEN** the sender opens Lynn 101Z from a set of 4 on "spares", which also holds it loose, and presses the set's button
- **THEN** You get holds the set of 4 and no loose copy

#### Scenario: The set was ungrouped
- **WHEN** the link names a set that no longer exists and the objekt is now loose
- **THEN** You get holds the loose objekt

#### Scenario: Another set holds it
- **WHEN** the link names a set at $9.00 that no longer exists, and the objekt is now only in a set at $20.00
- **THEN** the pick can't be sent and says that the set has changed and to pick it again from that list, and the set at $20.00 is not added

### Requirement: A set in the asking total
In the asking total a picked set SHALL add its own price once, and its objekts' own prices SHALL not be read. Its objekts SHALL count as priced copies in "{counted} of {count}". A set with no price SHALL count all its objekts as copies with no price. An offer sent for sets SHALL store the same total, so the recipient's comparison uses it (see The recipient sees how the money compares).

#### Scenario: A set and a loose objekt
- **WHEN** You get holds a set of 4 at $9.00 and a loose objekt at $6.00
- **THEN** the line reads "Asking total: $15.00", and a purchase fills $15.00

#### Scenario: A set with no price
- **WHEN** You get holds a set of 4 with no price and a loose objekt at $6.00
- **THEN** the line reads "Asking total for 1 of 5: $6.00", and no amount is filled

#### Scenario: Priced at 0
- **WHEN** You get holds only a set priced at 0
- **THEN** no amount is filled, as for an objekt priced at 0

#### Scenario: On the seller's card
- **WHEN** a buyer sends $8.00 for a set of 4 at $9.00
- **THEN** the seller's card reads "$1.00 below your price of $9.00"

### Requirement: A set's number in the ask line
A picked set with a number wanted SHALL add that number to what they ask, in place of its objekts' own ratios, and SHALL make the ask line show. A set with no number SHALL add its objekts one by one, each at its own ratio. The offer SHALL store the same number.

#### Scenario: A set and a loose objekt
- **WHEN** You get holds a set of 4 that wants 6 and one loose objekt with no ratio, and the sender gives 2
- **THEN** the line reads "They ask 7 for these. You give 2."

#### Scenario: An even swap
- **WHEN** You get holds only a set of 4 with 4 as its number wanted, and the sender gives 2
- **THEN** the line reads "They ask 4 for these. You give 2.", though the set's label reads "Set of 4"

#### Scenario: No number, but a ratio on an objekt
- **WHEN** You get holds only a set of 4 with no number, one of its objekts has a ratio of 2, and the sender gives 2
- **THEN** the line reads "They ask 5 for these. You give 2.", as the set's label reads "Set of 4 · wants 5"

#### Scenario: No number
- **WHEN** You get holds only a set of 4 with no number, and none of its objekts carries a ratio
- **THEN** no line shows

### Requirement: The refusal for part of a set
When an offer is refused for asking for part of a set, the builder SHALL say which objekts go only as part of a set, and to add the whole set or take them out. It SHALL read the partner's lists again, keep every pick and the note, and outline the objekts named.

#### Scenario: Grouped while the page was open
- **WHEN** the owner groups four objekts while a sender has one of them picked, and the sender presses Send offer
- **THEN** the offer is not sent, the page names that objekt as part of a set, and the picker now shows the set's tile

## MODIFIED Requirements

### Requirement: Which copy a match adds
For You give, a match SHALL add the sender's copy with the highest serial they can send, preferring one in none of their other open offers. For You get, it SHALL ask for any serial where the partner listed the collection as any copy or on a list that hides serials, for the whole set where they offer it only in one, and otherwise for the partner's copy with the lowest serial they can send. A copy that isn't transferable or is reserved by a trade SHALL never be added.

#### Scenario: Highest serial given
- **WHEN** the sender holds SeoYeon 204Z #12 and #537, both sendable, and rin.trades wants 204Z
- **THEN** You give holds #537

#### Scenario: Copy in another open offer
- **WHEN** the sender's #537 is in their open offer to kaede.k and #12 is in none
- **THEN** You give holds #12

#### Scenario: Any serial asked
- **WHEN** rin.trades lists HaSeul 302Z as any copy on "doubles"
- **THEN** You get asks for one copy of 302Z, its tile showing any serial

#### Scenario: Lowest serial asked
- **WHEN** rin.trades lists HaSeul 302Z #88 and #140 by serial, both sendable
- **THEN** You get holds #88

### Requirement: The added-matches line
When matches were added, the status line SHALL say how many it added to each side, with Remove matches, its counts fixed when the builder opens, and SHALL say when not all fit a side, sets included. It SHALL be ink on the progress tint, led by the swap arrows, with its numbers in mono. With one side added it names that side only, and "from your match" for 1. From a post, or when a row's You get matches were taken from one post (see Row matches from one post), it starts "Added from {list}:".

#### Scenario: Line
- **WHEN** the builder opens with 3 under You give and 5 under You get from the matches
- **THEN** the line reads "Added 3 you give and 5 you get from your matches" with Remove matches

#### Scenario: One side only
- **WHEN** the matches add 2 under You give and nothing under You get
- **THEN** the line reads "Added 2 you give from your matches"

#### Scenario: One match
- **WHEN** the matches add 1 under You give and nothing under You get
- **THEN** the line reads "Added 1 you give from your match"

#### Scenario: One post's matches from a row
- **WHEN** a row's matches add 2 under You get from rin.trades's "doubles" and nothing under You give
- **THEN** the line reads "Added from doubles: 2 you get"

#### Scenario: More matched than fit
- **WHEN** 210 of the sender's collections match rin.trades's wants, and 5 of rin.trades's match the sender's
- **THEN** the line reads "Added 200 you give and 5 you get from your matches. Only 200 of the 210 that matched fit on You give."

#### Scenario: Sets fill the side
- **WHEN** 40 of the collections the sender wants are on the post, each only in a set of 10 of its own
- **THEN** the line reads "Added 200 you get from your matches. Only 20 of the 40 that matched fit on You get."
