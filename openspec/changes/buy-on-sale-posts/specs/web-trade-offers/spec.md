# Spec Delta

## ADDED Requirements

### Requirement: You pay on a sale post
An offer is a purchase while Offer on names a sale post, You give holds nothing and the offer is not a counter. For a purchase, the builder SHALL show an open section headed "You pay" in place of the top-up, with an amount and a currency, and no choice of who pays: the sender pays. The currency SHALL start as the sale post's when it has a rate, else as the sender's own (see When exchange rates are missing). The section SHALL always say that payment happens outside the site and is not verified.

#### Scenario: Opened from a sale post
- **WHEN** the sender, whose currency is USD, chooses Make offer on this post on rin.trades's sale post "spares", in KRW, with no match
- **THEN** "You pay" is open with an empty amount in KRW, there is no Add a money top-up, and Send offer is disabled because nothing is picked

#### Scenario: A post that also takes swaps
- **WHEN** Offer on names a sale post paired with a want list, and You give holds nothing
- **THEN** "You pay" shows, as on a post that only sells

#### Scenario: Have post
- **WHEN** Offer on names rin.trades's have list "doubles"
- **THEN** the builder shows Add a money top-up, closed, and no "You pay"

#### Scenario: A counter
- **WHEN** the sender counters an offer, and Offer on names a sale post
- **THEN** the builder shows the top-up, as the countered offer had it, and no "You pay"

#### Scenario: While the prices load
- **WHEN** the page opens from a sale post and the partner's lists are still loading
- **THEN** "You pay" shows a placeholder for its fields, and the offer can't be sent yet, matches or not

### Requirement: The amount follows the picks
In "You pay", the amount SHALL be the asking total and SHALL follow it as the picks change, until the sender edits it. It SHALL fill only when every You get copy that can be sent has one price, the sale post's currency has a rate, and the total is above 0 and within the top-up's limit. Otherwise a followed amount SHALL be blank: a part of the picks' prices is never filled in. An amount the sender typed SHALL never be changed by the site.

#### Scenario: From one priced objekt
- **WHEN** the sender starts from SeoYeon 204Z on "spares", listed at 6,000 KRW
- **THEN** the amount reads 6,000 in KRW with no press, and Send offer sends 6,000 KRW paid by the sender

#### Scenario: Another priced pick
- **WHEN** the amount follows at 6,000 KRW and the sender adds JiWoo 207Z #221 at 3,000 KRW
- **THEN** the amount reads 9,000

#### Scenario: A pick with no price
- **WHEN** the amount follows at 9,000 KRW and the sender adds HyeRin 301Z #1203, which is QYOP
- **THEN** the amount is blank, the line reads "Asking total for 2 of 3: 9,000 KRW", and removing #1203 fills 9,000 again

#### Scenario: Matches from a sale post
- **WHEN** the builder opens with 3 priced matches from "spares" under You get and nothing under You give
- **THEN** the amount is their total

#### Scenario: Hidden serials at different prices
- **WHEN** You get holds an any-serial ChaeYeon 105Z from a post that hides serials, whose copies ask 5,000 KRW and 8,000 KRW
- **THEN** the amount is blank and the card reads "5,000 KRW–8,000 KRW"

#### Scenario: Priced at 0
- **WHEN** every copy picked is listed at 0 KRW
- **THEN** the amount is blank, no "Use" button shows, and the section asks for an amount or to ask for their price, without saying that the seller set no price

### Requirement: Editing the amount
Changing the amount SHALL stop it following the picks. Changing the currency SHALL also stop it: a followed amount SHALL then be blank, since the same number in another currency is another price, and a typed amount SHALL stay. Focusing the field and leaving it unchanged SHALL not stop it. The sender follows the total again with the button beside it (see Offer the asking total).

#### Scenario: Typed below the total
- **WHEN** the amount follows at 9,000 KRW, the sender types 8,000, and then adds a pick at 3,000 KRW
- **THEN** the amount stays 8,000, the line reads "Asking total: 12,000 KRW", and "Use 12,000 KRW" shows beside it

#### Scenario: Following again
- **WHEN** the sender presses "Use 12,000 KRW" and then removes the 3,000 KRW pick
- **THEN** the amount reads 9,000

#### Scenario: Another currency
- **WHEN** the amount follows at 9,000 KRW and the sender changes the currency to USD
- **THEN** the amount is blank in USD, and the offer can't be sent until the sender types one, uses the total or asks for a price

#### Scenario: Cleared
- **WHEN** the sender empties a followed amount
- **THEN** it stays blank while the picks change, and "Use {amount}" shows beside the total

### Requirement: Name your price
While the amount in "You pay" is blank and You get holds a copy that can be sent, the section SHALL ask for an amount and, when that is the cause, say that the seller set no one price for the picks, that only some have one, or that the currency has no rate. Sending SHALL need an amount above 0 or Ask for their price; an attempt without either SHALL move focus to the amount and say what is missing.

#### Scenario: QYOP
- **WHEN** the sender starts from HyeRin 301Z #1203, which "spares" lists as QYOP
- **THEN** the amount is blank in KRW, and the section says rin.trades hasn't set one price for it and asks for an amount

#### Scenario: Some priced
- **WHEN** 4 of the 5 copies picked have a price, adding up to 13,000 KRW
- **THEN** the line reads "Asking total for 4 of 5: 13,000 KRW", and the section asks for one amount for all 5

#### Scenario: No rate
- **WHEN** "spares" is priced in a code that has no rate, and the sender's currency is USD
- **THEN** the line shows the total in that code, the amount is blank in USD, and the section says there is no rate and asks for a currency and an amount

#### Scenario: Send with a blank amount
- **WHEN** the amount is blank and the sender presses Send offer
- **THEN** nothing is sent, focus is on the amount, and the field says to enter an amount above 0

### Requirement: When exchange rates are missing
While the exchange rates "You pay" needs are loading, it SHALL show a placeholder for its fields, and the offer SHALL not be sendable. When they can't be loaded, the amount SHALL be blank in the sale post's currency, and the section SHALL say that exchange rates can't be loaded right now, never that the currency has no rate. The sender SHALL still be able to send an amount typed in that currency, or to press Ask for their price. A sale post in USD needs no rates.

#### Scenario: Loading
- **WHEN** the sender opens the page from an objekt at 9,000 KRW and the rates have not arrived
- **THEN** "You pay" shows a placeholder and Send offer is disabled, and 9,000 in KRW shows once they arrive

#### Scenario: Failed, and an amount typed
- **WHEN** the rates can't be loaded, and the sender types 9,000
- **THEN** the amount reads 9,000 in KRW, and Send offer sends 9,000 KRW

#### Scenario: Failed, and no amount
- **WHEN** the rates can't be loaded, and the sender presses "Ask for their price", then Send offer
- **THEN** the offer is sent with no top-up

#### Scenario: Loaded after all
- **WHEN** the rates arrive after a failure, and the sender has not changed the amount
- **THEN** the amount fills with the asking total

### Requirement: Ask for their price
While the amount in "You pay" is blank and You get holds a copy that can be sent, the section SHALL offer "Ask for their price". Pressing it SHALL replace the fields with a line saying that no price is sent and that the seller will see so, and "Name a price", which brings the fields back. The offer SHALL then send with no money. The choice SHALL stay while the picks change, and end when Offer on changes.

#### Scenario: Ask
- **WHEN** You get holds a QYOP pick and the sender presses "Ask for their price", then Send offer
- **THEN** the offer is sent with no top-up

#### Scenario: Name a price after all
- **WHEN** the sender presses "Name a price"
- **THEN** the fields come back, focus is on the amount, and it follows the picks again

#### Scenario: Every pick priced
- **WHEN** the amount is filled with the asking total
- **THEN** "Ask for their price" does not show, and it shows once the sender empties the amount

### Requirement: Money when the purchase changes
When You give gains its first objekt, "You pay" SHALL become the top-up. An amount the site filled SHALL go and the top-up SHALL be closed, or blank if the sender or a near match had opened it; a typed amount SHALL stay, paid by the sender. When You give is empty again, the amount SHALL follow the picks, unless the sender typed one. When Offer on changes, a typed amount SHALL stay with its currency, and a filled one SHALL be worked out again for the new post, or go when that post does not sell.

#### Scenario: Adding an objekt to swap
- **WHEN** the amount follows at 9,000 KRW and the sender adds JinSoul 101A under You give
- **THEN** the builder shows Add a money top-up, closed, "Use 9,000 KRW" sits beside the total under You get, and Send offer sends no money

#### Scenario: Adding an objekt after typing
- **WHEN** the sender typed 8,000 KRW and adds JinSoul 101A under You give
- **THEN** the top-up is open with 8,000 KRW and "You pay" picked

#### Scenario: Taking it out again
- **WHEN** the amount was filled, and the sender adds JinSoul 101A under You give and removes it
- **THEN** "You pay" is back and the amount follows the picks

#### Scenario: Another objekt in its place
- **WHEN** a swap gives one objekt and holds no money, and the sender removes that objekt and adds another
- **THEN** the top-up is closed and holds no amount

#### Scenario: Undo after Remove matches
- **WHEN** the builder opened with matches on both sides and no money, the sender added a priced pick of their own, pressed Remove matches, and presses Undo
- **THEN** the matches are back, and the top-up is closed and holds no amount

#### Scenario: No amount yet
- **WHEN** the amount is blank and the sender adds an objekt under You give
- **THEN** the builder shows Add a money top-up, closed, and the offer can be sent with no money

#### Scenario: To a have post
- **WHEN** the amount follows at 9,000 KRW and the sender changes Offer on to "doubles"
- **THEN** the top-up is closed and holds no amount

#### Scenario: To another sale post
- **WHEN** the amount follows and the sender changes Offer on to the sale post "bulk"
- **THEN** the picks from "spares" can't be sent, the amount is blank in the currency of "bulk", and it fills from picks the sender then adds from "bulk"

#### Scenario: A typed amount
- **WHEN** the sender typed 8,000 KRW and changes Offer on to "doubles"
- **THEN** the top-up is open with 8,000 KRW

### Requirement: Money the other person was to pay
An amount typed with the other person as payer SHALL never become the sender's payment. While the offer is a purchase, "You pay" SHALL show what it would if nothing had been typed. When You give gains an objekt again, the top-up SHALL be back with that amount, currency and payer, unless the sender changed the money in "You pay" meanwhile.

#### Scenario: The objekt is taken out
- **WHEN** the sender gives an objekt on "spares", types 5,000 KRW with "rin.trades pays", and removes that objekt, while You get holds picks at 9,000 KRW
- **THEN** "You pay" reads 9,000 in KRW and follows the picks

#### Scenario: And put back
- **WHEN** the sender then adds an objekt under You give
- **THEN** the top-up is open with 5,000 KRW and "rin.trades pays" picked

#### Scenario: From a Buy post
- **WHEN** the sender types 5,000 KRW with "rin.trades pays" on the Buy post "looking for", changes Offer on to "spares", empties You give, and picks an objekt at 6,000 KRW
- **THEN** "You pay" reads 6,000 KRW

### Requirement: What the asking total is for
The asking total SHALL come from the prices the builder last read. The builder SHALL send no price and no total with the offer, only the money the sender offers. The total SHALL neither warn nor stop an offer below it, and a price the seller changes afterwards SHALL not change what the server accepts.

#### Scenario: Below the total
- **WHEN** the line reads "Asking total: 14,000 KRW" and the sender types and sends 10,000 KRW
- **THEN** the offer is sent with no warning, and holds 10,000 KRW

#### Scenario: The seller changes the price
- **WHEN** the seller raises a price after the sender's page read it, and the sender sends the amount the page shows
- **THEN** the offer is sent with that amount

### Requirement: The asking total in the viewer's currency
When the viewer's currency (see `web-market` Currency preference) differs from the list's and both have a rate, the asking total's line SHALL also show the total in the viewer's currency, marked "≈", as Market's listing table shows a listing's converted price.

#### Scenario: Viewer's currency beside it
- **WHEN** the viewer's currency is USD and the line reads "Asking total: 14,000 KRW"
- **THEN** the line also shows the total in USD after "≈"

### Requirement: Offer to buy title
While the offer is a purchase (see You pay on a sale post), the page's title SHALL read "Offer to buy from {name}"; otherwise it SHALL read as before. The button that sends SHALL read "Send offer" either way. Focus SHALL stay where it is when the title changes.

#### Scenario: From a listing
- **WHEN** the sender opens the offer page from rin.trades's Market listing
- **THEN** the title reads "Offer to buy from rin.trades" from the first frame, and the button reads "Send offer"

#### Scenario: Becoming a swap
- **WHEN** the sender adds an objekt under You give
- **THEN** the title reads "New offer to rin.trades", and focus does not move to it

### Requirement: Leaving with a filled amount
An amount the site filled SHALL not count as a draft (see Closing after matches were added), and neither SHALL pressing Ask for their price. An amount the sender typed SHALL count, also while a purchase hides it (see Money the other person was to pay).

#### Scenario: Untouched
- **WHEN** the sender opens the page from an objekt at 6,000 KRW, the amount fills, and they activate Back
- **THEN** the page is left without asking to discard

#### Scenario: Typed
- **WHEN** the sender changes that amount to 5,000 and activates Back
- **THEN** it asks to discard, as for any draft

### Requirement: Who a top-up starts with
A top-up SHALL start with the other person as payer when the sender hands objekts over for money: while Offer on names a Buy post, and in a counter that gives objekts and asks for none. Otherwise it SHALL start with the sender. The payer SHALL follow this until the sender picks one or types an amount.

#### Scenario: Selling to a Buy post
- **WHEN** Offer on names rin.trades's Buy post "looking for", the sender gives HyeRin 301Z #1203 and opens the top-up
- **THEN** "rin.trades pays" is picked and the amount is empty

#### Scenario: Answering a request for a price
- **WHEN** the seller counters an offer that asked for 2 objekts, gave nothing and held no money, and opens the top-up
- **THEN** the other person is picked as payer

#### Scenario: A have post
- **WHEN** Offer on names "doubles" and the sender opens the top-up
- **THEN** "You pay" is picked

#### Scenario: Picked by hand
- **WHEN** the sender picks "You pay" on "looking for" and then changes the picks
- **THEN** "You pay" stays picked

### Requirement: No price named on the card
On an offer card, the owner of the sale post an offer is on SHALL see "No price named." when the offer asks for their objekts, gives none and holds no money, and "No price named. Check the note." when it also has a note. The line SHALL show whichever way the offer was sent, since the site can't tell a pressed button from a top-up left out. The sender's own card SHALL not show it.

#### Scenario: Asked for a price
- **WHEN** a buyer sent an offer on rin.trades's sale post "spares" with "Ask for their price"
- **THEN** rin.trades's card reads "Nothing" under You get, and "No price named."

#### Scenario: With a note
- **WHEN** the offer also carries the note "how much for both?"
- **THEN** the line reads "No price named. Check the note." above the note

#### Scenario: Have post
- **WHEN** an offer on "doubles", a have list, asks for objekts, gives none and holds no money
- **THEN** the card shows no such line

### Requirement: Confirm an accept that brings nothing
Accept on an open offer that gives the recipient no objekt and no money SHALL open a confirmation before any request is sent. It SHALL say how many objekts the recipient gives, any money they pay, and that they get nothing back. When the card offers Counter, it SHALL say that Counter names a price, and offer Counter beside Cancel and Accept.

#### Scenario: No price named
- **WHEN** a buyer's offer asks rin.trades for 6 objekts with no objekt and no money in return, and rin.trades presses Accept
- **THEN** no request is sent, and a dialog says rin.trades gives 6 and gets no objekts and no money

#### Scenario: Money the wrong way round
- **WHEN** an offer asks the user for 2 objekts and has the user pay 10 USD, and the user presses Accept
- **THEN** the dialog says the user gives 2, pays $10.00 and gets nothing back

#### Scenario: A purchase with money
- **WHEN** an offer asks for 6 objekts and pays the recipient 10,000 KRW, and the recipient presses Accept
- **THEN** the offer is accepted without this dialog

#### Scenario: A gift received
- **WHEN** an offer gives the recipient 2 objekts and asks for nothing, and the recipient presses Accept
- **THEN** the offer is accepted without this dialog

## MODIFIED Requirements

### Requirement: The asking total
While You get holds a pick that shows a price, the builder SHALL show one line, "Asking total: {amount}", in the list's currency: in "You pay" for a purchase, else under You get. It SHALL add each pick whose price is one amount, once per copy asked for. A pick with no price, QYOP or several prices SHALL be left out, and the line SHALL then read "Asking total for {counted} of {count}: {amount}", in copies. A pick that can't be sent counts in neither. With nothing to add, no line shows.

#### Scenario: Every pick priced
- **WHEN** the sender picks SeoYeon 204Z #537 at 6,000 KRW and two copies in any serial of Lynn 301A, which "spares" lists as the whole collection at 4,000 KRW
- **THEN** the line reads "Asking total: 14,000 KRW"

#### Scenario: Some picks without a price
- **WHEN** You get holds SeoYeon 204Z #537 at 6,000 KRW, HyeRin 301Z #1203 as QYOP and Kaede 105Z #40 with no price
- **THEN** the line reads "Asking total for 1 of 3: 6,000 KRW"

#### Scenario: Any serial at different prices
- **WHEN** Offer on reads "quiet sale" and You get holds one copy of ChaeYeon 105Z in any serial, whose copies ask 5,000 KRW and 8,000 KRW
- **THEN** its card reads "5,000 KRW–8,000 KRW", and no total line shows, since nothing has one price

#### Scenario: A pick that can't be sent
- **WHEN** You get holds SeoYeon 204Z #537 at 6,000 KRW and JiWoo 207Z #221 at 3,000 KRW, and #221 is in a trade in progress
- **THEN** #221 is outlined with its reason, and the line reads "Asking total: 6,000 KRW"

#### Scenario: Viewer's currency
- **WHEN** the viewer's currency is USD and the line reads "Asking total: 14,000 KRW"
- **THEN** the line also shows the total in USD after "≈" (see The asking total in the viewer's currency)

#### Scenario: Picks change
- **WHEN** the line reads "Asking total: 14,000 KRW" and the sender removes SeoYeon 204Z #537
- **THEN** the line reads "Asking total: 8,000 KRW"

#### Scenario: Below the asking total
- **WHEN** the line reads "Asking total: 14,000 KRW" and the sender sends 10,000 KRW paid by them
- **THEN** the offer is sent as any offer is, and rin.trades's card shows "+ 10,000 KRW"

#### Scenario: Where the line sits
- **WHEN** the sender adds an objekt under You give to a purchase of priced picks
- **THEN** the line moves from "You pay" to under You get, with the same total and "Use {amount}" beside it

### Requirement: Offer the asking total
Beside the asking total, a button "Use {amount}" SHALL show while the total can fill the amount (see The amount follows the picks): every You get copy that can be sent has one price. It SHALL not show while the sender already pays that amount. In "You pay" it SHALL set the amount and make it follow the picks. In the top-up it SHALL open the top-up with that amount, currency and payer, once: the top-up SHALL not follow the picks. Either way focus SHALL move to the amount.

#### Scenario: Offer the total
- **WHEN** You give holds an objekt, the line reads "Asking total: 14,000 KRW", the top-up is closed, and the sender presses "Use 14,000 KRW"
- **THEN** the top-up opens with 14,000, KRW and paid by the sender, focus is on the amount, and the button goes

#### Scenario: Change the amount
- **WHEN** the sender then changes the amount to 12,000
- **THEN** the top-up keeps 12,000, the line still reads "Asking total: 14,000 KRW", and "Use 14,000 KRW" shows again

#### Scenario: Picks change after the button
- **WHEN** You give holds an objekt, the top-up holds 14,000 KRW from the button and the sender adds JiWoo 207Z #221 at 3,000 KRW
- **THEN** the top-up still holds 14,000 KRW, and the line reads "Asking total: 17,000 KRW" with "Use 17,000 KRW"

#### Scenario: A counter with a top-up
- **WHEN** the sender counters rin.trades's offer, which carried 10,000 KRW paid by the sender, and You get's picks add up to 14,000 KRW
- **THEN** the top-up opens with 10,000 KRW as the countered offer had it, and "Use 14,000 KRW" sits beside the total

#### Scenario: A currency the top-up does not offer
- **WHEN** "spares" is priced in a currency code that has no rate, and You get holds priced picks from it
- **THEN** the line shows the total in that code, with no converted total and no button

#### Scenario: Matches through a sale list
- **WHEN** the builder opens from rin.trades's row with 3 matches from "spares" under You get, all priced, and nothing under You give
- **THEN** "You pay" holds their total, and the line shows it with no button

#### Scenario: Part of the picks priced
- **WHEN** the line reads "Asking total for 1 of 3: 6,000 KRW"
- **THEN** no button shows, in "You pay" or beside a top-up

### Requirement: When no matches are added
The builder SHALL add no matches when it opens from a counter-offer, from a Market listing, from Make offer for this objekt on a Trade post, from Make offer on this post on a post whose strips count no match, or from a conversation whose newest card is not the partner's post card with a match; those keep their own prefill or open empty, with no status line. A match through a sale list SHALL set no money, except as You pay on a sale post says.

#### Scenario: Sale-only match
- **WHEN** rin.trades has HaSeul 302Z only on a Sell only sale list, at 6,000 KRW, and the sender wants it
- **THEN** You get holds 302Z, You give is empty, and "You pay" reads 6,000 KRW

#### Scenario: Wanted for buying only
- **WHEN** sodalove wants JiWoo D337Z on a want list open to buying only, and the sender has it on a sale list
- **THEN** You give holds D337Z and no top-up is set

#### Scenario: Counter-offer
- **WHEN** the sender counters rin.trades's offer
- **THEN** the builder holds the countered offer's objekts and no matches are added

#### Scenario: Conversation without a post card
- **WHEN** the sender opens Make offer in a conversation whose newest card is an objekt card
- **THEN** the builder opens empty

#### Scenario: From one objekt of a post
- **WHEN** the sender starts from Make offer for this objekt on rin.trades's "doubles", though rin.trades's row reads "You can swap 3"
- **THEN** the builder adds that objekt only, and no matches and no status line about matches

### Requirement: Offer page layout
From `lg` up, the page SHALL hold a narrow column, the title over a sticky part with the money ("You pay" or the top-up), the note, Sending as, the send hint and Send, beside a main area with the status line across its width and then You give and You get side by side. The title scrolls with the page. Back to <name> SHALL lead the page. Add SHALL open the picker in a sheet from the end edge, as wide as the main area, with the column still in view.

#### Scenario: Desktop
- **WHEN** the sender opens rin.trades's offer page at 1440 px with 200 matches from "doubles" added under You get
- **THEN** the column shows the title, top-up, note and Send, the line "Added from doubles: 200 you get…" spans the main area, and You give and You get sit side by side under it

#### Scenario: Scrolled
- **WHEN** the sender scrolls down to the last rows of the 200 picks at 1440 px
- **THEN** the title has scrolled away, and the top-up, note and Send stay in view beside the sides

#### Scenario: Picker
- **WHEN** the sender activates Add from doubles at 1440 px
- **THEN** the picker opens as a sheet over the main area, and the column with Send stays visible

#### Scenario: Buying on desktop
- **WHEN** the sender buys two priced objekts from "spares" at 1440 px, then adds an objekt under You give
- **THEN** the money stays above the note in the same column, first as "You pay" with the asking total inside it, then as Add a money top-up

### Requirement: Offer page on a phone
Below `lg`, the page SHALL stack the title, the status line, You give, You get, the money ("You pay" or the top-up) and the note, with Send and the send hint in a bottom bar, and the picker, and the serial dialog over it, SHALL take the full screen. The page SHALL not scroll sideways.

#### Scenario: Phone
- **WHEN** the sender opens the offer page at 390 px
- **THEN** the sides stack, Send sits in the bottom bar, and Add opens the picker full screen

#### Scenario: Serial dialog on a phone
- **WHEN** the sender opens HeeJin 101Z's serial dialog at 390 px
- **THEN** it covers the whole screen over the picker, its description is read to assistive technology only, Select all and Clear stay under the header while the rows scroll, each row is at least 44 px tall, and the footer is one row: the picked count, Cancel and the confirm button

#### Scenario: Buying on a phone
- **WHEN** the sender buys from "spares" at 390 px
- **THEN** "You pay" directly follows You get, with the asking total inside it

### Requirement: Confirm a lopsided accept
An offer is lopsided when both sides hold objekts and one holds at least 5 times as many as the other, each copy counting as one. Accept on a lopsided open offer SHALL open a confirmation before any request is sent. It SHALL state how many objekts the recipient gets and gives, and that accepting trades all of them. When the card offers Counter, it SHALL say Counter trades only some, and offer Counter beside Cancel and Accept. Any other offer SHALL accept on one press unless it brings nothing.

#### Scenario: Seventeen for one
- **WHEN** rin.trades offers the user 17 objekts for 1, and the user presses Accept on the card
- **THEN** no request is sent, and a dialog says the user gets 17 and gives 1, that accepting trades all of them, and that Counter trades only some

#### Scenario: Confirmed
- **WHEN** the user presses Accept in that dialog
- **THEN** the offer is accepted as any offer is, and the dialog closes

#### Scenario: Cancelled
- **WHEN** the user presses Cancel in that dialog
- **THEN** the offer stays open with Decline, Counter and Accept, and focus returns to Accept

#### Scenario: Counter from the dialog
- **WHEN** the user presses Counter in that dialog
- **THEN** the dialog closes and the offer builder opens as it does from the card's Counter

#### Scenario: The recipient gives the larger side
- **WHEN** rin.trades offers the user 1 objekt for 5, and the user presses Accept
- **THEN** the dialog opens, saying the user gets 1 and gives 5

#### Scenario: Four for one
- **WHEN** rin.trades offers the user 4 objekts for 1, and the user presses Accept
- **THEN** the offer is accepted without a dialog

#### Scenario: One side empty
- **WHEN** rin.trades offers the user 6 objekts and a top-up and asks for no objekt, and the user presses Accept
- **THEN** the offer is accepted without a dialog

#### Scenario: No Counter on the card
- **WHEN** a lopsided offer's card offers no Counter, and the user presses Accept
- **THEN** the dialog names the counts, says nothing of Counter, and offers only Cancel and Accept
