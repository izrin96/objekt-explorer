# Spec Delta

## ADDED Requirements

### Requirement: Sale prices in the builder
While Offer on names one of the partner's sale lists that has a currency, You get's picker and You get's picks SHALL show the price each objekt asks on that list, in the list's currency, as the post's "+N" sheet writes it (see `web-trade-browse`): the price; "QYOP"; "No price", muted; or, for a tile or pick standing for copies that ask different prices, the lowest and highest ("6,000 KRW–9,000 KRW"). In the picker, a collection's tile SHALL carry one price when every copy it stands for, any serial included, asks the same, else the range, and each row of the serial dialog, and its "Any serial" control, SHALL carry its own. A pick by serial SHALL show that copy's price, and an any-serial pick the price of the copies it can take. A pick that list does not list, such as a counter's kept objekt that is on none of its entries, SHALL show no price.

The price SHALL be the one on the list under Offer on, also when the partner lists the same copy at another price on another list, and whatever Market shows for it. Changing Offer on SHALL change the prices shown to that post's.

Nothing new SHALL show while Offer on names a have list or a Buy post, for a partner with no have or sale list on Trade, on a sale list with no currency, or anywhere under You give.

On a list that hides serials, a price SHALL be read and shown per collection only: nothing the builder reads or shows SHALL tie a price to one copy's objekt id or serial.

#### Scenario: Prices in the picker
- **WHEN** rin.trades's sale list "spares", in KRW, shows serials and lists SeoYeon 204Z #537 at 6,000 KRW and HyeRin 301Z #1203 as QYOP, and the sender opens Add from spares
- **THEN** the SeoYeon 204Z tile reads 6,000 KRW and the HyeRin 301Z tile reads QYOP

#### Scenario: Copies at different prices
- **WHEN** "spares" lists SeoYeon 204Z #537 at 6,000 KRW and #812 at 9,000 KRW
- **THEN** the SeoYeon 204Z tile reads "6,000 KRW–9,000 KRW", its serial dialog's row for #537 reads 6,000 KRW and the row for #812 reads 9,000 KRW

#### Scenario: A picked objekt
- **WHEN** the sender picks SeoYeon 204Z #537 from "spares"
- **THEN** its card under You get shows 6,000 KRW

#### Scenario: Unpriced entry
- **WHEN** "spares" lists Kaede 105Z #40 with no price, and the sender picks it
- **THEN** its tile and its card read "No price", muted

#### Scenario: Hidden serials
- **WHEN** rin.trades's sale list "quiet sale" hides serials and lists three ChaeYeon 105Z, two at 5,000 KRW and one at 8,000 KRW, and Offer on reads "quiet sale"
- **THEN** the ChaeYeon 105Z tile reads "Any serial · 3 available" and "5,000 KRW–8,000 KRW", and no price is tied to a copy anywhere

#### Scenario: Same copy on two sale lists
- **WHEN** rin.trades lists SeoYeon 204Z #537 at 6,000 KRW on "spares" and at 5,000 KRW on the sale list "bulk", and Offer on reads "spares"
- **THEN** #537 reads 6,000 KRW, and after the sender changes Offer on to "bulk" it reads 5,000 KRW

#### Scenario: Have post
- **WHEN** Offer on names rin.trades's have list "doubles"
- **THEN** no tile and no card under You get shows a price, and no total shows

#### Scenario: Nothing under You give
- **WHEN** the sender picks their own SeoYeon 204Z #12 from their sale list "binary sale", priced 7,000 KRW, under You give
- **THEN** its card under You give shows no price

### Requirement: The asking total
While You get holds a pick that shows a price, the builder SHALL show one line under You get, "Asking total: {amount}", in the list's currency: the sum of the picks' prices, an any-serial pick counting its price once for each copy it asks for. A pick SHALL be added only when its price is one amount: a QYOP or No price pick, and an any-serial pick whose copies ask different prices, SHALL be left out, and the line then SHALL read "Asking total for {counted} of {count}: {amount}", both counting copies. A pick that can't be sent (see Picks that can't be sent) SHALL be left out of the line and of both counts. With nothing to add, the line SHALL not show. When the viewer's currency (see `web-market` Currency preference) differs from the list's and both have a rate, the line SHALL also show the total in the viewer's currency, marked "≈", as Market's listing table shows a listing's converted price. The line SHALL follow the picks and Offer on as they change.

The total SHALL be information only: it is never sent or stored, never compared with the top-up, and SHALL neither block Send nor warn. The offer card in chat and on the trade page SHALL show no price and no total, to either person. Prices are those read when the builder loaded the partner's lists; a price the seller changes afterwards SHALL not change what the server accepts.

#### Scenario: Every pick priced
- **WHEN** the sender picks SeoYeon 204Z #537 at 6,000 KRW and two copies in any serial of Lynn 301A, which "spares" lists as the whole collection at 4,000 KRW
- **THEN** under You get the line reads "Asking total: 14,000 KRW"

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
- **THEN** the line also shows the total in USD after "≈"

#### Scenario: Picks change
- **WHEN** the line reads "Asking total: 14,000 KRW" and the sender removes SeoYeon 204Z #537
- **THEN** the line reads "Asking total: 8,000 KRW"

#### Scenario: Below the asking total
- **WHEN** the line reads "Asking total: 14,000 KRW" and the sender sends a top-up of 10,000 KRW paid by them
- **THEN** the offer is sent as any offer is, and rin.trades's card shows "+ 10,000 KRW" with no total and no mark

### Requirement: Offer the asking total
Beside the asking total, a button "Offer {amount}" SHALL set the top-up: open it when it is closed, set its amount to the total, its currency to the list's and its payer to the sender, and move focus to the amount. The sender MAY then change any of them as before, and the top-up SHALL not change again until the button is pressed again. The button SHALL show only while the top-up does not already hold that amount, currency and payer, and only when the list's currency is one the top-up offers; otherwise the line shows without it. Nothing else SHALL fill the top-up from prices: opening the builder, picking, choosing Offer on and adding matches through a sale list leave it as before (see When no matches are added).

#### Scenario: Offer the total
- **WHEN** the line reads "Asking total: 14,000 KRW", the top-up is closed, and the sender presses "Offer 14,000 KRW"
- **THEN** the top-up opens with 14,000, KRW and paid by the sender, focus is on the amount, and the button goes

#### Scenario: Change the amount
- **WHEN** the sender then changes the amount to 12,000
- **THEN** the top-up keeps 12,000, the line still reads "Asking total: 14,000 KRW", and "Offer 14,000 KRW" shows again

#### Scenario: Picks change after the button
- **WHEN** the top-up holds 14,000 KRW from the button and the sender adds JiWoo 207Z #221 at 3,000 KRW
- **THEN** the top-up still holds 14,000 KRW, and the line reads "Asking total: 17,000 KRW" with "Offer 17,000 KRW"

#### Scenario: A counter with a top-up
- **WHEN** the sender counters rin.trades's offer, which carried 10,000 KRW paid by the sender, and You get's picks add up to 14,000 KRW
- **THEN** the top-up opens with 10,000 KRW as the countered offer had it, and "Offer 14,000 KRW" sits beside the total

#### Scenario: A currency the top-up does not offer
- **WHEN** "spares" is priced in a currency code that has no rate, and You get holds priced picks from it
- **THEN** the line shows the total in that code, with no converted total and no button

#### Scenario: Matches through a sale list
- **WHEN** the builder opens from rin.trades's row with 3 matches from "spares" under You get, all priced
- **THEN** the top-up stays closed, and the line shows their total with its button
