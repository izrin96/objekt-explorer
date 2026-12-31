# Spec Delta

## ADDED Requirements

### Requirement: What picks come to under a post's ratio
On a have post whose ratio is any G for T, the picks under You get that follow it SHALL come to T of the sender's for every G of them, when their number is a multiple of G. The line under You get SHALL add to that each pick with its own ratio at that ratio, and each set at its number, or one for each of its objekts at that objekt's own ratio. It SHALL read "These for {asked} of yours. You give {given}.", in the words of What they ask for the picks.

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
Where a have post has a ratio and no sum can be told, the line under You get SHALL be the post's ratio alone, "Any 3 for 1 of yours.", with no count of what the sender gives. That is so with nothing under You get; when the picks that follow it are not a multiple of its first number; when an any-serial pick covers copies with different ratios; when a give has its own ratio on the post's Want; and when the Want's ratios could not be read.

#### Scenario: Not a multiple
- **WHEN** the post trades any 3 for 1 and the sender picks 4 that follow it, giving 1
- **THEN** the line reads "Any 3 for 1 of yours." and Send is as it was

#### Scenario: Fours, two picked
- **WHEN** the post trades any 4 for 4 and the sender picks 2
- **THEN** the line reads "Any 4 for 4 of yours."

#### Scenario: Nothing picked
- **WHEN** the sender opens the builder on a have post at any 3 for 1 and has picked nothing
- **THEN** the line reads "Any 3 for 1 of yours."

#### Scenario: A give they give more for
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 3, and the sender gives Xinyu 318Z for 2 objekts
- **THEN** the line under You get reads "Any 2 for 1 of yours.", with no sum, and the line under You give reads "3 of theirs for your Xinyu 318Z."

#### Scenario: Only a set with no number
- **WHEN** the post trades any 3 for 1 and You get holds only a set of 4 with no number and no ratio on its objekts
- **THEN** no line shows, since the set does not follow the post

#### Scenario: With a top-up
- **WHEN** the line is the post's ratio alone and the sender adds a top-up
- **THEN** the line stays as it is

### Requirement: Ratio chip on what you give
While Offer on names a have post, each objekt under You give SHALL carry the ratio its collection has on that post's Want (see Which want ratio a give takes) as a chip, "3:1", with "3 of theirs for your {objekt}" as its title and accessible name. That is so with or without a ratio of the post. One that follows the post's ratio, one past the want count, one that only rules with different ratios want, and in a counter or a fix one the partner asked for SHALL carry none.

#### Scenario: Post with a ratio
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 3 and Nien 205Z with none, and the sender gives both
- **THEN** Xinyu 318Z carries "3:1", read as "3 of theirs for your Xinyu 318Z", and Nien 205Z carries no chip

#### Scenario: Post with no ratio
- **WHEN** the post has no ratio, its Want has Xinyu 318Z at 3 and Nien 205Z with none, and the sender gives both for 1 objekt
- **THEN** the line reads "4 of theirs for these. You ask for 1.", and Xinyu 318Z alone carries "3:1"

#### Scenario: Past the want count
- **WHEN** the Want has Xinyu 318Z once, at 3, and the sender gives two copies
- **THEN** the first carries "3:1", and the second carries no chip and reads "They want 1"

#### Scenario: One for one
- **WHEN** the post trades any 2 for 1 and its Want has Xinyu 318Z at its own 1
- **THEN** Xinyu 318Z carries "1:1"

#### Scenario: Two rules differ
- **WHEN** one rule on the Want gives 2 for a collection and another gives 3, and the sender gives a copy of it
- **THEN** it carries no chip

#### Scenario: Offer on changes
- **WHEN** the sender changes Offer on to a sale post
- **THEN** no objekt under You give carries a ratio chip

#### Scenario: Asked for in the countered offer
- **WHEN** rin.trades asked for the user's Xinyu 318Z, and the user counters, still giving it
- **THEN** it carries no chip: rin.trades's own offer set its terms

### Requirement: A give with its own ratio is named
On a have post with a ratio, while exactly one objekt under You give that can be sent carries that chip, a line under You give SHALL name it: "3 of theirs for your Xinyu 318Z." With two or more, two copies of one collection included, the chips SHALL say it and no line SHALL show. The line under You get SHALL stay the post's ratio alone (see A post's ratio with no sum). In a counter no line SHALL show.

#### Scenario: Exactly one
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 3, and the sender gives Xinyu 318Z and Nien 205Z, which follows the post
- **THEN** the line under You give reads "3 of theirs for your Xinyu 318Z."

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
- **WHEN** an offer on a post at any 3 for 1 asked for 4 objekts and gives 1
- **THEN** the recipient's card reads "Your post: any 3 for 1 of theirs."

#### Scenario: Post edited after sending
- **WHEN** the owner then changes the post to any 2 for 1
- **THEN** the card still reads "Your post: any 3 for 1 of theirs."

#### Scenario: The sender's card
- **WHEN** the sender opens the conversation
- **THEN** their card has no such line, and the response carries none

## MODIFIED Requirements

### Requirement: Ratio hint in the builder
In the builder, a get-side item whose have-list entry has its own ratio, or follows a "Ratio for all" its list goes by, SHALL show the chip with "This one for N of yours", in the picker and however it was picked. One that follows the post's ratio SHALL show none. In the picker, a collection's tile SHALL carry the chip when every copy it stands for asks the same, and the serial dialog's header SHALL repeat it; otherwise each row SHALL carry its own. The hint SHALL NOT block sending.

#### Scenario: Picking an item with a ratio
- **WHEN** the viewer opens the builder with jinsoul.blue, whose have list holds Lynn SCO with ratio 2, and picks it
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

### Requirement: What they ask for the picks
While Offer on names a have post and an objekt under You get carries a ratio, the builder SHALL show one line under it: "These for {asked} of yours. You give {given}." {asked} SHALL be the sum of the picks' ratios, one with none counting as 1 unless the post has a ratio (see What picks come to under a post's ratio). {given} SHALL be the number under You give. A pick that can't be sent SHALL not count. With one objekt under You get it SHALL open "This one for {asked} of yours."

#### Scenario: Two at 1:2 and one with no ratio
- **WHEN** the sender picks A and B, each at ratio 2, and C with no ratio from rin.trades's "doubles", and gives 2 objekts
- **THEN** the line reads "These for 5 of yours. You give 2."

#### Scenario: Any-serial copies
- **WHEN** the sender picks 2 copies in any serial of a collection whose copies all ask ratio 2, and gives nothing
- **THEN** the line reads "These for 4 of yours. You give 0."

#### Scenario: One objekt
- **WHEN** You get holds one objekt at ratio 2 and You give holds 1
- **THEN** the line reads "This one for 2 of yours. You give 1."

#### Scenario: A give that is not on their Want
- **WHEN** the line reads "You give 1" and the sender adds an objekt marked "Not on their Want"
- **THEN** it reads "You give 2", and the objekt keeps its mark

#### Scenario: Picks change
- **WHEN** the line reads "These for 5 of yours. You give 2." and the sender removes A
- **THEN** it reads "These for 3 of yours. You give 2."

#### Scenario: A pick that can't be sent
- **WHEN** You get holds A and B at ratio 2, and B is in a trade in progress
- **THEN** B is outlined with its reason, and the line reads "This one for 2 of yours.", counting A alone

### Requirement: Top-up in the ask line
While the top-up holds an amount above 0, the line about what they ask SHALL name it after the count and SHALL give no amount: "You give {given} and a top-up." when the sender pays, "You give {given}, and they pay a top-up." when the partner pays. With nothing under You give and the sender paying, it SHALL read "You give only a top-up."

#### Scenario: Sender pays
- **WHEN** the picks ask 5, the sender gives 2 and adds a top-up of 10 USD paid by them
- **THEN** the line reads "These for 5 of yours. You give 2 and a top-up."

#### Scenario: Only a top-up
- **WHEN** the picks ask 5 and the sender gives no objekt and a top-up of 10 USD
- **THEN** the line reads "These for 5 of yours. You give only a top-up."

#### Scenario: Partner pays
- **WHEN** the picks ask 2 for one objekt, the sender gives 3 and sets the partner as payer of a top-up
- **THEN** the line reads "This one for 2 of yours. You give 3, and they pay a top-up."

### Requirement: What they'd give for yours
While Offer on names a have post that has no ratio, and an objekt under You give carries one on that post's Want, the builder SHALL show one line under You give: "{count} of theirs for these. You ask for {asked}." {count} SHALL be the sum of those ratios, a give with none counting as 1, and {asked} the number of objekts under You get. With one objekt under You give it SHALL open "{count} of theirs for this one." It SHALL name a top-up as the line about what they ask does.

#### Scenario: One give at 3:1
- **WHEN** rin.trades's "hunting", the Want of "doubles", gives 3 for SeoYeon 204Z, and the sender gives one SeoYeon 204Z for one objekt with no ratio
- **THEN** the line reads "3 of theirs for this one. You ask for 1."

#### Scenario: Ratio and none
- **WHEN** the sender gives X at 3:1 and Y with no ratio, and asks for 2 objekts with no ratio
- **THEN** the line reads "4 of theirs for these. You ask for 2."

#### Scenario: Asking for money too
- **WHEN** the sender gives X at 3:1 and Y with no ratio, asks for 1 objekt and sets the partner as payer of a top-up
- **THEN** the line reads "4 of theirs for these. You ask for 1 and a top-up."

#### Scenario: Asking only for money
- **WHEN** the sender gives X at 3:1 and Y with no ratio, asks for no objekt and sets the partner as payer of a top-up
- **THEN** the line reads "4 of theirs for these. You ask for only a top-up."

#### Scenario: Adding money
- **WHEN** the sender gives X at 3:1 and Y with no ratio, asks for 5 objekts with no ratio and pays a top-up
- **THEN** the line reads "4 of theirs for these. You ask for 5, and you pay a top-up."

### Requirement: Which want ratio a give takes
A give's want ratio SHALL be the one its collection has on the Want of the post under Offer on. An entry added by hand SHALL win over a rule; entries by hand that differ SHALL give the highest. When only rules want the collection and they differ, the line SHALL not show. The ratio SHALL apply to as many copies as the collection's want count (see `web-lists` Want count); each further copy SHALL count as 1. A Want that takes no swaps SHALL give no ratio.

#### Scenario: Past the want count
- **WHEN** "hunting" wants SeoYeon 204Z 3 times at 2:1, and the sender gives four copies for 1 objekt
- **THEN** the line reads "7 of theirs for these. You ask for 1.", and the fourth copy reads "They want 3"

#### Scenario: By hand and through a rule
- **WHEN** "hunting" holds Lynn SCO by hand with no ratio and also through a rule at 2:1, and the sender gives only Lynn SCO
- **THEN** no line shows

#### Scenario: Added by hand twice
- **WHEN** "hunting" holds SeoYeon 204Z by hand twice, at 2:1 and at 3:1, and the sender gives two copies for 1 objekt
- **THEN** the line reads "6 of theirs for these. You ask for 1."

#### Scenario: Two rules differ
- **WHEN** one rule on "hunting" gives 2 for a collection and another gives 3, and the sender gives a copy of it
- **THEN** no line shows

#### Scenario: Set rule
- **WHEN** a set rule on "hunting" gives 2 for each objekt, and the sender gives a set of 4 for 5 objekts
- **THEN** the line reads "8 of theirs for these. You ask for 5."

#### Scenario: Buying only
- **WHEN** "hunting" is open to selling only and one of its entries carries ratio 2
- **THEN** a give of that collection carries no want ratio

### Requirement: No line about ratios
On a post with no ratio, the builder SHALL show neither line about ratios when no objekt on either side carries one; when objekts on both sides do; when an any-serial pick covers copies with different ratios; and when the Want's ratios could not be read. Whatever the post's ratio, it SHALL show none on a sale or Buy post, for an offer on no post, and in a counter. While ratios load after a change under You give, the line SHALL stay as it was.

#### Scenario: No ratios
- **WHEN** the sender swaps 1 objekt for 3 and none carries a ratio
- **THEN** no line about ratios shows

#### Scenario: Ratios on both sides
- **WHEN** You get holds A at 1:2 and You give holds X, which their Want gives 3 for
- **THEN** no line shows, A keeps its chip, and X carries "3:1"

#### Scenario: Any serial with different ratios
- **WHEN** You get holds A at ratio 2 and one any-serial pick whose copies ask 2, 3 and none
- **THEN** no line shows

#### Scenario: A give is added
- **WHEN** the line reads "These for 5 of yours. You give 1." and the sender adds an objekt with no ratio on their Want
- **THEN** the line goes straight to "These for 5 of yours. You give 2.", without disappearing between the two

#### Scenario: The Want can't be read
- **WHEN** You get holds A at ratio 2, You give holds X, and reading the Want's ratios fails
- **THEN** no line shows, and the offer can be sent

#### Scenario: Sale post that takes swaps
- **WHEN** Offer on names rin.trades's sale list "spares", whose Want gives 2 for X, and the sender gives X
- **THEN** no line about ratios shows

#### Scenario: Counter on a post with a ratio
- **WHEN** the user counters rin.trades's offer, and "doubles" is in a post at any 3 for 1
- **THEN** no line about ratios shows

#### Scenario: Counter
- **WHEN** the user counters rin.trades's offer and asks for one more objekt at ratio 2 on "doubles"
- **THEN** no line shows, and the added objekt carries its chip

### Requirement: The ratio line only informs
Neither line about ratios SHALL disable Send, ask for confirmation, or change a pick or the top-up, on a post open or closed to other offers. Both SHALL use the same neutral text at, above and below the number. The server SHALL refuse no offer for giving fewer than asked, or because it could not work out what was asked.

#### Scenario: Below on a closed post
- **WHEN** "doubles" is closed to other offers, the line reads "These for 5 of yours. You give 1.", and the sender presses Send offer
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
- **WHEN** an offer on a post at any 3 for 1 asks for 4 objekts that follow it
- **THEN** it keeps 3 for 1 and no number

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

### Requirement: The recipient sees what they asked
On an offer that keeps a number asked, the recipient's full card SHALL read "Your post: these for {asked} of theirs. They give {given}.", {given} being the objekts under You get, and "this one for" when it asks for one objekt. When the sender pays a top-up it SHALL end "and a top-up.", or "They give only a top-up." with no objekts; when the recipient would pay, "and want a top-up." The wording and tone SHALL be the same above, at and below the number.

#### Scenario: Below
- **WHEN** the offer kept 5 and gives the recipient 2 objekts
- **THEN** the card reads "Your post: these for 5 of theirs. They give 2."

#### Scenario: Equal and above
- **WHEN** the offer kept 5 and gives 5, and another kept 5 and gives 7
- **THEN** the cards read "Your post: these for 5 of theirs. They give 5." and "Your post: these for 5 of theirs. They give 7."

#### Scenario: With a top-up
- **WHEN** the offer kept 5, gives 2 and carries a top-up paid by the sender
- **THEN** the card reads "Your post: these for 5 of theirs. They give 2 and a top-up.", and the top-up shows as before

#### Scenario: Nothing given
- **WHEN** the offer kept 5 and brings neither objekts nor money
- **THEN** the card reads "Your post: these for 5 of theirs. They give 0."

### Requirement: Who sees the comparison, and where
The line about what the recipient asked, or their price, SHALL show on the recipient's full card at every status, and in the confirmation that Accept opens, when it opens one. The server SHALL not send it to the sender. No collapsed card, trade page, My trades row or notification SHALL show it, and it SHALL never open a confirmation of its own.

#### Scenario: The sender's card
- **WHEN** the sender opens the conversation holding the offer they sent on "doubles"
- **THEN** their card has no line about what was asked, and the response that loads it carries none

#### Scenario: Lopsided accept
- **WHEN** the recipient presses Accept on an offer of 1 objekt for 5 whose card reads "Your post: these for 10 of theirs. They give 1."
- **THEN** the confirmation opens as before and also reads "Your post: these for 10 of theirs. They give 1."

#### Scenario: Below the ask, not lopsided
- **WHEN** the card reads "Your post: these for 5 of theirs. They give 2." and gives away 3 objekts, and the recipient presses Accept
- **THEN** the offer is accepted on one press

#### Scenario: After the accept
- **WHEN** the recipient expands the accepted offer's card
- **THEN** it still reads "Your post: these for 5 of theirs. They give 2.", and the trade page shows no such line

#### Scenario: Sent before this existed
- **WHEN** the recipient opens an offer that keeps nothing of the ask
- **THEN** its card is as it was, with no line and no gap

### Requirement: A set's number in the ask line
A picked set with a number wanted SHALL add that number to what they ask, in place of its objekts' own ratios, and SHALL make the ask line show. A set with no number SHALL add its objekts one by one, each at its own ratio. A set SHALL never follow the post's ratio. The offer SHALL store the same number.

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
- **WHEN** You get holds only a set of 4 with no number, and none of its objekts carries a ratio
- **THEN** no line shows
