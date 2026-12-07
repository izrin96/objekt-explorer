## MODIFIED Requirements

### Requirement: Offers name objekts on both sides
An offer SHALL be sent inside a conversation from one account to the other. It has two sides:
- **You give**: specific objekts owned by one of the sender's linked addresses.
- **You get**: specific objekts, or "any copy" of a collection. Each comes from an entry on one of the recipient's have or sale lists bound to a Cosmo profile and put on Trade (idle or not), at any of the recipient's linked addresses. A bound list kept off Trade SHALL not be asked from. Every ask SHALL come from one of those lists (see One post per offer): nothing the recipient holds off them, at any address, SHALL be asked for. When the recipient has no such list, nothing SHALL be asked for, and an offer MAY still give objekts or a top-up. This is checked when the offer is sent. A request asking for an objekt off those lists, as from a tab loaded before collection asks were removed, SHALL be refused as unlisted.

Where an offer starts (a Trade row, a Market listing, a conversation) SHALL not narrow which of the recipient's posts may be asked from: it only sets the post Offer on opens on (see Where Offer on opens), and the sender MAY choose another.

A counter-offer MAY also ask for any objekt the recipient listed under You give in the offer it counters, since the recipient already offered it.

An offer SHALL hold at least one objekt, and at most 200 on each side. On the offer card, a side longer than 6 SHALL show the first 6 and a control to show the rest. Either side may be empty. An offer MAY carry:
- a money top-up with an amount, a currency and which side pays, always shown as "paid outside, not verified";
- a note of up to 280 characters.

#### Scenario: Swap with a top-up
- **WHEN** a user offers HyeRin 301Z #1203 for rin.trades's SeoYeon 204Z #537, adding 1,000 KRW paid by the user
- **THEN** rin.trades sees an offer card with both objekts and "+ 1,000 KRW · paid outside, not verified"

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

### Requirement: Offer builder
The builder SHALL be a page, `/trade/@<handle>/offer` (see Offer page), never a dialog. It shows:
- You give, with an Add picker over the sender's own objekts, entries on their bound have and sale lists first;
- You get, with an Add picker over the allowed entries of the post chosen under Offer on, labelled "Add from {post}", and no Add picker while Offer on names one of the partner's Buy posts (see Choosing the post); or, when the partner has no have or sale list bound to a Cosmo profile and on Trade, no Add picker, and a line saying {name} has nothing on Trade to ask for and that the sender can still offer objekts or a top-up;
- the top-up and the note.

You get's picker over lists SHALL show the post chosen under Offer on, which opens as Where Offer on opens says: on the listing's sale list when opened from a Market listing.

Each picker SHALL show one tile per collection (see Copies grouped by collection in the pickers). Each copy a picker shows SHALL show its flags (not transferable, reserved, in another of the user's own open offers), whatever Sort and Hide not transferable are set to: on its tile when the tile stands for that one copy, else on its row in the serial dialog (see Serial dialog), with the tile counting the copies it shows that can't be offered. Hide not transferable decides which copies are shown (see Hide not transferable in the pickers). Send SHALL stay disabled until the offer holds at least one objekt.

Each picker SHALL narrow by artist, member, season, class, collection number, and online or offline, in that order, with the same controls as the page filter bar, where artist, member, season, class and collection number each take more than one value, picking artists limits the member choices to those artists' members, and a Reset clears every filter but the matching switch, Sort and Hide not transferable; and SHALL load more as it scrolls, up to 200 objekts at a time, so a long list does not land at once. A page SHALL end where a collection ends: a collection's copies SHALL never be split across two pages, and a collection with more than 200 copies SHALL be a page of its own. Each SHALL also offer a matching switch:
- You give: "Only what they want", off by default, keeps collections on the partner's discoverable want lists.
- You get: "Only what I want", off by default, keeps collections on the sender's want lists.

Each picker SHALL also offer Sort and Hide not transferable, after the matching switch (see Sort in the pickers and Hide not transferable in the pickers).

Below `sm`, each picker SHALL keep only its search field and a Filters button in view, the button counting the filters, List, matching switch and Hide not transferable that are set, and not Sort; choosing it SHALL show those controls in place. Its description SHALL be read to assistive technology only, and its footer SHALL be one row: the picked count, Cancel and Done.

You give's picker SHALL offer a **List** choice, after the filters: All your objekts, the default, which shows the have and sale list entries first as above; or one of the sender's have, sale or general lists, each shown with its list type badge, which shows only the objekts on that list the sender still holds at a linked address, with no separate list-first section. The filters and the matching switch apply on top of List.

You get's picker over lists SHALL offer no **List** choice: it shows only the entries of the post chosen under Offer on that the sender may ask for, and the filters and the matching switch apply on top of it. Another of the partner's posts is reached by changing Offer on.

An empty You get picker over lists SHALL say why: the partner lists nothing the sender may ask for; nothing matches the filters; or nothing on the post is available, since what they listed was traded away or can't be transferred. The first reason SHALL win over the filters. In either picker, when the matching switch is on and no other filter is set, "nothing matches the filters" SHALL instead say that nothing held is on the other side's want lists ("rin.trades holds nothing on your want lists" in You get, "You hold nothing on rin.trades's want lists" in You give) and offer Turn off for the switch. When Hide not transferable is what empties a picker, the picker says so instead (see Hide not transferable in the pickers).

#### Scenario: Partner lists nothing
- **WHEN** the partner's only list on Trade is a have list with no entries, and the sender opens You get's picker with "Only what I want" on
- **THEN** the picker says the partner lists nothing the sender can ask for, not that the filters match nothing

#### Scenario: Partner with no lists
- **WHEN** the partner has no have or sale list on Trade and had "Let people ask for anything I hold" on before it was removed, and the sender opens the builder
- **THEN** You get has no Add button and no picker over their collection, the line says the partner has nothing on Trade to ask for, and the sender can still send an offer that only gives objekts or a top-up

#### Scenario: Partner with no lists who takes no asks
- **WHEN** the partner has no have or sale list on Trade and never turned on Let people ask for anything I hold, and the sender opens the builder
- **THEN** You get has no Add button, the line says the partner has nothing on Trade to ask for, and the sender can still send an offer that only gives objekts or a top-up

#### Scenario: Partner with a list
- **WHEN** the partner has one bound have list "doubles" on Trade, and no Buy post
- **THEN** the builder reads "Offer on doubles", You get's button reads "Add from doubles", and its picker shows only that list's entries

#### Scenario: From a post
- **WHEN** rin.trades has the have list "doubles" and the sale list "spares" on Trade, and the sender opens the builder from rin.trades's Trade row, whose lead post is "doubles"
- **THEN** Offer on reads "doubles", You get's button reads "Add from doubles", and its picker shows only the entries of "doubles", with no List choice

#### Scenario: A list kept off Trade
- **WHEN** rin.trades has the bound have list "doubles" on Trade and the bound have list "private" off Trade, and no Buy post
- **THEN** the builder reads "Offer on doubles", You get's picker shows "doubles" only, and an offer asking for an entry only on "private" is refused when sent

#### Scenario: From a WTB post
- **WHEN** the sender opens the builder from rin.trades's Buy post "looking for", and rin.trades has "doubles" then "spares" on Trade
- **THEN** Offer on reads "looking for" and offers "doubles" and "spares", and You get has no Add button until the sender changes Offer on to one of them, when it reads "Add from {post}" and its picker shows that post's entries only

#### Scenario: From a Market listing
- **WHEN** the sender chooses Make offer on rin.trades's listing in an objekt's Market tab, which comes from the sale list "spares"
- **THEN** the builder opens with that objekt under You get, Offer on reads "spares", and You get's picker shows only the entries of "spares"

#### Scenario: From a conversation
- **WHEN** the sender opens the builder from their conversation with rin.trades, who has "doubles" then "spares" on Trade
- **THEN** Offer on reads "doubles", You get's button reads "Add from doubles", and its picker shows the entries of "doubles" only

#### Scenario: Pick one of my lists
- **WHEN** the sender picks their sale list "doubles" under List, and holds 4 of its 6 entries
- **THEN** the picker shows those 4 objekts only

#### Scenario: Pick one of their lists
- **WHEN** the sender, in their conversation with rin.trades, changes Offer on to rin.trades's sale list "spares" and opens You get's picker
- **THEN** the picker shows only the entries of "spares" the sender may ask for, with no List choice

#### Scenario: Their List shown for one list
- **WHEN** rin.trades has exactly one have or sale list on Trade and no Buy post
- **THEN** the builder reads "Offer on {that list}", and You get's picker shows that list's entries with no List choice

#### Scenario: Their List hidden over a collection
- **WHEN** rin.trades has no have or sale list on Trade, and the sender opens the builder
- **THEN** You get offers no picker, so no List choice either

#### Scenario: Artist narrows members
- **WHEN** the sender picks ARTMS under Artist
- **THEN** the member choice offers only ARTMS members, and the picker shows only ARTMS objekts

#### Scenario: Online and collection number
- **WHEN** the sender picks Offline and collection number 204Z
- **THEN** the picker shows only offline objekts of collections numbered 204Z

#### Scenario: Phone width
- **WHEN** the builder is open at 390 px
- **THEN** the two sides stack vertically, and the page doesn't scroll sideways

#### Scenario: Picker on a phone
- **WHEN** the sender opens You get's picker at 390 px with "Only what I want" on and Hide not transferable off
- **THEN** the search field and "Filters 1" sit on one row above the grid, the footer is one row, and choosing Filters shows the filters, the matching switch, Sort and Hide not transferable, with no List

#### Scenario: Switches start off
- **WHEN** a sender with a want list opens the builder
- **THEN** both "Only what they want" and "Only what I want" are off, and You get's picker lists every entry of the post under Offer on the sender may ask for

#### Scenario: A collection's copies on one page
- **WHEN** the sender holds one copy each of 199 collections, all received after their newest JiWoo 207Z, and three JiWoo 207Z, and opens You give's picker with All your objekts and Sort on "Newest received"
- **THEN** the first page holds the 199 and no JiWoo 207Z, and the next page holds all three JiWoo 207Z in one tile

### Requirement: Hidden serials stay hidden in offers
When an entry on the recipient's list comes from a list that hides serial numbers, the offer builder's You get picker SHALL offer it only as "any copy" of its collection. Neither that entry nor the recipient's other copies of the collection SHALL be shown or pickable by serial through that entry.

A request asking for a specific objekt SHALL be refused unless that objekt is reachable through an entry on a list that shows serials, or it was under You give in the offer being countered. A copy listed only on hidden-serial lists can still be asked for as any copy.

Asking for any copy SHALL draw only on the copies the entries of the list the offer asks from open (see One post per offer), while the recipient still holds them, transferable and unreserved: an entry for the whole collection, on any list, opens every copy the recipient holds; otherwise the entries open the specific objekts they name, on a list that hides serials or on one that shows them. Copies the same offer asks for by serial SHALL not count toward its any-copy asks. The picker's "N available" and the most copies a request may ask for SHALL count only what is left.

An any-copy item SHALL read "Any serial · N available" in You get's picker and "Any serial · N held" in You give, N being the copies the holder spares. When the same copies are not also offered by serial, as on a list that hides serials, the picked item SHALL show a count from 1 up to N under its tile, with − and + buttons and "They choose the serial"; − at 1 takes it out, and + stops at N or at the side's 200. When the collection also has copies shown by serial, that count SHALL sit in the serial dialog (see Any serial in the serial dialog), the tile SHALL read "Any serial · N more", N counting only the copies no shown serial stands for, and serials checked beside it SHALL not lower N. When every copy the ask could take is also offered by serial, the item SHALL stay a single pick, the "Any serial" checkbox in the serial dialog, and more copies are picked by serial; a count above 1 already held there SHALL show as a count that can only come down. Each copy SHALL count toward the 200, and You get SHALL list the item once with "× N" when N is more than 1, as the sent offer's card does. The offer asks for each copy as its own item. When the holder now spares fewer copies than the count, the item SHALL read "Only N available" and block Send until the count comes down. On You give, a counter's any-copy ask for several copies SHALL take that many of the sender's own copies; when they hold fewer, the copies found and the rest still waiting SHALL each be removable on their own.

#### Scenario: Several copies of one collection
- **WHEN** rin.trades lists SeoYeon 204Z for the whole collection on a list that hides serials, spares three copies, and the user picks it and presses + twice
- **THEN** the picker reads 3, + is disabled, You get shows "SeoYeon 204Z × 3", the side counts 3 of 200, and the offer asks for three copies

#### Scenario: Copies shown by serial
- **WHEN** rin.trades lists SeoYeon 204Z for the whole collection on a list that shows serials, and spares three copies, #537, #812 and #904
- **THEN** the picker shows one SeoYeon 204Z tile reading "Choose from 3 serials", whose serial dialog holds an "Any serial" checkbox worth one copy with no count, then a row each for #537, #812 and #904, and the user checks exact serials for more

#### Scenario: Copies named on a list that shows serials
- **WHEN** rin.trades's sale list "spares", which shows serials, names SeoYeon 204Z #537, #812 and #904 by serial, and the user checks "Any serial" in its serial dialog and sends
- **THEN** the offer is sent asking for one copy of SeoYeon 204Z, which may be any of the three

#### Scenario: Any serial beside every serial
- **WHEN** a request asks for SeoYeon 204Z #537, #812 and #904 and one more copy of SeoYeon 204Z in any serial, and "spares" names only those three
- **THEN** the offer is refused naming SeoYeon 204Z, and nothing is sent

#### Scenario: One copy shown
- **WHEN** "spares" names only SeoYeon 204Z #537, and no other list of rin.trades's holds SeoYeon 204Z
- **THEN** the picker's SeoYeon 204Z tile reads "#537", choosing it picks #537 at once, and no "Any serial" is offered for it

#### Scenario: Collection at a hidden-serial address
- **WHEN** rin.trades has no list on Trade and holds three SeoYeon 204Z at a linked address that hid serials before profiles turned public, and a request asks for #537 by its objekt id
- **THEN** the offer is refused as unlisted, and nothing is sent

#### Scenario: Hidden list in the picker
- **WHEN** rin.trades's have list hides serials and lists SeoYeon 204Z #537, and the user opens You get
- **THEN** the picker shows SeoYeon 204Z as "Any serial · 1 available", with no serial and no specific copies

#### Scenario: Same collection on a visible list
- **WHEN** rin.trades also lists SeoYeon 204Z #812 and #904 on the sale list "spares", which shows serials, and the sender changes Offer on to "spares"
- **THEN** the picker shows one SeoYeon 204Z tile reading "Choose from 2 serials", with no "Any serial · 1 more" for the hidden list's entry, and its serial dialog holds an "Any serial" checkbox worth one copy above the rows for #812 and #904

#### Scenario: Serials checked beside the hidden count
- **WHEN** rin.trades's hidden-serial list "quiet haves" names two SooMin 204Z, its sale list "spares" shows SooMin 204Z #615 and #1077, and a request on "spares" asks for #615, #1077 and two more copies of SooMin 204Z in any serial
- **THEN** the offer is refused naming SooMin 204Z, and nothing is sent: the two copies only "quiet haves" opens are on another post

#### Scenario: Listed one, holds three
- **WHEN** rin.trades's hidden-serial list names one SeoYeon 204Z, and rin.trades holds three spare copies, none listed elsewhere
- **THEN** the picker shows "Any serial · 1 available", its count stops at 1, and a request for two copies is refused

#### Scenario: Listed token gone
- **WHEN** the only SeoYeon 204Z a hidden-serial list names has left rin.trades's wallet
- **THEN** the picker shows no SeoYeon 204Z from that list, even if rin.trades holds other copies

#### Scenario: Specific request through the API
- **WHEN** a request asks for SeoYeon 204Z #537 by its objekt id, and it is listed only on rin.trades's hidden-serial list
- **THEN** the offer is refused as unlisted, and nothing is sent

#### Scenario: Counter keeps a shown objekt
- **WHEN** rin.trades offers SeoYeon 204Z #537 under You give, and the user counters, keeping it under You get
- **THEN** the counter is sent, even though #537 is on a hidden-serial list

### Requirement: Picks that can't be sent
A pick that can't be sent (not on their lists, not on the Want of the offer's closed post, not on the offer's post, in a trade in progress, not transferable, more copies than are spare, or refused when sent) SHALL be outlined and name its reason under its card. Its side SHALL carry a banner counting such picks, with their reasons, and Remove them, which takes only those picks out. The footer SHALL say why Send is disabled while any remain. A give marked "Not on their Want" on an open post is a warning, not a pick that can't be sent (see Builder for a want-only recipient).

#### Scenario: Two blocked
- **WHEN** You get holds 31 picks, one no longer on the partner's lists and one in a trade in progress
- **THEN** both cards are outlined with their reasons, You get's banner reads that 2 can't be offered, and Send is disabled with the footer saying why

#### Scenario: Remove them
- **WHEN** the sender chooses Remove them in that banner
- **THEN** the two picks leave You get, the other 29 stay, and the banner goes away

#### Scenario: Refused on send
- **WHEN** the server refuses the offer naming one objekt as no longer owned
- **THEN** that card is outlined as refused and counted in its side's banner

#### Scenario: Not on their wants
- **WHEN** the server refuses the offer as not wanted, naming one You give objekt
- **THEN** that card is outlined with "Not on their Want" and counted in You give's banner

#### Scenario: Not on the post
- **WHEN** the server refuses the offer as from another post, naming one You get objekt
- **THEN** that card is outlined with "Not on {list}" and counted in You get's banner, and the error notice reads "An offer asks from one post. On another of their posts: {objekts}"

### Requirement: Recipients who take only what they want
Each of the recipient's posts SHALL carry its own rule, the Want item "Open to other offers" (see `web-trade-browse` Open to other offers on a post): a post holding it is open, and one without it is closed. The account holds none. An offer SHALL be held by the first of these that applies:

1. An offer that asks for an objekt the recipient did not offer in the countered offer: the offer's post.
2. An offer on one of the recipient's Buy posts (see Choosing the post), asking for nothing: that Buy post. The request names the Buy post: the builder sends it while Offer on names the Buy post, or, for a recipient with no have or sale list on Trade, while the builder started from it.
3. An offer asking for nothing on a post: that post.
4. An offer on no post (a counter that asks for nothing but objekts the recipient offered; an offer to a partner with no have or sale list on Trade that names no Buy post; a tab loaded before every offer had to ask from one post that names no post): every closed post of the recipient's on Trade.

Held by one post (cases 1 to 3), while that post is closed, each You give objekt SHALL be a collection, rules included, on that post's want list, on Trade and not empty; a closed post without one (an empty one counts as none) SHALL take no objekts, whether or not the offer asks for anything: only a top-up. While that post is open, any give SHALL be taken, whatever the recipient's other posts say. Held by no post (case 4), each You give objekt SHALL be a collection on the want list of one of those closed posts; with every post open, or no closed post with a want list on Trade, any give SHALL be taken. Otherwise the send SHALL be refused as not wanted, naming those objekts; an objekt they asked for in a countered offer is exempt from every case.

#### Scenario: Unwanted give refused
- **WHEN** rin.trades's post "doubles", paired with the want list "hunting", is closed, and a user's offer on "doubles" asks for one objekt on "doubles" and gives HyeRin 301Z #1203, a collection not on "hunting"
- **THEN** the offer is refused as not wanted, naming #1203, and nothing is sent

#### Scenario: Wanted give sent
- **WHEN** "doubles" is closed, and a user's offer on "doubles" asks for one objekt on "doubles" and gives SeoYeon 204Z #88, whose collection is on "hunting"
- **THEN** the offer is sent

#### Scenario: Wanted through a rule
- **WHEN** rin.trades's "hunting" holds a rule that wants every ARTMS Double class, and a user gives one of those collections
- **THEN** the offer is sent

#### Scenario: A post for one set
- **WHEN** rin.trades's post `#P-004` offers tripleS Cream02 First class objekts, its Want holds only a rule wanting every tripleS Cream02 First class collection, it does not hold "Open to other offers", and a user's offer on `#P-004` asks for one of its objekts
- **THEN** a give of a tripleS Cream02 First class collection the rule wants is sent, and a give of any other collection, such as a tripleS Atom01 First class one, is refused as not wanted, naming it

#### Scenario: On another post's want list
- **WHEN** "doubles" is closed, rin.trades also has the post "spares" paired with the want list "wishlist", and a user's offer on "doubles" asks for one objekt on "doubles" and gives a collection only on "wishlist"
- **THEN** the offer is refused as not wanted: only the post's own want list counts

#### Scenario: Open post
- **WHEN** rin.trades's "spares" is closed and "doubles" is open, and a user's offer on "doubles" asks for one objekt on "doubles" and gives HyeRin 301Z #1203, on none of rin.trades's want lists
- **THEN** the offer is sent: only the offer's own post decides

#### Scenario: Post without a want list
- **WHEN** rin.trades has the have list "extras" posted alone and closed, and a user's offer on "extras" asks for one objekt on "extras" and gives HyeRin 301Z #1203
- **THEN** the offer is refused as not wanted, naming #1203: an offer on a closed post without a want list gives no objekts

#### Scenario: Open post without a want list
- **WHEN** "extras" is posted alone and open, and a user's offer on "extras" asks for one objekt on "extras" and gives HyeRin 301Z #1203
- **THEN** the offer is sent

#### Scenario: Top-up on a post without a want list
- **WHEN** the user's offer on the closed "extras" instead asks for one objekt on "extras" and gives nothing but 6,000 KRW
- **THEN** the offer is sent

#### Scenario: Asks for nothing
- **WHEN** "doubles" is closed, and a user's offer with Offer on "doubles" asks for nothing and gives one collection on "hunting" and one only on "wishlist"
- **THEN** the offer is refused as not wanted, naming the "wishlist" give: an offer that asks for nothing is held to its post's want list

#### Scenario: Asks for nothing, wanted
- **WHEN** "doubles" is closed, and a user's offer with Offer on "doubles" asks for nothing and gives SeoYeon 204Z #88, on "hunting", for a top-up
- **THEN** the offer is sent

#### Scenario: Asks for nothing on a post without a want list
- **WHEN** rin.trades has "extras" posted alone and closed, and "hunting" and "wishlist" on Trade, and a user's offer with Offer on "extras" asks for nothing
- **THEN** any objekt it gives, even one on "wishlist", is refused as not wanted

#### Scenario: From a Buy post
- **WHEN** rin.trades has the Buy post "looking for" (a want list leading its own post), closed, and a user's offer with Offer on "looking for" asks for nothing
- **THEN** a give on "looking for" is sent, and a give only on "hunting" is refused as not wanted

#### Scenario: From a Buy post, then an ask
- **WHEN** a request names the Buy post "looking for" and also asks for one objekt from "doubles", which is closed
- **THEN** it is not refused for asking: the gives are held to "hunting", a give only on "looking for" is refused as not wanted, and the offer is on "doubles"

#### Scenario: Counter asks only for what they offered
- **WHEN** rin.trades's "doubles" (want list "hunting") is closed and "spares" (want list "wishlist") is open, rin.trades offered HyeRin 301Z #1203, and the user counters, keeping #1203 under You get, asking for nothing else and giving a collection only on "wishlist"
- **THEN** the counter is refused as not wanted: an offer on no post is checked against the want lists of the closed posts, here "hunting"

#### Scenario: Counter when every post is open
- **WHEN** every post of rin.trades's is open, and the user counters as above
- **THEN** the counter is sent

#### Scenario: Gives only from an older tab
- **WHEN** a tab loaded before every offer had to ask from one post sends an offer to rin.trades that asks for nothing, names no post, and gives a collection only on "hunting", while "doubles" is closed
- **THEN** the offer is sent: its gives are checked against the want lists of the closed posts

#### Scenario: No post
- **WHEN** rin.trades has no have or sale list on Trade, and the Buy posts "hunting" and "wishlist", both closed, and a user's offer naming no post gives one collection on each
- **THEN** the offer is sent: an offer on no post may give from the want list of any closed post

#### Scenario: Want list kept off Trade
- **WHEN** rin.trades has no have or sale list on Trade and the closed Buy post "hunting", and a user's offer naming no post gives a collection that is only on rin.trades's want list "private", which is not shown on Trade
- **THEN** the offer is refused as not wanted

#### Scenario: Cash buy
- **WHEN** "doubles" is closed, and a user offers nothing under You give for SeoYeon 204Z #537 plus 6,000 KRW
- **THEN** the offer is sent

#### Scenario: Counter gives what they asked for
- **WHEN** rin.trades, with every post closed, offered to take the user's JiWoo 108Z #88, which is on none of rin.trades's want lists, and the user counters, still giving #88 and adding a top-up
- **THEN** the counter is sent

#### Scenario: No want list on Trade
- **WHEN** rin.trades has no post on Trade, and a user's offer gives any objekt they own
- **THEN** the offer is sent

#### Scenario: Posts but no want list on Trade
- **WHEN** rin.trades has "extras" as their only post, closed, and no want list on Trade, and a user's offer on "extras" gives an objekt
- **THEN** the offer is refused as not wanted

#### Scenario: Open offers stay
- **WHEN** a user's offer giving an unwanted objekt is open, and rin.trades then removes "Open to other offers" from its post
- **THEN** the offer stays open, and rin.trades may still accept it

### Requirement: Builder for a want-only recipient
The rule filters the offer while the post that holds it is closed (holds no "Open to other offers"), or, for an offer on no post, while any of the partner's posts on Trade is closed (see Recipients who take only what they want). When the rule filters the offer, You give's "Only what they want" SHALL be on and locked from the first frame, and a line SHALL say what it keeps to. It keeps to the want list the rule holds the offer to, and the line names the want list of {list}: the post under Offer on, a Buy post included, or, for a partner with no have or sale list on Trade, the Buy post the builder started from. Where the offer is on no post, it keeps to the want lists of their closed posts on Trade, and the line says their want lists. Where the rule holds the offer to a closed post without a want list, You give SHALL have no Add button and the line SHALL say that {name} takes no objekts on {post} and a top-up can be offered instead. The switch, its line and You give's picker SHALL follow the first ask added under You get, the last one removed, and Offer on when it changes. Offer on itself SHALL keep choosing where You get's asks come from.

Each give that is not on the Want of the post the offer is on SHALL carry the mark "Not on their Want", from the first frame it is known, whether or not the post is open:
- on an open post, as a warning: the offer can still be sent, and the line says they are open to other offers but may decline;
- on a closed post, as a refusal: Send SHALL stay disabled until the give is removed or Offer on changes, as the server refuses it as not wanted, and You give's banner counts it.

On a post without a want list, every give is not on its Want. An offer on no post SHALL mark as refused each give off the want lists of the partner's closed posts, and SHALL mark nothing when every post is open. A give the recipient asked for in the countered offer SHALL carry no mark, warning or refusal, since every case exempts it. A give the server refuses as not wanted at Send SHALL carry the refusal mark too.

#### Scenario: Switch locked on
- **WHEN** the sender opens the builder for rin.trades, whose post "doubles", paired with the want list "hunting", is closed
- **THEN** with Offer on "doubles", You give's "Only what they want" is on and can't be turned off, the line reads that rin.trades only takes objekts on the want list of doubles, and the picker shows only collections on "hunting"

#### Scenario: Before the first ask
- **WHEN** rin.trades also has "wishlist" on Trade paired with "spares", which is closed too, Offer on reads "doubles", and You get holds nothing
- **THEN** You give's picker shows only collections on "hunting", never one only on "wishlist", and the line names the want list of doubles

#### Scenario: Changing the post
- **WHEN** the sender changes Offer on from "doubles" to "spares"
- **THEN** the line names the want list of spares, and You give's picker shows only collections on "wishlist"

#### Scenario: Started from a Buy post
- **WHEN** the sender chooses Make offer on rin.trades's Buy post "looking for", which is closed, and rin.trades has "doubles" then "spares" on Trade
- **THEN** Offer on reads "looking for", the line reads that rin.trades only takes objekts on the want list of looking for, and You give's picker shows only collections on "looking for"

#### Scenario: Buy post start, changing the post
- **WHEN** You get holds nothing and the sender changes Offer on to "spares"
- **THEN** the line names the want list of spares, and You give's picker shows only collections on "wishlist"

#### Scenario: First ask added
- **WHEN** the sender, started from "looking for", changes Offer on to "doubles" and adds one objekt from it under You get
- **THEN** the line names the want list of doubles and You give's picker shows only collections on "hunting"; changing Offer on back to "looking for" brings back looking for and outlines that ask with "Not on looking for"

#### Scenario: Changing to a post without a want list
- **WHEN** the sender changes Offer on to rin.trades's "extras", posted alone and closed, whether or not You get holds anything
- **THEN** "Only what they want" stays on and locked, You give has no Add button, and the line reads that extras has no want list, so rin.trades takes no objekts on it, and a top-up can be offered

#### Scenario: Post without a want list, nothing asked
- **WHEN** Offer on reads "extras", posted alone and closed, and You get holds nothing
- **THEN** "Only what they want" stays on and locked, You give has no Add button, and the line reads that extras has no want list, so rin.trades takes no objekts on it: a top-up can still be offered

#### Scenario: Gives already on the side
- **WHEN** You give holds picks and the sender changes Offer on to the closed "extras"
- **THEN** each pick is marked "Not on their Want" as refused, You give's banner counts them, and Send is disabled until they are removed or Offer on changes back

#### Scenario: Warning on an open post
- **WHEN** rin.trades's "doubles", paired with "hunting", is open, and the sender gives SeoYeon 204Z #88, on "hunting", and HyeRin 301Z #1203, which is not
- **THEN** #1203 is marked "Not on their Want" as a warning, #88 has no mark, "Only what they want" starts off, and Send stays enabled; the offer is sent

#### Scenario: Warning on an open post without a want list
- **WHEN** rin.trades's "extras", posted alone, is open, and the sender gives HyeRin 301Z #1203
- **THEN** #1203 is marked "Not on their Want" as a warning, and Send stays enabled

#### Scenario: Counter asking for nothing new
- **WHEN** the sender counters rin.trades's offer, keeping under You get only objekts rin.trades offered
- **THEN** the line reads that rin.trades only takes objekts on their want lists, and the picker shows collections on the want list of any of their closed posts, whatever Offer on reads

#### Scenario: Counter when every post is open
- **WHEN** the sender counters as above, and every post of rin.trades's is open
- **THEN** "Only what they want" starts off, and no give carries "Not on their Want"

#### Scenario: Counter keeps a give they asked for
- **WHEN** rin.trades, with every post closed, offered to take the user's JiWoo 108Z #88, which is on none of rin.trades's want lists, and the user counters, still giving #88
- **THEN** #88 carries no "Not on their Want" mark, and Send stays enabled

#### Scenario: Partner with no posts
- **WHEN** rin.trades has no have or sale list on Trade, and the Buy posts "hunting" and "wishlist" on Trade, both closed, and the builder names no post
- **THEN** "Only what they want" is on and can't be turned off, the line reads that rin.trades only takes objekts on their want lists, and the picker shows collections on "hunting" or "wishlist"

#### Scenario: Partner with no posts, from their Buy post
- **WHEN** rin.trades, as above, and the sender chooses Make offer on "hunting"
- **THEN** the line names the want list of hunting and the picker shows only collections on "hunting"

#### Scenario: Refused on send
- **WHEN** rin.trades removes a collection from "hunting" after the sender picked it, and the sender chooses Send
- **THEN** the server refuses it as not wanted, and that pick is marked "Not on their Want" as refused and counted in You give's banner

#### Scenario: Setting off
- **WHEN** the sender opens the builder for rin.trades with Offer on "doubles", which is open, while "spares" is closed
- **THEN** "Only what they want" starts off and may be turned on, as before; changing Offer on to "spares" turns it on and locks it, and changing back unlocks it

### Requirement: Choosing the post
A **Buy post** is a want list of the partner's on Trade, with at least one entry, that leads its own post: no have or sale list is paired with it.

When the partner has a have or sale list on Trade (One post per offer), the builder's header SHALL hold an **Offer on** choice: each of those lists, then each of their Buy posts, each by type badge and name, with no "No post". A counter SHALL offer no Buy post. With exactly one choice it SHALL instead read the line "Offer on {post}", with no choice. Where it opens is in Where Offer on opens. You get's button SHALL read "Add from {post}" and its picker SHALL show only that post, with no List choice. With two or more have or sale lists, a line under You get SHALL say another post takes a separate offer; with one, no such line shows. A pick from another list SHALL be one that can't be sent, "Not on {post}".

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
- **WHEN** rin.trades has the have list "doubles", paired with the want list "wishlist", and the Buy post "looking for" on Trade, and the sender opens the builder from their conversation with rin.trades
- **THEN** Offer on reads "doubles" and offers "doubles", then "looking for" with the Want badge; "wishlist" is not offered, and no line under You get speaks of another post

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

### Requirement: Nudge after declining an unwanted offer
When the recipient declines an offer on one of their posts holding a "Not on your wants" item, while that post is open (holds "Open to other offers") and has a want list on Trade, a notice SHALL offer to remove "Open to other offers" from that post, naming it, with a button that saves it on that post only. An offer on no post SHALL show no such notice. Once it has shown, that browser SHALL not show it again, since a notice that closes on its own can't be told from one dismissed. Removing the item SHALL not touch other open offers or the recipient's other posts.

#### Scenario: Nudge shown
- **WHEN** rin.trades's "doubles", whose want list "hunting" is on Trade, is open, and rin.trades declines an offer on "doubles" whose HyeRin 301Z #1203 reads "Not on your wants"
- **THEN** a notice offers to remove Open to other offers from doubles, so it takes only what's on its Want

#### Scenario: Turn it on
- **WHEN** rin.trades chooses Remove in that notice
- **THEN** "doubles" is closed, Edit post for "doubles" shows no "Open to other offers", rin.trades's other posts keep theirs, and the notice closes

#### Scenario: Shown once
- **WHEN** the notice has shown, and rin.trades declines another such offer in the same browser
- **THEN** no notice to remove the item shows

#### Scenario: No nudge for wanted gives
- **WHEN** rin.trades declines an offer whose gives are all on their want lists
- **THEN** no notice to remove the item shows

#### Scenario: No nudge without a want list on Trade
- **WHEN** rin.trades declines an offer on "extras", posted alone, holding a "Not on your wants" item
- **THEN** no notice to remove the item shows, since "extras" would then take no objekts at all

#### Scenario: No nudge on no post
- **WHEN** rin.trades declines a counter that asks only for objekts rin.trades offered, holding a "Not on your wants" item
- **THEN** no notice to remove the item shows

#### Scenario: Setting already on
- **WHEN** "doubles" is closed and rin.trades declines an offer on "doubles" that was open before they removed the item, holding a "Not on your wants" item
- **THEN** no notice to remove the item shows

### Requirement: The post an offer is on
An offer SHALL store its post: the Offer on choice or the post it started from, else the one list its asks fit. An offer that asks for nothing new SHALL be on the post under Offer on too, and an offer that names a Buy post and asks for nothing new SHALL be on that Buy post, for a partner with or without a have or sale list on Trade. A counter that asks only for objekts the recipient offered is on no post. An offer to a partner with no have or sale list on Trade that names no Buy post, one from a client that named no post and asks for nothing new, and one sent across posts before every offer had to ask from one, are on no post.

After sending, the offer card and the offer page SHALL read "Offer on {post}" for both people, naming the post as it is now: when its owner later edits the post, swapping or dropping any of its lists, or pairs a Buy post with a have list, the line SHALL name the list that leads the post now. When the post no longer exists but the list the offer was sent on still does, the line SHALL name that list. An offer on no post SHALL show no "Offer on" line and no other mark about posts, and an offer whose post and list are both deleted later SHALL drop it.

#### Scenario: Both sides see it
- **WHEN** an offer on "doubles" is sent
- **THEN** both the sender's and rin.trades's card in their conversation read "Offer on doubles"

#### Scenario: Gives only
- **WHEN** an offer to rin.trades with Offer on "doubles" gives objekts for a top-up and asks for nothing
- **THEN** both cards read "Offer on doubles"

#### Scenario: Gives only from a Buy post
- **WHEN** an offer with Offer on rin.trades's Buy post "looking for" gives objekts and asks for nothing
- **THEN** both cards read "Offer on looking for"

#### Scenario: Buy post named, with an ask
- **WHEN** a request names the Buy post "looking for" and asks for one objekt on "doubles"
- **THEN** both cards read "Offer on doubles"

#### Scenario: Gives only from a Buy post of a partner with no lists
- **WHEN** rin.trades has no have or sale list on Trade, and an offer started from their Buy post "looking for" gives objekts and asks for nothing
- **THEN** both cards read "Offer on looking for"

#### Scenario: Counter asking for nothing new
- **WHEN** the user counters rin.trades's offer, keeping only objekts rin.trades offered under You get
- **THEN** neither card reads "Offer on", whatever Offer on read in the builder

#### Scenario: Gives only from an older tab
- **WHEN** a tab loaded before every offer had to ask from one post sends an offer that asks for nothing and names no post
- **THEN** neither card reads "Offer on", and its gives are checked against the want lists of the posts that are not open to other offers

#### Scenario: Partner with no lists
- **WHEN** a user's offer to rin.trades, who has no post on Trade, gives objekts for a top-up
- **THEN** neither card reads "Offer on"

#### Scenario: Post edited
- **WHEN** an offer on rin.trades's post pairing "doubles" with the want list "hunting" was sent, and rin.trades then edits that post to swap "doubles" for the have list "spares"
- **THEN** both cards read "Offer on spares", and the offer's items still name the lists they came from

#### Scenario: Buy post paired
- **WHEN** an offer on rin.trades's Buy post "looking for" was sent, and rin.trades then pairs the have list "doubles" with it
- **THEN** both cards read "Offer on doubles"

#### Scenario: Lead deleted, post kept
- **WHEN** an offer on rin.trades's post pairing "doubles" with the want list "hunting", both on Trade, was sent, and rin.trades then deletes "doubles"
- **THEN** both cards read "Offer on hunting", the Buy post the post became

#### Scenario: Post gone, list kept
- **WHEN** an offer on "doubles" was sent, and the post ends while "doubles" still exists
- **THEN** both cards read "Offer on doubles"

#### Scenario: Post deleted
- **WHEN** rin.trades deletes "doubles", posted alone, after the offer was sent
- **THEN** neither card reads "Offer on"

#### Scenario: Across posts
- **WHEN** an offer to rin.trades asking from "doubles" and "spares" was sent before every offer had to ask from one post
- **THEN** neither card reads "Offer on" or names rin.trades's posts, and its items, Accept, Decline and Counter are as on any offer

### Requirement: Copies grouped by collection in the pickers
Each picker (You give, and You get over lists) SHALL show one tile per collection, standing for every copy of it the picker shows. A collection with exactly one copy shown by serial and none reached only in any serial SHALL toggle that copy at once. One whose copies are all in any serial SHALL pick one copy and show the count under it. Any other SHALL open the serial dialog over the picker, which stays a side sheet.

#### Scenario: Several copies
- **WHEN** rin.trades's have list "doubles" shows serials and lists twelve HeeJin 101Z, and the sender opens You get's picker
- **THEN** HeeJin 101Z is one tile reading "Choose from 12 serials", and choosing it opens its serial dialog over the picker

#### Scenario: One copy
- **WHEN** rin.trades's sale list "spares" lists HyeRin 301Z #1203 and no other HyeRin 301Z, and the sender chooses its tile
- **THEN** the tile reads "#1203", #1203 is picked with a check on the card, and choosing the tile again unpicks it

#### Scenario: Serials hidden
- **WHEN** rin.trades's list "quiet haves" hides serials and lists three ChaeYeon 105Z, and the sender chooses its tile
- **THEN** the tile reads "Any serial · 3 available", one copy is picked, the count under the tile reads 1 with "They choose the serial", and focus stays on the tile

#### Scenario: One shown copy and hidden copies
- **WHEN** "spares" lists SooMin 204Z #615, "quiet haves" lists two SooMin 204Z, and Offer on reads "spares"
- **THEN** the SooMin 204Z tile reads "#615" with no "Any serial · 2 more", and choosing it picks #615 at once

#### Scenario: Your own copies
- **WHEN** the sender holds Mayu 210Z #57, #212 and #498 and opens You give's picker
- **THEN** Mayu 210Z is one tile reading "Choose from 3 serials", and its serial dialog offers no "Any serial"

### Requirement: Sort in the pickers
Each picker (You give, and You get over lists) SHALL offer a **Sort** select, labelled "Sort by", with two orders. The first is the picker's default order, selected until the user picks another: "Newest received" in You give, collections by their most recently received copy, newest first; "List order" in You get over lists, collections in the order the post lists them. The second is "Collection No.".

#### Scenario: List order in You get
- **WHEN** rin.trades's post "doubles" lists HeeJin 101Z, then Kaede 301Z, then YooYeon 110Z, and the sender opens You get's picker
- **THEN** Sort reads "List order" and the tiles follow the list, and after the sender picks "Collection No." they read HeeJin 101Z, YooYeon 110Z, Kaede 301Z

### Requirement: Sorting keeps collections whole
Sort SHALL order whole collections, each tile's copies in ascending serial order, and a page SHALL still end where a collection ends. Loading more SHALL continue in the chosen order. "From your have lists" SHALL follow Collection No. when chosen, else keep its list order. Changing Sort SHALL show the first page again and keep every pick.

#### Scenario: Paging by collection number
- **WHEN** the sender holds one copy each of 260 collections and sorts You give's picker by "Collection No."
- **THEN** the first page holds the 200 collections that come first by number, and the next page holds the other 60, still by number

#### Scenario: Changing Sort keeps picks
- **WHEN** the sender has picked Mayu 210Z #212 and HeeJin 110Z #3 and changes Sort
- **THEN** the picker shows its first page in the new order, and both picks stay checked and counted in the footer
