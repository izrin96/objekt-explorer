# Spec Delta

## MODIFIED Requirements

### Requirement: Ratio hint in the builder
In the builder, a get-side item drawn from an entry of the partner's have list that carries a ratio, its own or its list's, SHALL show the ratio chip with "They ask N for this", in the picker and however it was picked. In the picker, a collection's tile SHALL carry the chip when every copy it stands for asks the same ratio, and the serial dialog's header SHALL repeat it; otherwise each row SHALL carry its own. The hint SHALL NOT block sending or change what the builder adds on opening.

#### Scenario: Picking an item with a ratio
- **WHEN** the viewer opens the builder with jinsoul.blue, whose have list holds Lynn SCO with ratio 2, and picks it
- **THEN** the tile reads "1:2" with "They ask 2 for this", and the offer can be sent with any number of items on the give side

#### Scenario: No ratio
- **WHEN** a picked item's entry has no ratio
- **THEN** no chip shows

#### Scenario: Every copy asks the same ratio
- **WHEN** rin.trades's have list "doubles" asks ratio 2 for Lynn 312Z #301, #455 and #1290
- **THEN** the Lynn 312Z tile reads "Choose from 3 serials" with the "1:2" chip, and the serial dialog's header carries the same chip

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

## ADDED Requirements

### Requirement: Ratio of an any-serial ask
An any-serial tile, control or pick SHALL carry the ratio chip only when every copy it can take from the list under Offer on asks the same ratio. When they differ, an objekt with no ratio counting as different, it SHALL carry none.

#### Scenario: Copies agree
- **WHEN** "quiet haves" hides serials and asks ratio 2 for each of its three Lynn 301A, and the sender picks two in any serial
- **THEN** the pick carries "1:2"

#### Scenario: Copies differ
- **WHEN** "quiet haves" asks ratio 2 for one Lynn 301A, 3 for another and none for a third, and the sender picks one in any serial
- **THEN** neither the tile nor the pick carries a chip

### Requirement: What they ask for the picks
While Offer on names a have post and at least one objekt under You get carries a ratio, the builder SHALL show one line under You get: "They ask {asked} for these. You give {given}." {asked} SHALL be the sum of the picks' ratios, a pick with no ratio counting as 1. {given} SHALL be the number of objekts under You give, on the post's Want or not. A pick that can't be sent, on either side, SHALL not count. With exactly one objekt under You get, the line SHALL open "They ask {asked} for this."

#### Scenario: Two at 1:2 and one with no ratio
- **WHEN** the sender picks A and B, each at ratio 2, and C with no ratio from rin.trades's "doubles", and gives 2 objekts
- **THEN** the line reads "They ask 5 for these. You give 2."

#### Scenario: Any-serial copies
- **WHEN** the sender picks 2 copies in any serial of a collection whose copies all ask ratio 2, and gives nothing
- **THEN** the line reads "They ask 4 for these. You give 0."

#### Scenario: One objekt
- **WHEN** You get holds one objekt at ratio 2 and You give holds 1
- **THEN** the line reads "They ask 2 for this. You give 1."

#### Scenario: A give that is not on their Want
- **WHEN** the line reads "You give 1" and the sender adds an objekt marked "Not on their Want"
- **THEN** it reads "You give 2", and the objekt keeps its mark

#### Scenario: Picks change
- **WHEN** the line reads "They ask 5 for these. You give 2." and the sender removes A
- **THEN** it reads "They ask 3 for these. You give 2."

#### Scenario: A pick that can't be sent
- **WHEN** You get holds A and B at ratio 2, and B is in a trade in progress
- **THEN** B is outlined with its reason, and the line reads "They ask 2 for this.", counting A alone

### Requirement: Top-up in the ask line
While the top-up holds an amount above 0, the line about what they ask SHALL name it after the count and SHALL give no amount: "You give {given} and a top-up." when the sender pays, "You give {given}, and they pay a top-up." when the partner pays. With nothing under You give and the sender paying, it SHALL read "You give only a top-up."

#### Scenario: Sender pays
- **WHEN** the picks ask 5, the sender gives 2 and adds a top-up of 10 USD paid by them
- **THEN** the line reads "They ask 5 for these. You give 2 and a top-up."

#### Scenario: Only a top-up
- **WHEN** the picks ask 5 and the sender gives no objekt and a top-up of 10 USD
- **THEN** the line reads "They ask 5 for these. You give only a top-up."

#### Scenario: Partner pays
- **WHEN** the picks ask 2 for one objekt, the sender gives 3 and sets the partner as payer of a top-up
- **THEN** the line reads "They ask 2 for this. You give 3, and they pay a top-up."

### Requirement: What they'd give for yours
While Offer on names a have post and at least one objekt under You give carries a ratio on that post's Want, the builder SHALL show one line under You give: "They'd give {count} for these. You ask for {asked}." {count} SHALL be the sum of those ratios, a give with none counting as 1, and {asked} the number of objekts under You get. With exactly one objekt under You give it SHALL open "They'd give {count} for this." It SHALL name a top-up as the line about what they ask does.

#### Scenario: One give at 3:1
- **WHEN** rin.trades's "hunting", the Want of "doubles", gives 3 for SeoYeon 204Z, and the sender gives one SeoYeon 204Z for one objekt with no ratio
- **THEN** the line reads "They'd give 3 for this. You ask for 1."

#### Scenario: Ratio and none
- **WHEN** the sender gives X at 3:1 and Y with no ratio, and asks for 2 objekts with no ratio
- **THEN** the line reads "They'd give 4 for these. You ask for 2."

#### Scenario: Asking for money too
- **WHEN** the sender gives X at 3:1 and Y with no ratio, asks for 1 objekt and sets the partner as payer of a top-up
- **THEN** the line reads "They'd give 4 for these. You ask for 1 and a top-up."

#### Scenario: Asking only for money
- **WHEN** the sender gives X at 3:1 and Y with no ratio, asks for no objekt and sets the partner as payer of a top-up
- **THEN** the line reads "They'd give 4 for these. You ask for only a top-up."

#### Scenario: Adding money
- **WHEN** the sender gives X at 3:1 and Y with no ratio, asks for 5 objekts with no ratio and pays a top-up
- **THEN** the line reads "They'd give 4 for these. You ask for 5, and you pay a top-up."

### Requirement: Which want ratio a give takes
A give's want ratio SHALL be the one its collection has on the Want of the post under Offer on. An entry added by hand SHALL win over a rule; entries by hand that differ SHALL give the highest. When only rules want the collection and they differ, the line SHALL not show. The ratio SHALL apply to as many copies as the collection's want count (see `web-lists` Want count); each further copy SHALL count as 1. A Want that takes no swaps SHALL give no ratio.

#### Scenario: Past the want count
- **WHEN** "hunting" wants SeoYeon 204Z 3 times at 2:1, and the sender gives four copies for 1 objekt
- **THEN** the line reads "They'd give 7 for these. You ask for 1.", and the fourth copy reads "They want 3"

#### Scenario: By hand and through a rule
- **WHEN** "hunting" holds Lynn SCO by hand with no ratio and also through a rule at 2:1, and the sender gives only Lynn SCO
- **THEN** no line shows

#### Scenario: Added by hand twice
- **WHEN** "hunting" holds SeoYeon 204Z by hand twice, at 2:1 and at 3:1, and the sender gives two copies for 1 objekt
- **THEN** the line reads "They'd give 6 for these. You ask for 1."

#### Scenario: Two rules differ
- **WHEN** one rule on "hunting" gives 2 for a collection and another gives 3, and the sender gives a copy of it
- **THEN** no line shows

#### Scenario: Set rule
- **WHEN** a set rule on "hunting" gives 2 for each objekt, and the sender gives a set of 4 for 5 objekts
- **THEN** the line reads "They'd give 8 for these. You ask for 5."

#### Scenario: Buying only
- **WHEN** "hunting" is open to selling only and one of its entries carries ratio 2
- **THEN** a give of that collection carries no want ratio

### Requirement: No line about ratios
The builder SHALL show neither line about ratios when no objekt on either side carries one; when objekts on both sides do; when an any-serial pick covers copies with different ratios; while Offer on names a sale post or a Buy post; for an offer on no post; in a counter; and when the Want's ratios of the gives could not be read. While they load after a change under You give, the line SHALL stay as it was until they are read, and none SHALL appear where none showed.

#### Scenario: No ratios
- **WHEN** the sender swaps 1 objekt for 3 and none carries a ratio
- **THEN** no line about ratios shows

#### Scenario: Ratios on both sides
- **WHEN** You get holds A at 1:2 and You give holds X, which their Want gives 3 for
- **THEN** no line shows, and A keeps its chip

#### Scenario: Any serial with different ratios
- **WHEN** You get holds A at ratio 2 and one any-serial pick whose copies ask 2, 3 and none
- **THEN** no line shows

#### Scenario: A give is added
- **WHEN** the line reads "They ask 5 for these. You give 1." and the sender adds an objekt with no ratio on their Want
- **THEN** the line goes straight to "They ask 5 for these. You give 2.", without disappearing between the two

#### Scenario: The Want can't be read
- **WHEN** You get holds A at ratio 2, You give holds X, and reading the Want's ratios fails
- **THEN** no line shows, and the offer can be sent

#### Scenario: Sale post that takes swaps
- **WHEN** Offer on names rin.trades's sale list "spares", whose Want gives 2 for X, and the sender gives X
- **THEN** no line about ratios shows

#### Scenario: Counter
- **WHEN** the user counters rin.trades's offer and asks for one more objekt at ratio 2 on "doubles"
- **THEN** no line shows, and the added objekt carries its chip

### Requirement: The ratio line only informs
Neither line about ratios SHALL disable Send, ask for confirmation, or change a pick or the top-up, on a post open or closed to other offers. Both SHALL use the same neutral text at, above and below the number. The server SHALL refuse no offer for giving fewer than asked, or because it could not work out what was asked.

#### Scenario: Below on a closed post
- **WHEN** "doubles" is closed to other offers, the line reads "They ask 5 for these. You give 1.", and the sender presses Send offer
- **THEN** the offer is sent

#### Scenario: Same tone
- **WHEN** the sender goes from giving 1 to giving 5 where they ask 5
- **THEN** only the number in the line changes: no colour, icon or added word

### Requirement: What an offer keeps of the ask
When an offer that is not a counter is sent on a have or sale post, the server SHALL store with it what the post's owner asked for the picks at that moment. On a have post that is the number the line about what they ask shows, and nothing when that line would not show. On a sale post it is the total of the picks that have a single price, its currency, and how many have none, or nothing when no objekt is asked for. The server SHALL work it out from the post, never from the request.

#### Scenario: Post edited after sending
- **WHEN** an offer was sent when the picks asked 5, and the owner then sets every ratio on the post to 1:1
- **THEN** the owner's card still reads "You asked 5, they give 2"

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
On an offer that keeps a number asked, the recipient's full card SHALL read "You asked {asked}, they give {given}", {given} being the objekts under You get. When the sender pays a top-up it SHALL end "and a top-up", or read "they give only a top-up" with no objekts; when the recipient would pay, "and want a top-up". The wording and tone SHALL be the same above, at and below the number.

#### Scenario: Below
- **WHEN** the offer kept 5 and gives the recipient 2 objekts
- **THEN** the card reads "You asked 5, they give 2"

#### Scenario: Equal and above
- **WHEN** the offer kept 5 and gives 5, and another kept 5 and gives 7
- **THEN** the cards read "You asked 5, they give 5" and "You asked 5, they give 7"

#### Scenario: With a top-up
- **WHEN** the offer kept 5, gives 2 and carries a top-up paid by the sender
- **THEN** the card reads "You asked 5, they give 2 and a top-up", and the top-up shows as before

#### Scenario: Nothing given
- **WHEN** the offer kept 5 and brings neither objekts nor money
- **THEN** the card reads "You asked 5, they give 0"

### Requirement: The recipient sees how the money compares
On an offer that keeps a total with every pick priced, brings no objekts and carries a top-up paid by the sender in the same currency, the recipient's full card SHALL read "Matches your price", "{difference} below your price of {total}" or "{difference} above your price of {total}", in one neutral tone.

#### Scenario: Equal
- **WHEN** the picks asked 12.00 USD and the sender pays 12.00 USD
- **THEN** the card reads "Matches your price"

#### Scenario: Below
- **WHEN** the picks asked 12.00 USD and the sender pays 10.00 USD
- **THEN** the card reads "$2.00 below your price of $12.00", with no warning colour

#### Scenario: Above
- **WHEN** the picks asked 12.00 USD and the sender pays 15.00 USD
- **THEN** the card reads "$3.00 above your price of $12.00"

#### Scenario: A difference too small to show
- **WHEN** the picks asked 14,000 KRW and the sender pays 14,000.40 KRW
- **THEN** the card reads "Matches your price"

#### Scenario: Another name for the same currency
- **WHEN** the list's currency is written "WON", the picks asked 14,000 and the sender pays 14,000 KRW
- **THEN** the card reads "Matches your price"

### Requirement: A price with no verdict
On an offer that keeps a total with every pick priced, the recipient's full card SHALL read "You asked {total}", with no comparison, when the top-up is in another currency, when the offer also brings objekts, or when the recipient would pay the top-up. An offer that brings neither objekts nor money SHALL show no line about the price beside what the card already says about no price being named.

#### Scenario: Another currency
- **WHEN** the picks asked 12.00 USD and the sender pays 15,000 KRW
- **THEN** the card reads "You asked $12.00", and the top-up shows as before

#### Scenario: Money and objekts
- **WHEN** the picks asked 12.00 USD and the sender pays 5.00 USD and gives 1 objekt
- **THEN** the card reads "You asked $12.00"

#### Scenario: Objekts only
- **WHEN** the picks asked 12.00 USD and the sender gives 2 objekts and no money
- **THEN** the card reads "You asked $12.00"

#### Scenario: They ask for the price
- **WHEN** the sender asks for a price and sends the offer with no money and no objekts
- **THEN** the card says that no price was named and shows no second line about the price

### Requirement: Picks with no single price on the card
When some picks of an offer on a sale post had no single price, being QYOP, unpriced or any-serial copies at different prices, the recipient's full card SHALL give no verdict. It SHALL read "{count} of {total} had no single price. The rest come to {amount}.", counting copies. With none priced it SHALL read "None of these had a single price.", or "This objekt had no single price." for one. An offer that brings neither objekts nor money SHALL show none of these.

#### Scenario: Some without
- **WHEN** an offer paying 15.00 USD asks for 5 objekts, 3 of them priced at 3.00 USD, one QYOP and one with no price
- **THEN** the card reads "2 of 5 had no single price. The rest come to $9.00."

#### Scenario: None priced
- **WHEN** an offer paying 15.00 USD asks for 2 QYOP objekts
- **THEN** the card reads "None of these had a single price."

#### Scenario: Any serial at different prices
- **WHEN** an offer paying 5,000 KRW asks for one ChaeYeon 105Z in any serial from "quiet sale", whose copies ask 5,000 and 8,000 KRW
- **THEN** the card reads "This objekt had no single price."

### Requirement: Who sees the comparison, and where
The line about what the recipient asked, or their price, SHALL show on the recipient's full card at every status, and in the confirmation that Accept opens, when it opens one. The server SHALL not send it to the sender. No collapsed card, trade page, My trades row or notification SHALL show it, and it SHALL never open a confirmation of its own.

#### Scenario: The sender's card
- **WHEN** the sender opens the conversation holding the offer they sent on "doubles"
- **THEN** their card has no line about what was asked, and the response that loads it carries none

#### Scenario: Lopsided accept
- **WHEN** the recipient presses Accept on an offer of 1 objekt for 5 whose card reads "You asked 10, they give 1"
- **THEN** the confirmation opens as before and also reads "You asked 10, they give 1"

#### Scenario: Below the ask, not lopsided
- **WHEN** the card reads "You asked 5, they give 2" and gives away 3 objekts, and the recipient presses Accept
- **THEN** the offer is accepted on one press

#### Scenario: After the accept
- **WHEN** the recipient expands the accepted offer's card
- **THEN** it still reads "You asked 5, they give 2", and the trade page shows no such line

#### Scenario: Sent before this existed
- **WHEN** the recipient opens an offer that keeps nothing of the ask
- **THEN** its card is as it was, with no line and no gap

### Requirement: The ask never identifies a hidden copy
On a list that hides serials, the builder SHALL receive ratios per collection only, never tied to an objekt id or serial. What an offer keeps SHALL be totals for the whole offer. An any-serial pick whose copies ask different ratios SHALL leave nothing kept, and one whose copies ask different prices SHALL count among those with no single price.

#### Scenario: What the builder receives
- **WHEN** the sender opens the builder on "quiet haves", which hides serials and asks different ratios for its three Lynn 301A
- **THEN** the response says that the copies of Lynn 301A ask different ratios, and holds no objekt id or serial of that list

#### Scenario: Mixed prices kept as a count
- **WHEN** an offer asks for one ChaeYeon 105Z in any serial, whose copies ask 5,000 and 8,000 KRW
- **THEN** the offer keeps no amount and one pick with no single price
