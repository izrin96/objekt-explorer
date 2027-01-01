## MODIFIED Requirements

### Requirement: Offers name objekts on both sides
An offer SHALL be sent inside a conversation from one account to the other. It has two sides:
- **You give**: specific objekts owned by one of the sender's linked addresses.
- **You get**: specific objekts, or "any copy" of a collection. Each comes from an entry on one of the recipient's have or sale lists bound to a Cosmo profile and put on Trade (idle or not), at any of the recipient's linked addresses. A bound list kept off Trade SHALL not be asked from. Every ask SHALL come from one of those lists (see One post per offer): nothing the recipient holds off them, at any address, SHALL be asked for. When the recipient has no such list, nothing SHALL be asked for, and an offer MAY still give objekts or a top-up. This is checked when the offer is sent. A request asking for an objekt off those lists, as from a tab loaded before collection asks were removed, SHALL be refused as unlisted.

Where an offer starts (a Trade row, a Market listing, a conversation) SHALL not narrow which of the recipient's posts may be asked from: it only sets the post Offer on opens on (see Where Offer on opens), and the sender MAY choose another.

A counter-offer MAY also ask for any objekt the recipient listed under You give in the offer it counters, since the recipient already offered it.

An offer SHALL hold at least one objekt, and at most 200 on each side. On the offer card, a side longer than 6 SHALL show the first 6 and a control to show the rest. Either side may be empty. An offer MAY carry:
- a money top-up with an amount, a currency and which side pays, shown as who pays it, outside the site and not verified, and never as already paid;
- a note of up to 280 characters.

#### Scenario: Swap with a top-up
- **WHEN** a user offers HyeRin 301Z #1203 for rin.trades's SeoYeon 204Z #537, adding 1,000 KRW paid by the user
- **THEN** rin.trades sees an offer card with both objekts and "They pay 1,000 KRW · outside the site, not verified"

#### Scenario: Money alone on a side
- **WHEN** a trade's buyer gives no objekt and a 6,000 KRW top-up, and opens its page
- **THEN** You give shows 6,000 KRW where its count of objekts would stand, in its heading and its phone tab

#### Scenario: Cash buy
- **WHEN** a user offers nothing on the give side for SeoYeon 204Z #537, plus 6,000 KRW paid by the user
- **THEN** the offer is sent with an empty You give side

#### Scenario: Unlisted objekt
- **WHEN** a request asks for an objekt that is on none of the recipient's allowed lists
- **THEN** the offer is refused, and nothing is sent

#### Scenario: Ask from a collection with no lists
- **WHEN** rin.trades has no have or sale list on Trade and had "Let people ask for anything I hold" on before it was removed, and a tab loaded before the removal asks for SeoYeon 204Z #537, which rin.trades holds at a linked address
- **THEN** the offer is refused as unlisted, and nothing is sent

#### Scenario: Collection ask by default
- **WHEN** rin.trades has no have or sale list on Trade, and the user asks for SeoYeon 204Z #537, which rin.trades holds
- **THEN** the offer is refused as unlisted, and nothing is sent

#### Scenario: Giving to someone with no lists
- **WHEN** rin.trades has no have or sale list on Trade, and the user offers HyeRin 301Z #1203 for 6,000 KRW paid by rin.trades
- **THEN** the offer is sent

#### Scenario: Collection ask once they list
- **WHEN** rin.trades has the bound have list "doubles" on Trade and holds SeoYeon 204Z #537 on no list, and a request asks for #537
- **THEN** the offer is refused as unlisted, and nothing is sent

#### Scenario: Private profile
- **WHEN** rin.trades has no list on Trade and holds SeoYeon 204Z only at a linked address that was private before profiles turned public, and a request asks for it
- **THEN** the offer is refused as unlisted, and nothing is sent

#### Scenario: Counter keeps their objekt
- **WHEN** rin.trades offers HyeRin 301Z #1203, which is on none of their lists, and the user counters, keeping it under You get and adding a top-up
- **THEN** the counter is sent

#### Scenario: Post offer asks from another list
- **WHEN** a user makes an offer on rin.trades's post for the have list "doubles" and asks for SeoYeon 204Z #537, which is only on rin.trades's sale list "spares"
- **THEN** the offer is refused as from another post, and nothing is sent

#### Scenario: Post offer moved to another post
- **WHEN** a user starts an offer from rin.trades's post "doubles", changes Offer on to "spares", and asks for SeoYeon 204Z #537, which is only on "spares"
- **THEN** the offer is sent, on "spares": the post it started from only chose where Offer on opens

#### Scenario: Post offer from a want list
- **WHEN** a user makes an offer from rin.trades's WTB post, whose list is a want list, with Offer on set to rin.trades's sale list "spares", asking for SeoYeon 204Z #537 from "spares"
- **THEN** the offer is sent on "spares", as from a conversation

#### Scenario: Want-only post with no lists to ask from
- **WHEN** a user makes an offer from rin.trades's WTT post that has only a want list, rin.trades has no have or sale list on Trade, and the user asks for an objekt rin.trades holds at a linked address
- **THEN** the offer is refused as unlisted; the same offer giving objekts or a top-up and asking for nothing is sent

#### Scenario: Conversation after a post offer
- **WHEN** a user's offer from rin.trades's post for "doubles" opened their conversation, and rin.trades counters from the conversation
- **THEN** the counter may ask from any one of the user's have and sale lists on Trade, as in any conversation, all its new asks from that one list

#### Scenario: Recipient takes asks from one post
- **WHEN** rin.trades has "doubles" and "spares" on Trade, and a user makes an offer on "doubles" asking for one objekt on "doubles" and SeoYeon 204Z #537, which is only on "spares"
- **THEN** the offer is refused as from another post, naming #537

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
- **THEN** the offer is sent as any offer is, and rin.trades's card shows "They pay 10,000 KRW"

#### Scenario: Where the line sits
- **WHEN** the sender adds an objekt under You give to a purchase of priced picks
- **THEN** the line moves from "You pay" to under You get, with the same total and "Use {amount}" beside it
