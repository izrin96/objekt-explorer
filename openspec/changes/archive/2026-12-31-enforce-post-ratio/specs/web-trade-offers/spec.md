# Spec Delta

## ADDED Requirements

### Requirement: A new offer meets the post's ratio
A new offer on a have post with a ratio of its own SHALL give at least as many objekts as the picks ask for (see What picks come to under a post's ratio), whether the post is open or closed to other offers. One that gives fewer SHALL be refused and nothing SHALL be stored. Giving more SHALL be allowed. The post's ratio and the lists as they are when the offer is sent SHALL decide.

#### Scenario: Short
- **WHEN** "doubles" is in a post at any 1 for 2, and a request asks for 3 objekts that follow it and gives 4
- **THEN** the offer is refused, and nothing is sent

#### Scenario: Enough, and more
- **WHEN** the same offer gives 6, or 7
- **THEN** it is sent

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
- **WHEN** the owner typed 1 and 1 for the post, and an offer asks for 3 objekts and gives 1
- **THEN** it is sent

#### Scenario: Only an own ratio
- **WHEN** the post has no ratio, Lynn 312Z has its own ratio 10, and an offer asks for Lynn and gives 1
- **THEN** it is sent

#### Scenario: A post from before
- **WHEN** a post keeps "Ratio for all" on both its lists and its owner never set one ratio, and an offer gives fewer than either
- **THEN** it is sent

### Requirement: A give with its own ratio in the sum
On a have post with a ratio, a give the post's Want has at its own ratio N SHALL take N of the picks that follow the post, and the other gives SHALL meet the post's ratio for the picks left. Where N is at least what the post gives for one of the sender's, the give SHALL count as an ordinary one instead when the picks then ask for fewer. Copies past the want count SHALL count as ordinary ones.

#### Scenario: One give for five
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 5, and the sender gives Xinyu 318Z alone for 5 objekts
- **THEN** the line reads "These for 1 of yours. You give 1.", and the offer is sent

#### Scenario: Two more picks
- **WHEN** the sender asks for 7 and still gives Xinyu 318Z alone
- **THEN** the picks ask for 2, Xinyu and one more, and the offer is refused

#### Scenario: Worth less than the post's ratio
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 1, and the sender gives it alone for 2 objekts
- **THEN** the offer is refused, since Xinyu 318Z takes 1 and the other asks for one more

#### Scenario: Never worse than an ordinary give
- **WHEN** the post trades any 4 for 4, its Want has Xinyu 318Z at its own 1, and the sender gives Xinyu 318Z and 3 others for 4 objekts
- **THEN** the offer is sent

### Requirement: Nothing refused when the sum is unclear
On a post with a ratio, an offer SHALL never be refused for giving too few when no sum can be told (see A post's ratio with no sum). The offer page SHALL then leave Send as it was.

#### Scenario: Own numbers on both sides
- **WHEN** the post trades any 2 for 1, the sender asks for Lynn 312Z at its own 10 and gives Xinyu 318Z, which the Want has at its own 3
- **THEN** the offer is sent

#### Scenario: A set and a give with its own ratio
- **WHEN** the sender asks for a set and gives Xinyu 318Z, which the Want has at its own 3
- **THEN** the offer is sent

#### Scenario: Copies that ask different ratios
- **WHEN** the sender asks for any copy of Lynn 301A, whose copies on the list ask 2, 3 and none, and gives 1
- **THEN** the offer is sent

#### Scenario: Rules that disagree
- **WHEN** one rule on the Want gives 2 for a collection and another gives 3, and the sender gives a copy of it
- **THEN** the offer is sent

#### Scenario: The Want can't be read
- **WHEN** the server fails to read the Want's ratios for an offer that gives an objekt
- **THEN** the offer is sent

### Requirement: A top-up the sender pays meets the ratio
An offer with a top-up above 0 that the sender pays SHALL never be refused for giving too few objekts, whatever the amount or the currency. A top-up the other person would pay SHALL not count.

#### Scenario: Sender pays
- **WHEN** the picks ask for 6, and the sender gives 1 and pays 0.01 USD
- **THEN** the offer is sent

#### Scenario: Only money
- **WHEN** the picks ask for 6, and the sender gives no objekt and pays 10 USD
- **THEN** the offer is sent

#### Scenario: The owner would pay
- **WHEN** the picks ask for 6, and the sender gives 1 and asks the owner to pay 10 USD
- **THEN** the offer is refused

### Requirement: Answers are not held to the ratio
An offer that answers an open offer of the other person SHALL never be refused for giving too few, whether it is sent from Counter or from Make offer. So the post's owner is never held to a ratio, and neither person is once the owner has countered.

#### Scenario: The owner counters
- **WHEN** mina offers on jinsoul.blue's post, and jinsoul.blue counters, asking for one more objekt of mina's own post at any 1 for 2
- **THEN** the counter is sent

#### Scenario: Countering the owner's counter
- **WHEN** mina counters that counter, giving fewer than jinsoul.blue's ratio asks
- **THEN** it is sent

#### Scenario: From Make offer
- **WHEN** jinsoul.blue's counter is open, and mina opens Make offer on the post and gives fewer than it asks
- **THEN** Send is on, nothing says that objekts are missing, and the offer is sent as a counter

#### Scenario: Their offer ended first
- **WHEN** jinsoul.blue withdraws the counter before mina presses Send
- **THEN** mina's offer is a new one, and it is refused

### Requirement: Replacing an offer under a ratio
An offer that replaces the sender's own open offer SHALL be held to the post's ratio as any new offer, also when the other person had countered before it. When it is refused, the open offer SHALL stay open.

#### Scenario: Replaced after the ratio went up
- **WHEN** mina's open offer gives 1 for 1 objekt, the owner then sets the post to any 1 for 2, and mina sends another that gives 1 for 1
- **THEN** it is refused, and mina's first offer stays open

#### Scenario: Replacing one's own counter
- **WHEN** mina's open offer is a counter to jinsoul.blue's counter, and mina replaces it from Make offer with one below the ratio
- **THEN** it is refused, and the counter stays open

### Requirement: A fix under a post's ratio
A fix SHALL meet the ratio of its post as any new offer, unless the other person sent an offer earlier in the same exchange: the cancelled offer itself, the offer it countered, or one that a cancelled offer of the exchange was a fix of. A fix that asks only for objekts it keeps, which the other person had offered or already sent, SHALL not be held to the ratio either.

#### Scenario: The sender fixes a first offer
- **WHEN** mina's first offer gave 2 for 1 on a post at any 1 for 2, she traded one of the two, and she fixes it without a replacement
- **THEN** Send is off and the page says that 1 more is missing

#### Scenario: Nothing left to give
- **WHEN** everything mina gave has gone
- **THEN** the empty You give box reads as in any fix, and Send is off until she adds enough or a top-up

#### Scenario: The owner fixes it
- **WHEN** jinsoul.blue, the post's owner, fixes mina's cancelled offer
- **THEN** the ratio of no post holds back the fix

#### Scenario: The owner had countered
- **WHEN** jinsoul.blue countered, mina's counter to it is cancelled over an objekt, and mina fixes it below the ratio
- **THEN** the offer is sent

#### Scenario: A fix of a fix
- **WHEN** mina's fix of jinsoul.blue's counter is cancelled over an objekt too, and mina fixes that one
- **THEN** it is not held to the ratio

#### Scenario: Sent before Accept
- **WHEN** the post trades any 1 for 5 and has Lynn 312Z at its own 1, mina offers 1 for it, jinsoul.blue sends it before accepting, the offer is cancelled since mina's give went elsewhere, and she fixes it with 1 other objekt for Lynn 312Z
- **THEN** Send is on, and the offer is sent

#### Scenario: Sent before Accept, and one more
- **WHEN** she also asks for another objekt of the post in that fix, still giving 1
- **THEN** it is held to the ratio

### Requirement: Offers already sent keep their terms
An open offer SHALL stay as it is when the ratio of its post changes, and Accept SHALL never check a ratio.

#### Scenario: The ratio goes up
- **WHEN** an open offer gives 1 for 1 objekt, and the owner sets the post to any 1 for 2
- **THEN** the offer stays open, and the owner can accept it

### Requirement: What is missing is said beside Send
While an offer that is held to the ratio gives too few, the offer page SHALL show directly above the line that says when the offer expires: "They ask for {asked} of yours. Add {missing} more, or pay a top-up." Send SHALL be off and SHALL be described by that line to a screen reader. Both SHALL follow the picks and the top-up, with the numbers of the line under You get.

#### Scenario: Two missing
- **WHEN** the post trades any 1 for 2 and the sender picks 3 and gives 4
- **THEN** the line under You get reads "These for 6 of yours. You give 4.", the page reads "They ask for 6 of yours. Add 2 more, or pay a top-up." above Send, and Send is off

#### Scenario: Enough added
- **WHEN** the sender adds 2 objekts
- **THEN** the line above Send goes, and Send is on

#### Scenario: Top-up paid instead
- **WHEN** the sender types a top-up of 5 USD that they pay
- **THEN** the line above Send goes, and Send is on

#### Scenario: Top-up opened, no amount yet
- **WHEN** the sender opens a top-up they pay and leaves the amount empty
- **THEN** the page asks for an amount above 0, as on any offer

#### Scenario: Keyboard and screen reader
- **WHEN** a keyboard user reaches Send while 2 are missing
- **THEN** Send takes focus, is read as unavailable with the line about what is missing, and pressing it sends nothing

#### Scenario: On a phone
- **WHEN** the sender is on a phone, where Send stays at the bottom of the screen
- **THEN** the line is on screen above Send

### Requirement: Refused under a ratio that changed
When the server refuses an offer for giving too few, the offer page SHALL keep every pick, the top-up and the note, and SHALL say "This post asks for more than you give. Add objekts or pay a top-up, then send again." It SHALL read the partner's posts and Want again, so that the ratio, the line under You get and what is missing show as they are now.

#### Scenario: Changed while the page was open
- **WHEN** the sender picks 1 and gives 1 on a post at no ratio, the owner sets it to any 1 for 2, and the sender presses Send
- **THEN** the offer is not sent, the picks stay, the message shows, and the page then reads "This one for 2 of yours. You give 1." with 1 more missing

#### Scenario: Lowered again
- **WHEN** the owner then removes the ratio and the page has read the post again
- **THEN** Send is on

### Requirement: The refusal tells no ratio
A refusal for giving too few SHALL carry only its reason: no number, ratio, objekt or serial. On a list that hides serials an offer SHALL be refused only by ratios that the offer page shows for the collection as a whole.

#### Scenario: What a refusal holds
- **WHEN** an offer on "quiet haves", which hides serials, is refused for giving too few
- **THEN** the response names the reason alone

#### Scenario: Copies that differ stay unknown
- **WHEN** the copies of Lynn 301A on "quiet haves" ask different ratios, and a sender asks for any copy with 1, 2 and then 3 objekts
- **THEN** none is refused for giving too few, so nothing tells which ratios the copies ask

## RENAMED Requirements

- FROM: `### Requirement: The ratio line only informs`
- TO: `### Requirement: Ratio lines on a post with no ratio only inform`

## MODIFIED Requirements

### Requirement: Ratio hint in the builder
In the builder, a get-side item whose have-list entry has its own ratio, or follows a "Ratio for all" its list goes by, SHALL show the chip with "This one for N of yours", in the picker and however it was picked. One that follows the post's ratio SHALL show none. In the picker, a collection's tile SHALL carry the chip when every copy it stands for asks the same, and the serial dialog's header SHALL repeat it; otherwise each row SHALL carry its own. The hint alone SHALL NOT block sending.

#### Scenario: Picking an item with a ratio
- **WHEN** the viewer opens the builder with jinsoul.blue, whose post has no ratio and whose have list holds Lynn SCO with ratio 2, and picks it
- **THEN** the tile reads "1:2" with "This one for 2 of yours", and the offer can be sent with any number of items on the give side

#### Scenario: No ratio
- **WHEN** a picked item's entry has no ratio
- **THEN** no chip shows

#### Scenario: Every copy asks the same ratio
- **WHEN** rin.trades's have list "doubles" asks ratio 2 for Lynn 312Z #301, #455 and #1290
- **THEN** the Lynn 312Z tile reads "Choose from 3 serials" with the "1:2" chip, and the serial dialog's header carries the same chip

#### Scenario: Post with a ratio
- **WHEN** "doubles" is in a post at any 3 for 1, Lynn 312Z has its own ratio 10 and KimLip 108Z none
- **THEN** Lynn's tile carries "1:10" and KimLip's carries no chip

#### Scenario: Copies ask different ratios
- **WHEN** "doubles", which sets no ratio of its own, asks ratio 2 for KimLip 108Z #133 and none for KimLip 108Z #540
- **THEN** the KimLip 108Z tile carries no chip, the row for #133 in the serial dialog carries "1:2", the row for #540 carries none, and once picked the #133 card carries "1:2"

#### Scenario: Picked by Make offer for this objekt
- **WHEN** rin.trades's have list "quiet haves" hides serials and asks ratio 2 for its one SeoYeon 204Z, and the sender activates Make offer for this objekt on it
- **THEN** the SeoYeon 204Z card under You get reads "Any serial" and carries "1:2"

#### Scenario: Same copy on two have lists
- **WHEN** Lynn 312Z #301 is on "doubles" at ratio 2 and on the have list "grails" at none, and the sender changes Offer on from "doubles" to "grails" and picks #301 there
- **THEN** its card carries no chip

#### Scenario: Kept in a counter
- **WHEN** rin.trades offered Lynn 312Z #301, which "doubles" lists at ratio 2, and the user counters, keeping it under You get
- **THEN** its card carries no chip: rin.trades's own offer set its terms

### Requirement: Ratio lines on a post with no ratio only inform
On a post with no ratio of its own, neither line about ratios SHALL disable Send, ask for confirmation, or change a pick or the top-up, whether the post is open or closed to other offers, and the server SHALL refuse no offer for giving fewer than asked. On every post, both lines SHALL use the same neutral text at, above and below the number, and the server SHALL refuse no offer because it could not work out what was asked.

#### Scenario: Below on a closed post
- **WHEN** "doubles" is closed to other offers and its post has no ratio, the line reads "These for 5 of yours. You give 1.", and the sender presses Send offer
- **THEN** the offer is sent

#### Scenario: Same tone
- **WHEN** the sender goes from giving 1 to giving 5 where they ask 5
- **THEN** only the number in the line changes: no colour, icon or added word

### Requirement: What an offer keeps of the ask
When an offer that is not a counter is sent on a have or sale post, the server SHALL store what the post's owner asked for the picks then, worked out from the post, never from the request. On a have post that is what the line under You get shows, its number or else the post's ratio, and nothing with no line or no objekt asked for. On a sale post it is the total of the picks with a single price, its currency, and how many have none, or nothing with no objekt asked for.

#### Scenario: Post edited after sending
- **WHEN** an offer was sent when the picks asked 5, and the owner then sets every ratio on the post to 1:1
- **THEN** the owner's card still reads "Your post: these for 5 of theirs. They give 2."

#### Scenario: The post's ratio kept
- **WHEN** an offer on a post at any 3 for 1 asks for any copy of a collection whose copies ask different ratios
- **THEN** it keeps 3 for 1 and no number

#### Scenario: Uneven picks
- **WHEN** an offer on a post at any 3 for 1 asks for 4 objekts that follow it and gives 2
- **THEN** it keeps the number 2

#### Scenario: Price edited after sending
- **WHEN** an offer paying 12.00 USD was sent on picks priced 12.00 USD, and the seller then raises them to 15.00
- **THEN** the seller's card still reads "Matches your price"

#### Scenario: Counter
- **WHEN** the owner counters that offer, or the sender counters the counter
- **THEN** the counter keeps nothing of the ask

#### Scenario: Number sent by the browser
- **WHEN** a request to send an offer carries a number asked or a price of its own
- **THEN** it is ignored, and the stored number is the server's

#### Scenario: Only gives on a sale post
- **WHEN** an offer on the sale list "spares", which takes swaps, gives X and asks for no objekt
- **THEN** it is sent and keeps nothing of the ask

#### Scenario: The Want can't be read at Send
- **WHEN** the picks ask 5, the sender gives 2, and the server fails to read the Want's ratios
- **THEN** the offer is sent and keeps nothing of the ask

#### Scenario: Offer on no post
- **WHEN** an offer is on no post, or on a Buy post
- **THEN** it keeps nothing of the ask

### Requirement: The ask never identifies a hidden copy
On a list that hides serials, the builder SHALL receive ratios per collection only, never tied to an objekt id or serial. What an offer keeps SHALL be totals for the whole offer. An any-serial pick whose copies ask different ratios SHALL leave no number kept: on a post with a ratio the offer SHALL keep that ratio, and on one with none nothing. One whose copies ask different prices SHALL count among those with no single price.

#### Scenario: What the builder receives
- **WHEN** the sender opens the builder on "quiet haves", which hides serials and asks different ratios for its three Lynn 301A
- **THEN** the response says that the copies of Lynn 301A ask different ratios, and holds no objekt id or serial of that list

#### Scenario: Mixed prices kept as a count
- **WHEN** an offer asks for one ChaeYeon 105Z in any serial, whose copies ask 5,000 and 8,000 KRW
- **THEN** the offer keeps no amount and one pick with no single price

#### Scenario: Mixed ratios on a post with a ratio
- **WHEN** "quiet haves" is in a post at any 1 for 2, and an offer asks for one Lynn 301A in any serial
- **THEN** the offer keeps any 1 for 2, and no number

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
- **WHEN** an offer on a post with no ratio asks for a set of 4 that wants 6 and gives 1 objekt
- **THEN** it is sent: the number is a reason to refuse only on a post with a ratio (see A new offer meets the post's ratio)

### Requirement: A set's number in the ask line
A picked set with a number wanted SHALL add that number to what they ask, in place of its objekts' own ratios, and SHALL make the ask line show. A set with no number SHALL add its objekts one by one, each at its own ratio. A set SHALL never follow the post's ratio, but on a post with one it SHALL make the line show even with no number and no ratio on its objekts. The offer SHALL store the same number.

#### Scenario: A set and a loose objekt
- **WHEN** You get holds a set of 4 that wants 6 and one loose objekt with no ratio, and the sender gives 2
- **THEN** the line reads "These for 7 of yours. You give 2."

#### Scenario: An even swap
- **WHEN** You get holds only a set of 4 with 4 as its number wanted, and the sender gives 2
- **THEN** the line reads "These for 4 of yours. You give 2.", though the set's label reads "Set of 4"

#### Scenario: No number, but a ratio on an objekt
- **WHEN** You get holds only a set of 4 with no number, one of its objekts has a ratio of 2, and the sender gives 2
- **THEN** the line reads "These for 5 of yours. You give 2.", as the set's label reads "Set of 4 · wants 5"

#### Scenario: No number
- **WHEN** the post has no ratio, You get holds only a set of 4 with no number, and none of its objekts carries a ratio
- **THEN** no line shows

#### Scenario: No number, on a post with a ratio
- **WHEN** the post trades any 3 for 1, You get holds only that set, and the sender gives 2
- **THEN** the line reads "These for 4 of yours. You give 2."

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

### Requirement: A post's ratio with no sum
Where a have post has a ratio and no sum can be told, the line under You get SHALL be the post's ratio alone, "Any 3 for 1 of yours.", with no count of what the sender gives. That is so with nothing under You get; when an any-serial pick covers copies with different ratios; when a give has its own ratio on the post's Want and You get holds a set or an objekt with its own ratio; when rules on the Want give different ratios for a give; and when the Want's ratios could not be read.

#### Scenario: Not a multiple
- **WHEN** the post trades any 3 for 1 and the sender picks 4 that follow it, giving 1
- **THEN** there is a sum, since a started round counts as full: the line reads "These for 2 of yours. You give 1."

#### Scenario: Fours, two picked
- **WHEN** the post trades any 4 for 4 and the sender picks 2
- **THEN** there is a sum, and the line opens "These for 4 of yours."

#### Scenario: Nothing picked
- **WHEN** the sender opens the builder on a have post at any 3 for 1 and has picked nothing
- **THEN** the line reads "Any 3 for 1 of yours."

#### Scenario: A give they give more for
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 3, and the sender gives Xinyu 318Z for 2 objekts
- **THEN** there is a sum: the line under You get reads "These for 1 of yours. You give 1.", and the line under You give reads "3 of theirs for your Xinyu 318Z."

#### Scenario: Own numbers on both sides
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 3, and the sender gives Xinyu 318Z for Lynn 312Z, at its own 2, and one that follows the post
- **THEN** the line under You get reads "Any 2 for 1 of yours.", with no sum, and the line under You give reads "3 of theirs for your Xinyu 318Z."

#### Scenario: Any serial with different ratios
- **WHEN** the post trades any 2 for 1 and an any-serial pick covers copies that ask 2, 3 and none
- **THEN** the line reads "Any 2 for 1 of yours." and Send is as it was

#### Scenario: Only a set with no number
- **WHEN** the post trades any 3 for 1 and You get holds only a set of 4 with no number and no ratio on its objekts
- **THEN** there is a sum, one for each objekt of the set: the line opens "These for 4 of yours."

#### Scenario: With a top-up
- **WHEN** the line is the post's ratio alone and the sender adds a top-up
- **THEN** the line stays as it is

### Requirement: A give with its own ratio is named
On a have post with a ratio, while exactly one objekt under You give that can be sent carries that chip, a line under You give SHALL name it: "3 of theirs for your Xinyu 318Z." With two or more, two copies of one collection included, the chips SHALL say it and no line SHALL show. The line under You get SHALL count it (see A give with its own ratio in the sum). In a counter no line SHALL show.

#### Scenario: Exactly one
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 3, and the sender gives Xinyu 318Z and Nien 205Z, which follows the post
- **THEN** the line under You give reads "3 of theirs for your Xinyu 318Z."

#### Scenario: Beside the sum
- **WHEN** the sender gives those two for 5 objekts that follow the post
- **THEN** the line under You get reads "These for 2 of yours. You give 2.", since Xinyu 318Z takes 3 and Nien 205Z the other 2

#### Scenario: Two
- **WHEN** the sender adds SeoYeon 204Z, which the Want has at its own 4
- **THEN** the line under You give goes, and the two carry "3:1" and "4:1"

#### Scenario: Two copies, wanted once
- **WHEN** the Want has Xinyu 318Z once, at its own 3, and the sender gives two copies
- **THEN** the line reads "3 of theirs for your Xinyu 318Z.", since the ratio covers one of them

#### Scenario: Two copies, wanted twice
- **WHEN** the Want has Xinyu 318Z twice, at its own 3, and the sender gives two copies
- **THEN** both carry "3:1" and no line shows under You give

#### Scenario: With a top-up
- **WHEN** the line shows and the sender adds a top-up
- **THEN** the line stays as it is

#### Scenario: The Want can't be read
- **WHEN** reading the Want's ratios fails
- **THEN** no chip and no line show under You give, and the offer can be sent

### Requirement: The recipient sees their post's ratio
On an offer that keeps the post's ratio and no number, the recipient's full card SHALL read "Your post: any 3 for 1 of theirs.", with no count beside it, wherever and whenever a number asked would show (see Who sees the comparison, and where).

#### Scenario: Uneven picks
- **WHEN** an offer on a post at any 3 for 1 asked for 4 objekts and gives 2
- **THEN** the recipient's card reads "Your post: these for 2 of theirs. They give 2.", since it keeps a number

#### Scenario: No sum
- **WHEN** an offer on a post at any 3 for 1 asked for any copy of a collection whose copies ask different ratios, and gives 1
- **THEN** the recipient's card reads "Your post: any 3 for 1 of theirs."

#### Scenario: Uneven picks sent before
- **WHEN** an offer sent before uneven picks had a sum asked for 4 objekts and keeps 3 for 1
- **THEN** its card still reads "Your post: any 3 for 1 of theirs."

#### Scenario: Post edited after sending
- **WHEN** the owner then changes the post to any 2 for 1
- **THEN** the card still reads "Your post: any 3 for 1 of theirs."

#### Scenario: The sender's card
- **WHEN** the sender opens the conversation
- **THEN** their card has no such line, and the response carries none

### Requirement: A side a fix leaves empty
A fix SHALL open also when nothing is left on one side or on both. While the presser would give objekts or money and get neither, the empty You get box SHALL read "You get nothing in this offer now. Add a replacement or money." While they would get objekts or money and give neither, the empty You give box SHALL read "You give nothing in this offer now. Add a replacement or money." The text SHALL stand in place of the box's own. See When an empty side was empty before.

#### Scenario: Nothing left to get
- **WHEN** mina gives two objekts for #301, #301 was traded, and mina presses Fix this offer
- **THEN** the You get box reads "You get nothing in this offer now. Add a replacement or money.", no other line repeats it, and Send works

#### Scenario: Nothing left to give
- **WHEN** mina gives #80 for #301 on a post with no ratio, she traded #80 in another offer, and she presses Fix this offer
- **THEN** the You give box reads "You give nothing in this offer now. Add a replacement or money." in place of the hint to buy with money alone, and Send works

#### Scenario: Money covers the side
- **WHEN** that offer also had mina pay 5,000 KRW, or she types an amount to pay
- **THEN** the You give box reads as on any offer

#### Scenario: Replacement added
- **WHEN** she adds an objekt to the empty side
- **THEN** the objekt shows in place of the text

#### Scenario: Nothing left at all
- **WHEN** a one for one offer is fixed after both objekts went
- **THEN** both boxes read as on any offer, and Send is disabled until an objekt is added

#### Scenario: Not a fix
- **WHEN** a new offer or a counter has the same picks
- **THEN** its empty side reads as before
