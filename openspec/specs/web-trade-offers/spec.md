# web-trade-offers Specification

## Purpose
Offers between two accounts on `apps/web`: specific objekts (or any copy) on each side with an optional unverified money top-up, sent and countered inside a conversation, accepted into a trade that reserves its objekts, and tracked under Trade › My trades (`/trade/mine`).

## Requirements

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

### Requirement: Checks before sending
Before an offer is sent, each specific objekt SHALL be checked against current on-chain ownership:
- each one must be owned by an address linked to the side that gives it;
- each one must be transferable;
- none may be in an accepted trade that is still in progress.

An objekt that the offer keeps from the one it takes over from, and that was already sent, SHALL pass these checks (see Keeping an objekt that was already sent).

An offer that fails any of these checks SHALL be refused, naming the objekt. An objekt that is already in another of the user's own open offers SHALL show a warning naming that offer, and SHALL still be sendable. An open offer between two other members SHALL show nothing: no one learns what other members are offering.

#### Scenario: Not transferable
- **WHEN** the user adds Kaede Divine01 322Z #14, which is not transferable
- **THEN** the builder marks it "Not transferable" and it can't be added

#### Scenario: Already offered elsewhere
- **WHEN** the user adds JiWoo Cream01 108Z #88, which is in their own open offer O-874
- **THEN** the builder shows "Also in your open offer O-874" and the offer can still be sent

#### Scenario: In someone else's offer
- **WHEN** the user adds HeeJin A2 201Z #290, which is in open offer O-171 between two other members
- **THEN** the builder shows no warning about it, and the offer can still be sent

#### Scenario: Reserved
- **WHEN** the user adds an objekt that is part of an accepted trade in progress
- **THEN** the offer is refused for that objekt

#### Scenario: Promised to a trade asking for any copy
- **WHEN** the user holds JiWoo D333Z #76 and #80, an accepted trade in progress asks them for any copy of D333Z, and they add both to an offer
- **THEN** the offer is refused naming #80, the last added, as already promised to a trade in progress; with #80 taken out, #76 can be sent

### Requirement: Offer lifecycle
A conversation SHALL hold at most one open offer:
- **Counter**: when the recipient of the open offer sends one, it replaces that offer, which becomes Countered.
- **Replace**: when the sender of the open offer sends one, it replaces their own, which becomes Withdrawn.
- **Recipient** actions on an open offer: Accept, Decline or Counter.
- **Sender** actions on an open offer: Withdraw.
- **Expiry**: an open offer SHALL expire 7 days after it was sent, and can't be accepted after that.

Decline and Withdraw SHALL be held for 5 seconds before they reach the server. While held:
- a notice SHALL read "Offer declined" or "Offer withdrawn" and offer Undo;
- the offer card SHALL show "Declining…" or "Withdrawing…" with its own Undo in place of its actions, and focus SHALL move to that Undo;
- Undo, from the notice or the card, SHALL cancel the hold: nothing is sent, the partner is not notified, the card's actions return and focus returns to the button that started it.

When the hold ends the action SHALL be sent, also when the user has left the thread; a refusal shows the usual error notice and refreshes the offer. Closing or reloading the tab during a hold SHALL leave the offer open.

#### Scenario: Counter
- **WHEN** rin.trades counters O-881 with O-882
- **THEN** O-881 shows Countered and collapses, and O-882 shows "waiting for you" to the original sender

#### Scenario: Expired
- **WHEN** a user opens an offer sent 8 days ago that nobody answered
- **THEN** it shows Expired and has no Accept action

#### Scenario: Decline, then Undo
- **WHEN** izrin96 taps Decline on O-258 and taps Undo within 5 seconds
- **THEN** no request is sent, jiliijlilji gets no notification, O-258 shows Decline, Counter and Accept again, and focus is on Decline

#### Scenario: Decline goes through
- **WHEN** izrin96 taps Decline on O-258 and does nothing for 5 seconds
- **THEN** O-258 is declined, the card shows Declined, and jiliijlilji is notified as before

#### Scenario: Withdraw, then leave
- **WHEN** jiliijlilji taps Withdraw on their open offer and opens another conversation within 5 seconds
- **THEN** the offer is still withdrawn when the 5 seconds end

#### Scenario: Tab closed during the hold
- **WHEN** izrin96 taps Decline on O-258 and closes the tab within 5 seconds
- **THEN** O-258 stays open

### Requirement: Accept creates a trade
Accepting SHALL first recheck every objekt in the offer against current ownership and transferability. For any-copy items, the giver must hold enough copies that are transferable and not reserved. If the recheck passes, accepting SHALL:
- create a trade, shown as T-<number>, with one leg per objekt;
- reserve every specific objekt in it;
- cancel the other offers that hold one (see Accept cancels the other offers).

Of two offers holding the same objekt, the first accepted wins.

#### Scenario: First accepted wins
- **WHEN** O-874 and O-881 both hold JiWoo 108Z #88, and O-881 is accepted
- **THEN** O-881 becomes trade T-1042, and O-874 shows Cancelled and says who traded JiWoo 108Z #88

#### Scenario: Owner sold it meanwhile
- **WHEN** the recipient accepts an offer whose objekt has left the sender's wallet
- **THEN** the accept is refused, naming the objekt, and the offer stays open

#### Scenario: Racing accepts
- **WHEN** two offers holding the same objekt are accepted at the same moment
- **THEN** exactly one becomes a trade, and the other is refused as reserved

### Requirement: Offer builder
The builder SHALL be a page, `/trade/@<handle>/offer` (see Offer page), never a dialog. It shows:
- You get, with an Add picker over the allowed entries of the post chosen under Offer on, labelled "Add from {post}", and no Add picker while Offer on names one of the partner's Buy posts (see Choosing the post); or, when the partner has no have or sale list bound to a Cosmo profile and on Trade, no Add picker, and a line saying {name} has nothing on Trade to ask for and that the sender can still offer objekts or a top-up;
- You give, with an Add picker over the sender's own objekts, entries on their bound have and sale lists first (while the picker is grouped, only those the partner added by hand: see From your have lists in a grouped picker);
- the top-up and the note.

You get's picker over lists SHALL show the post chosen under Offer on, which opens as Where Offer on opens says: on the listing's sale list when opened from a Market listing.

Each picker SHALL show one tile per collection (see Copies grouped by collection in the pickers). Each copy a picker shows SHALL show its flags (not transferable, reserved, in another of the user's own open offers), whatever Sort and Hide not transferable are set to: on its tile when the tile stands for that one copy, else on its row in the serial dialog (see Serial dialog), with the tile counting the copies it shows that can't be offered. Hide not transferable decides which copies are shown (see Hide not transferable in the pickers). Send SHALL stay disabled until the offer holds at least one objekt.

Each picker SHALL narrow by artist, member, season, class, collection number, and online or offline, in that order, with the same controls as the page filter bar, where artist, member, season, class and collection number each take more than one value, picking artists limits the member choices to those artists' members, and a Reset clears every filter but the matching switch, Sort and Hide not transferable; and SHALL load more as it scrolls, up to 200 objekts at a time, so a long list does not land at once. A page SHALL end where a collection ends: a collection's copies SHALL never be split across two pages, and a collection with more than 200 copies SHALL be a page of its own. Each SHALL also offer a matching switch:
- You give: "Only what they want", on when the picker opens, keeping to the want list of the post under Offer on (see Only what they want follows the post).
- You get: "Only what I want", off by default, keeps collections on the sender's want lists.

Each picker SHALL also offer Sort and Hide not transferable, after the matching switch (see Sort in the pickers and Hide not transferable in the pickers).

Below `sm`, each picker SHALL keep only its search field and a Filters button in view, the button counting the filters, List, matching switch and Hide not transferable that are set, and not Sort; choosing it SHALL show those controls in place. Its description SHALL be read to assistive technology only, and its footer SHALL be one row: the picked count, Cancel and Done.

You give's picker SHALL offer a **List** choice, after the filters: All your objekts, the default, which shows the have and sale list entries first as above; or one of the sender's have, sale or general lists, each shown with its list type badge, which shows only the objekts on that list the sender still holds at a linked address, with no separate list-first section. The filters and the matching switch apply on top of List.

You get's picker over lists SHALL offer no **List** choice: it shows only the entries of the post chosen under Offer on that the sender may ask for, and the filters and the matching switch apply on top of it. Another of the partner's posts is reached by changing Offer on.

An empty You get picker over lists SHALL say why: the partner lists nothing the sender may ask for; nothing matches the filters; or nothing on the post is available, since what they listed was traded away or can't be transferred. The first reason SHALL win over the filters. In either picker, when the matching switch is on and no other filter is set, "nothing matches the filters" SHALL instead say that nothing held is on the other side's want lists ("rin.trades holds nothing on your want lists" in You get, "You hold nothing on rin.trades's want lists" in You give, or "You hold nothing on the want list of doubles" in You give while the switch keeps to the want list of the post "doubles") and offer a button that turns the switch off: "Turn off" in You get, "Show all my objekts" in You give. While You give's switch is locked there SHALL be no button (see Builder for a want-only recipient). When Hide not transferable is what empties a picker, the picker says so instead (see Hide not transferable in the pickers).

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
- **WHEN** a sender with a want list opens the builder on rin.trades's open post "doubles"
- **THEN** You get's "Only what I want" is off, and its picker lists every entry of "doubles" the sender may ask for; You give's switch starts on instead (see Only what they want follows the post)

#### Scenario: A collection's copies on one page
- **WHEN** the sender holds one copy each of 199 collections, all received after their newest JiWoo 207Z, and three JiWoo 207Z, and opens You give's picker with All your objekts and Sort on "Newest received"
- **THEN** the first page holds the 199 and no JiWoo 207Z, and the next page holds all three JiWoo 207Z in one tile

#### Scenario: Turn off in You get
- **WHEN** "Only what I want" is on, nothing on "doubles" is on the sender's want lists, and nothing else is set
- **THEN** You get's picker says that rin.trades holds nothing on the sender's want lists, and its button reads "Turn off"

### Requirement: Hidden serials stay hidden in offers
When an entry on the recipient's list comes from a list that hides serial numbers, the offer builder's You get picker SHALL offer it only as "any copy" of its collection. Neither that entry nor the recipient's other copies of the collection SHALL be shown or pickable by serial through that entry.

A request asking for a specific objekt SHALL be refused unless that objekt is reachable through an entry on a list that shows serials, or it was under You give in the offer being countered. A copy listed only on hidden-serial lists can still be asked for as any copy.

Asking for any copy SHALL draw only on the copies the entries of the list the offer asks from open (see One post per offer), while the recipient still holds them, transferable and unreserved: an entry for the whole collection, on any list, opens every copy the recipient holds; otherwise the entries open the specific objekts they name, on a list that hides serials or on one that shows them. Copies the same offer asks for by serial SHALL not count toward its any-copy asks. The picker's "N available" and the most copies a request may ask for SHALL count only what is left.

An any-copy item SHALL read "Any serial · N available" in You get's picker and "Any serial · N held" in You give, N being the copies the holder spares. When the same copies are not also offered by serial, as on a list that hides serials, the picked item SHALL show a count from 1 up to N under its tile, with − and + buttons and "They choose the serial"; − at 1 takes it out, and + stops at N or at the side's 200. When the collection also has copies shown by serial, that count SHALL sit in the serial dialog (see Any serial in the serial dialog), the tile SHALL read "Any serial · N more", N counting only the copies no shown serial stands for, and serials checked beside it SHALL not lower N. When every copy the ask could take is also offered by serial, the item SHALL stay a single pick, the "Any serial" checkbox in the serial dialog, and more copies are picked by serial; a count above 1 already held there SHALL show as a count that can only come down. Each copy SHALL count toward the 200, and You get SHALL list the item once with "× N" when N is more than 1, as the sent offer's card does. The offer asks for each copy as its own item. When the holder now spares fewer copies than the count, the item SHALL read "Only N available" and block Send until the count comes down. On You give, a counter's any-copy ask for several copies SHALL take that many of the sender's own copies; when they hold fewer, the copies found and the rest still waiting SHALL each be removable on their own.

#### Scenario: Several copies of one collection
- **WHEN** rin.trades lists SeoYeon 204Z for the whole collection on a list that hides serials, spares three copies, and the user picks it and presses + twice
- **THEN** the picker reads 3, + is disabled, You get shows "SeoYeon 204Z × 3", the side counts 3, and the offer asks for three copies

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

### Requirement: Estimated serials are marked
A serial is exact when Cosmo supplied it or when it follows from one Cosmo supplied. That holds for an objekt minted before Cosmo's v1 metadata cutoff (2026-06-04 08:07:02 UTC), and for a later objekt that sits in an anchored range: a reserved token range of its collection that also holds a pre-cutoff objekt's serial, a reported serial recorded as a manual anchor, or, while the operator lets the serial job use them, a serial a connected account's Cosmo read confirmed (see `worker-offline-serials`). An objekt of an online collection minted after the cutoff is exact when, while the operator lets the serial job use online reads, a connected account's read confirmed that objekt's own serial and the shown serial equals it, or whenever a manual anchor on that objekt holds the shown serial (see `worker-online-serials`); a later objekt counted on from such a read or anchor is not. The mark SHALL count only confirmed serials the serial job has already rewritten the collection with, and SHALL NOT count a range whose confirmed serials, including ones not yet rewritten, disagree with each other, so the mark never calls a serial exact that the job left estimated. Every other serial of an objekt minted at or after the cutoff is one the system estimated. That covers an offline objekt in a range with no anchor, an objekt outside every stored range, and every other post-cutoff objekt of an online collection.

Wherever a trade surface shows a specific objekt's serial, an estimated serial SHALL read with a leading "~", as in "HyeRin 301Z ~#1203", and its accessible name SHALL say it is an estimate. An exact serial SHALL read as today ("#1203"). An objekt not yet numbered SHALL show its name with no serial.

The trade surfaces are:
- the offer builder's pickers and its chosen items;
- offer cards in chat;
- My trades rows;
- the trade page's legs, including a wrong copy's serial (see `web-verified-trades`).

When any objekt shown in the builder, or any waiting leg on the trade page, has an estimated serial, the surface SHALL say once that "~" marks an estimated number which Cosmo may show differently, and to check the objekt in Cosmo before sending.

#### Scenario: New collection
- **WHEN** the user adds a copy of an offline collection first minted last month, none of whose ranges holds an anchor, to You give
- **THEN** the picker tile and the chosen item read "~#88", and the builder shows the note about estimated numbers once

#### Scenario: Older objekt
- **WHEN** an offer holds an objekt minted in 2025
- **THEN** its serial reads "#537" with no mark, and no note shows for it

#### Scenario: New mint in an anchored range
- **WHEN** an offer holds an offline objekt minted last week whose reserved range also holds objekts minted before the cutoff
- **THEN** its serial reads "#1203" with no mark, and no note shows for it

#### Scenario: Reported serial anchors a range
- **WHEN** a range of a post-cutoff offline collection holds a manual anchor, and an offer holds another objekt of that range
- **THEN** that objekt's serial reads with no mark, while an objekt in a range of the same collection with no anchor reads with "~"

#### Scenario: New mint of an online collection
- **WHEN** an offer holds an objekt of an online collection minted after the cutoff
- **THEN** its serial reads with "~"

#### Scenario: Not numbered yet
- **WHEN** an offer holds an objekt minted a minute ago, before the worker numbered it
- **THEN** the item shows its collection name with no serial

#### Scenario: Confirmed serial anchors a range
- **WHEN** confirmed serials are enabled, a connected account's read confirmed token 51000250 as serial 251, its range holds no manual anchor or pre-cutoff serial, and an offer holds another objekt of that range
- **THEN** that objekt's serial reads with no mark

#### Scenario: Confirmed serial not yet applied
- **WHEN** confirmed serials are enabled and a connected account's read confirmed token 51000250 as serial 251 a minute ago, before the serial job rewrote its collection
- **THEN** an objekt of that range still reads with "~" until the serial job has rewritten the collection

#### Scenario: Confirmed serials not enabled
- **WHEN** confirmed serials are not enabled and a range holds only a confirmed serial
- **THEN** an objekt of that range reads with "~"

#### Scenario: An online objekt with its own manual anchor
- **WHEN** token 31268371 of Cream02 YuBin 354Z holds a manual anchor of 37, the site shows 37, and an offer holds 31268371
- **THEN** its serial reads "#37" with no mark, while 31268372, counted on from it, reads "~#38"

#### Scenario: An online objekt with its own read
- **WHEN** online reads are enabled, a connected account's read confirmed token 27735402 of Atom02 HeeJin 101Z as serial 1990, the site shows 1990, and an offer holds 27735402
- **THEN** its serial reads "#1990" with no mark

#### Scenario: An online objekt counted on from a read
- **WHEN** an offer holds the token after 27735402 in Atom02 HeeJin 101Z, which has no read of its own and shows 1991
- **THEN** its serial reads "~#1991"

#### Scenario: An online read the site does not show
- **WHEN** a read confirmed token 61000100 as 120, but the site still shows 118 because the serial job has not applied it or left it out as a conflict
- **THEN** its serial reads "~#118"

#### Scenario: Online reads not enabled
- **WHEN** online reads are not enabled and a read confirmed token 27735402's serial
- **THEN** its serial reads with "~"

### Requirement: My trades
`/trade/mine` SHALL list the signed-in user's offers and trades in four groups:
- **Needs you**: the open offers and running trades that wait for the user (see What My trades lists under Needs you);
- **Waiting for them**: open offers the user sent;
- **In progress**: the other trades that have not ended;
- **History**: ended offers and trades, newest first, loading more as the user scrolls.

Each row SHALL show the partner, the O or T number, a summary of both sides and its status. The summary names what the user gets, then what they give, each side behind the mark an offer card's side carries, in for You get and out for You give; assistive technology SHALL be told "You get" and "You give" in the marks' place. From the `sm` breakpoint up both sides SHALL share one line; below it each side SHALL have a line of its own, You get above You give. A side SHALL name a top-up's amount before its objekts. Where there is no room, a side's objekt names SHALL be cut short at the end; an amount and "Nothing" SHALL always show whole. It links to the conversation, or to the trade page for a trade. The status chip of an offer or trade that ended SHALL be green for a completed trade and red for a cancelled, failed or expired offer or trade, and neutral otherwise; an open one's, and a trade's that can still be rated, is in The chip of a My trades row. An in-progress trade's row SHALL also show a small ring filled to its share of verified transfers, with "n/m" beside it.

`/trade/mine/$tradeId` SHALL show a trade to its two parties only:
- a link back to My trades;
- its status, and what happens next (see `web-verified-trades`);
- when it was proposed and accepted, as steps of its progress (see `web-verified-trades`);
- each leg under You give or You get: the objekt and its state;
- Open chat, and an actions menu holding Report a problem and Cancel trade (see `web-verified-trades`).

Anyone else SHALL get the not-found page. A signed-out visitor SHALL be sent to `/login?redirect=` with the page's path.

#### Scenario: Needs you
- **WHEN** rin.trades counters the user's offer
- **THEN** My trades lists O-882 under Needs you, with "Waiting for you"

#### Scenario: Which side is which
- **WHEN** the user gets SeoYeon 204Z and gives HyeRin 301Z in O-882
- **THEN** its row shows the mark for coming in before SeoYeon 204Z and the mark for going out before HyeRin 301Z, and a screen reader reads "You get SeoYeon 204Z You give HyeRin 301Z"

#### Scenario: Two objekts a side on a small phone
- **WHEN** the row is shown at 320 px and each side names two objekts
- **THEN** You get has one line and You give the line under it, each behind its mark and cut at the end only if it is too long

#### Scenario: Money on a side
- **WHEN** the user gives two objekts and 120.00 USD for ten objekts
- **THEN** You give reads "$120.00" and then the two names, and at any width the amount shows whole

#### Scenario: Not a party
- **WHEN** a third account opens `/trade/mine/1042`
- **THEN** the not-found page is shown

#### Scenario: Progress on a row
- **WHEN** the user sent their objekt in a trade of two, it has verified, and the partner has not sent theirs
- **THEN** its row under In progress shows a ring half filled, "1/2" and an indigo "Waiting for them" chip

#### Scenario: Legs by side
- **WHEN** the user opens a trade where they give HyeRin 301Z #1203 and get SeoYeon 204Z #537
- **THEN** HyeRin 301Z #1203 is under You give and SeoYeon 204Z #537 under You get, with no from and to column

### Requirement: Offer rate limits
Sending an offer SHALL count toward the chat message limit. A user SHALL have at most 20 open sent offers at a time.

#### Scenario: Too many open offers
- **WHEN** a user with 20 open sent offers sends another
- **THEN** it is refused with "You have too many open offers. Withdraw one first."

### Requirement: Objekt data in monospace
On Trade pages, in offer cards in chat and in the offer builder, objekt data SHALL be set in the monospace font with tabular figures:
- O and T numbers;
- serials, with any "~" estimate mark;
- the "n/m" share of verified transfers;
- top-up amounts;
- the numbers in a reputation line (see `web-verified-trades`);
- counts shown as numbers beside a label, such as a section's "(N)";
- transaction hashes;
- the partner's name in the trade page's header, which is often an address.

Other names of people, and names of lists, collections and members, and sentences around these values, SHALL stay in the body font.

#### Scenario: My trades row
- **WHEN** the user sees an in-progress trade row with one of two transfers verified
- **THEN** "T-1042" and "1/2" are monospace, and the partner's name and the summary are not

#### Scenario: Reputation line
- **WHEN** a reputation line reads "31 verified · 100% · since Mar 2025"
- **THEN** "31" and "100%" are monospace and the words are not

#### Scenario: Trade page header
- **WHEN** the user opens a trade with rin.trades
- **THEN** "rin.trades" in the header is monospace, while names in the banner's sentences are not

### Requirement: Objekts sent before the accept
When a specific objekt of an open offer has moved from its giver to the other party since the offer was sent, the offer card SHALL mark that objekt as already sent, for both parties. The mark SHALL stay as it was when the offer ends without a trade, and SHALL not show once the offer is accepted. The mark SHALL appear within 3 minutes of the indexer recording the transfer, without a reload, and go away the same way if the objekt goes back to its giver while the offer is open. Any-copy items are never marked.

#### Scenario: One side sent
- **WHEN** only the sender has sent their objekt
- **THEN** within 3 minutes the card marks that objekt as sent, for both parties

#### Scenario: Sent back
- **WHEN** the sender's objekt was marked as sent, and the recipient sends it back to the sender
- **THEN** within 3 minutes the mark goes away, and the offer stays open

#### Scenario: Any-copy item
- **WHEN** an offer asks for any copy of Nien 205Z, and the recipient has sent one copy
- **THEN** the any-copy item is not marked

#### Scenario: Sent before the offer
- **WHEN** the giver sent the objekt to the other party before the offer was made
- **THEN** it is not marked as sent

#### Scenario: Offer ended
- **WHEN** mina's SeoAh 203Z #722 was marked as sent, and the offer then expires
- **THEN** the card still marks #722 as sent, for both parties

#### Scenario: Returned after the end
- **WHEN** the offer has ended, and the recipient sends #722 back to mina
- **THEN** the mark stays, since it says what had happened when the offer ended

### Requirement: Accept hint when everything was sent
When both sides of an open offer hold objekts and every one is a specific objekt marked as sent, the card SHALL show a hint above its actions:
- to the recipient: both sides are already delivered, and pressing Accept records the trade;
- to the sender: both sides are already delivered, and the trade is recorded once the recipient accepts.

The hint SHALL ignore the top-up, change nothing about the offer, and go away once the offer is no longer open.

#### Scenario: Both sides sent before anyone accepted
- **WHEN** O-180 offers Chaewon 361Z #87 for Chaeyeon 303A #12, and both parties send their objekt to the other on chain without pressing Accept
- **THEN** the recipient sees the hint to press Accept, and the sender sees that the trade is recorded once the recipient accepts

#### Scenario: Accept after the hint
- **WHEN** the recipient presses Accept on that offer
- **THEN** the trade is created, both legs verify from the earlier transfers, and it shows Completed

#### Scenario: Any-copy item in the offer
- **WHEN** an offer holds an any-copy item, and every specific objekt in it was sent
- **THEN** there is no hint

#### Scenario: Offer declined
- **WHEN** the recipient declines an offer showing the hint
- **THEN** the hint goes away

### Requirement: Picks in the builder
Each side of the offer builder SHALL show its picks as a grid of small cards, as many a row as the side's width allows (six at 1280 px, four on a phone), each with its art, collection code and serial (or its any-copy count) and a remove button named for the objekt. The grid SHALL grow with the page rather than scroll inside its side; the column keeps the top-up, the note and Send in reach whatever the count, and on a phone Send stays in the bottom bar. A pick's warnings SHALL show with its card. Each copy picked by serial SHALL keep a card of its own, however it was picked. A collection's cards SHALL sit together, its any-copy card first and then its serials in ascending order, the collections in the order they joined the side. The plus tile stands before the loose picks (see One add spot per side).

#### Scenario: Serials picked in one dialog
- **WHEN** the sender checks SeoYeon 204Z #904 and #537 in the serial dialog, confirms, and chooses Done
- **THEN** You get shows the plus tile and two cards side by side, SeoYeon 204Z #537 then #904, each with its own remove button, and the side counts 2

#### Scenario: Any card first
- **WHEN** You get holds SooMin 204Z #1077 and then two copies of SooMin 204Z in any serial
- **THEN** the SooMin 204Z card marked "×2" comes first, then #1077

#### Scenario: Large offer
- **WHEN** the sender holds 24 picks under You give and 31 under You get
- **THEN** each side shows its picks six a row at 1280 px, the page scrolls to show them all, and the column with the top-up, note and Send stays on screen

#### Scenario: Remove one
- **WHEN** the sender chooses the remove button on SeoAh 203Z #722
- **THEN** that pick leaves the side, and the side's count drops by one

#### Scenario: Several copies
- **WHEN** You get holds 3 copies of Lynn 301A in any serial
- **THEN** one card shows Lynn 301A marked "×3"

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

### Requirement: Matches added when the builder opens
Opened from a Trade row's Make offer, the builder SHALL add the sender's matches with the partner before it shows its sides, chosen by the rule the row's chip follows (see `web-trade-browse` Matches to the signed-in viewer):
- when the sender can swap with the partner (the row reads "You can swap N"), only the matches inside the pair of posts that score counts: You give gets one copy of each collection on the sender's post there that the partner's post wants, and You get one of each on the partner's post there that the sender's post wants;
- otherwise, only the direction with more matches, swaps and sales alike: one copy of each collection the sender has that the partner wants under You give, or one of each the partner has that the sender wants under You get, the latter only from one of the partner's posts (see Row matches from one post), the other side left empty. When both directions match equally, You get SHALL be filled.

The matches SHALL be read live, by the rules and the Compare with list the row counts with, up to 200 a side. You get's picker offers the post Offer on opens on, and the sender MAY change it to another of the partner's posts (see Choosing the post).

#### Scenario: A person the sender can swap with
- **WHEN** the sender's post P2 pairs have list "yooyeon spares" with want list "hyerin and kaede", jun.p's post holds Hyerin 302Z and wants Yooyeon 205Z, jun.p also holds 3 DCOs that the sender's other post P1 wants through its rule, and the sender chooses Make offer on jun.p's row, which reads "You can swap 1"
- **THEN** the builder opens with Yooyeon 205Z under You give and Hyerin 302Z under You get, and none of the DCOs

#### Scenario: A person who matches both ways across posts
- **WHEN** mina.k holds 2 DCOs on her have list "dco spares" that the sender's post P1 wants through its rule and wants Yooyeon 205Z from the sender's post P2, so her row reads "They have 2 you want · You have 1 they want" with no Can swap mark, and the sender chooses Make offer on her row
- **THEN** the builder opens with the 2 DCOs under You get and nothing under You give, Offer on reads "dco spares", and the line reads "Added from dco spares: 2 you get"

#### Scenario: From a Trade row
- **WHEN** rin.trades's row reads "They have 5 you want · You have 3 they want" with no Can swap mark, all 5 on rin.trades's "doubles", and the sender chooses Make offer on it
- **THEN** the builder opens with 5 under You get and nothing under You give

#### Scenario: Equal both ways
- **WHEN** a person's row reads "They have 2 you want · You have 2 they want" with no Can swap mark, both they have on one post, and the sender chooses Make offer on it
- **THEN** the builder opens with 2 under You get and nothing under You give

#### Scenario: Under Compare with
- **WHEN** the sender has Compare with set to their want list "ARTMS wants" on Browse, and chooses Make offer on rin.trades's row, which reads "They have 3 you want" only, all 3 on "doubles"
- **THEN** You get holds only the collections on "ARTMS wants" that rin.trades has, as the row counted them

#### Scenario: Over the limit
- **WHEN** the sender can swap with rin.trades inside one pair of posts, the sender's post there has 210 collections rin.trades's post wants, and rin.trades's post has 5 the sender's post wants
- **THEN** You give holds 200 of them, the line says more matched than fit, and the side limit doesn't keep Send disabled

#### Scenario: Adding what was left out
- **WHEN** the builder opened for mina.k with only You get filled
- **THEN** the sender can still add Yooyeon 205Z, or anything else on their lists, under You give, and the offer sends with it

### Requirement: Reading the matches
While the read runs, the builder SHALL show its title, a status line reading "Adding your matches…", a placeholder for each side and Cancel, and no picker, send hint or Send. The status line SHALL stay in one place from the first frame to the close, then say what was added or that the read failed. Focus SHALL start on the page's title.

#### Scenario: Loading
- **WHEN** the builder is reading the matches
- **THEN** it shows its title, the status line "Adding your matches…", a placeholder for each side and Cancel, with no picker, no "Add at least one objekt to either side." hint and no Send, and focus is on the page's title

#### Scenario: One status line throughout
- **WHEN** the read ends and the sides appear
- **THEN** "Adding your matches…" is replaced in the same status line by what was added, and no second status line or alert appears

### Requirement: Matches of one post
From Make offer on this post, or a conversation whose newest card is the partner's post card with a match, the builder SHALL add only matches through that post's lists: under You get those on its have or sale list, under You give those on its want list. When the sender can swap with the partner and that post is the partner's half of the pair the score counts, the builder SHALL add that pair's matches, as from the row; otherwise it SHALL add only the direction with more of the post's matches, You get on a tie. Offer on SHALL open on the post's have or sale list, as from a Market listing; on a Buy post, on that Buy post (see Where Offer on opens). You get's picker shows the post under Offer on, and an ask from another post is refused (see One post per offer). The line SHALL name the post, by its own name or else its list's.

#### Scenario: One post of two
- **WHEN** rin.trades has the WTT post "doubles" and "wants", and the WTS post "spares", open to swaps, which reads "2 you want", rin.trades's row reads "You can swap 3" through "doubles" and the sender's post "extras" and "binary hunt", and the sender chooses Make offer on this post on "doubles"
- **THEN** the builder opens with the 3 the pair swaps under each side, none from "spares" or through the sender's other posts, the line reads "Added from doubles: 3 you get and 3 you give", and Offer on reads "doubles"

#### Scenario: A post that matches both ways across the sender's posts
- **WHEN** rin.trades's WTT post "doubles" has 2 collections the sender's post P1 wants and wants 1 on the sender's post P2, rin.trades is not Can swap through it, and the sender chooses Make offer on this post on "doubles"
- **THEN** the builder opens with the 2 under You get, nothing under You give, and the line reads "Added from doubles: 2 you get"

#### Scenario: Another post of a Can swap person
- **WHEN** rin.trades's row reads "You can swap 3" through the post "doubles", rin.trades also has the WTS post "spares", open to swaps, which reads "2 you want", and the sender chooses Make offer on this post on "spares"
- **THEN** the builder opens with the 2 under You get, nothing under You give, and none from "doubles"

#### Scenario: WTB post
- **WHEN** jun.k has the WTT post "extras" and the WTB post "hunting", which reads "2 you have", and the sender chooses Make offer on this post on "hunting"
- **THEN** the builder opens with 2 under You give, nothing under You get, the line "Added from hunting: 2 you give", and Offer on reads "hunting" and offers "extras"

#### Scenario: From a conversation with a post card
- **WHEN** the sender opens Make offer in their conversation with rin.trades, whose newest card is the post card for "doubles" with "They have 2 you want"
- **THEN** the builder opens with the matches through "doubles" and its want list read now, chosen by the same rule, which may differ from the 2 saved on the card, and the line names "doubles"

#### Scenario: Asking past the post
- **WHEN** the builder opened from "doubles" with its matches under You get, and a request sends them with an objekt only on "spares"
- **THEN** the offer is refused as from another post, naming that objekt, and nothing is sent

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
When matches were added, the status line SHALL say how many it added to each side, You get first, with Remove matches, its counts fixed when the builder opens, and SHALL say when not all fit a side, sets included. It SHALL be ink on the progress tint, led by the swap arrows, with its numbers in mono. With one side added it names that side only, and "from your match" for 1. From a post, or when a row's You get matches were taken from one post (see Row matches from one post), it starts "Added from {list}:", where {list} is the post's own name, or its list's name when the post has none. The line SHALL read the same from the moment the builder opens.

#### Scenario: Line
- **WHEN** the builder opens with 3 under You give and 5 under You get from the matches
- **THEN** the line reads "Added 5 you get and 3 you give from your matches" with Remove matches

#### Scenario: One side only
- **WHEN** the matches add 2 under You give and nothing under You get
- **THEN** the line reads "Added 2 you give from your matches"

#### Scenario: One match
- **WHEN** the matches add 1 under You give and nothing under You get
- **THEN** the line reads "Added 1 you give from your match"

#### Scenario: One post's matches from a row
- **WHEN** a row's matches add 2 under You get from rin.trades's "doubles" and nothing under You give
- **THEN** the line reads "Added from doubles: 2 you get"

#### Scenario: A post with its own name
- **WHEN** rin.trades named the post of "doubles" "Spare SeoYeons", and the matches add 2 under You get from it
- **THEN** the line opens as "Added from Spare SeoYeons: 2 you get", and is read out once

#### Scenario: Older server
- **WHEN** the page is new and the server is not
- **THEN** the line names the post by its list

#### Scenario: More matched than fit
- **WHEN** 210 of the sender's collections match rin.trades's wants, and 5 of rin.trades's match the sender's
- **THEN** the line reads "Added 5 you get and 200 you give from your matches. Only 200 of the 210 that matched fit on You give."

#### Scenario: Sets fill the side
- **WHEN** 40 of the collections the sender wants are on the post, each only in a set of 10 of its own
- **THEN** the line reads "Added 200 you get from your matches. Only 20 of the 40 that matched fit on You get."

### Requirement: Remove matches and Undo
Remove matches SHALL take out every pick the matches added that is still there and keep the picks the sender added. The line SHALL then keep its slot and read "Took out {count} matches" ("1 match" for one) with Undo, and focus SHALL move to Undo. Undo SHALL put those picks back and show the line as it read when the builder opened. Once the sender has removed every added pick one by one, the line SHALL go.

#### Scenario: Remove matches keeps the sender's picks
- **WHEN** the builder opened with 3 and 5 from the matches, and the sender adds JiWoo 101Z under You get and then chooses Remove matches
- **THEN** both sides lose the 8 added matches, You get keeps JiWoo 101Z, the line reads "Took out 8 matches" with Undo, and focus is on Undo

#### Scenario: Undo
- **WHEN** the line reads "Took out 8 matches" and the sender chooses Undo
- **THEN** the 8 picks are back, the line reads "Added 5 you get and 3 you give from your matches", and focus is on Remove matches

#### Scenario: Counts stay as opened
- **WHEN** the sender removes one added pick from You get
- **THEN** the line still reads "Added 5 you get and 3 you give from your matches"

#### Scenario: Every added pick removed by hand
- **WHEN** the sender removes each of the 8 added picks with its own remove button
- **THEN** the line goes

### Requirement: Closing after matches were added
Leaving the page (see Leaving the offer page) SHALL ask nothing when the added picks are unchanged, or when the builder holds nothing (no picks, no top-up amount and no note), including after Remove matches. Otherwise leaving SHALL ask as for any draft.

#### Scenario: Close unchanged
- **WHEN** the sender activates Back without changing the added picks
- **THEN** the page is left without asking to discard

#### Scenario: Close empty after Remove matches
- **WHEN** the sender chooses Remove matches with no picks of their own, no top-up amount and no note, and then activates Cancel
- **THEN** the page is left without asking to discard

#### Scenario: Close with the sender's own pick
- **WHEN** the sender chooses Remove matches while JiWoo 101Z they added is still under You get, and then activates Back
- **THEN** it asks to discard, as for any draft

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

### Requirement: A failed read
If reading the matches fails, the builder SHALL open empty, and the status line SHALL read "Couldn't add your matches. Add objekts below." in the warning tone, never as an alert.

#### Scenario: Read fails
- **WHEN** reading the matches fails
- **THEN** the builder opens empty, the status line reads "Couldn't add your matches. Add objekts below." in the warning tone, and both pickers work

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

### Requirement: Offer page
Every Make offer and Counter SHALL open the offer page, `/trade/@<handle>/offer` of the partner (see `web-trade-person-pages` Trade handle): on a Trade row and each post's menu, the person and post pages, a post's "+N" sheet, a near match's Make offer with it, Make offer for this objekt on an objekt from a Trade post, chat's Add to message and deal strip, Counter, the trade page's status card, and a Market tab listing. The page SHALL start as the dialog did from the same place, with the same address, prefill and matches.

#### Scenario: From a Trade row
- **WHEN** a signed-in viewer activates Make offer on rin.trades's row on For you under Mutual only
- **THEN** rin.trades's offer page opens, addressed to the row's lead post, with the matches the row's chip counts added

#### Scenario: Counter
- **WHEN** the sender activates Counter on rin.trades's offer O-881 in their conversation
- **THEN** rin.trades's offer page opens titled as a counter, with O-881's picks and top-up, an empty note (O-881's note stays rin.trades's), and Send counter-offer

#### Scenario: From a Market listing
- **WHEN** the sender activates Make offer on rin.trades's listing of SeoYeon 204Z #537 from sale list "spares"
- **THEN** rin.trades's offer page opens with that objekt under You get, its picker opening on "spares"

#### Scenario: From an objekt on a post
- **WHEN** the sender activates Make offer for this objekt on SeoYeon 204Z opened from rin.trades's have list "doubles"
- **THEN** rin.trades's offer page opens addressed to "doubles", asking for SeoYeon 204Z (see Ask for one objekt of a post)

### Requirement: Offer page address
The page's URL SHALL say how the offer starts: the list or the conversation it is addressed to, which matches to add (the row's under its Compare with list and Mutual only, or one post's), a near match to add, the countered offer, a Market listing's objekt and sale list, or one collection of a Trade post's have or sale list, and where to return. It SHALL never carry the sender's picks; a Market link names only the one listed objekt it starts from, and a Trade post's objekt link only that collection and list, and RS when its tile shows it, never a copy. Reopening the URL SHALL start the offer again from the same point.

#### Scenario: Reload
- **WHEN** the sender reloads the page after adding one objekt of their own to the added matches
- **THEN** the browser asks to leave, and after leaving the page opens again with the matches added and without that objekt

#### Scenario: Countered offer not theirs
- **WHEN** the URL names an offer the viewer is not a party to, or one that is no longer open
- **THEN** the page says the offer can't be countered and offers Back

#### Scenario: Reload from a post's objekt
- **WHEN** the sender reloads an offer page opened by Make offer for this objekt on rin.trades's "doubles"
- **THEN** the page asks for that collection on "doubles" again, choosing the copy by what the list holds now

### Requirement: Offer page access
A signed-out visitor SHALL be sent to sign in and back. A handle other than the partner's canonical one SHALL redirect as on the person page, keeping the rest of the URL. A handle with no account SHALL show not found.

#### Scenario: Signed out
- **WHEN** a visitor without a session opens `/trade/@rin.trades/offer`
- **THEN** sign in opens, and after signing in they are back on that page

#### Scenario: Other nickname
- **WHEN** the sender opens `/trade/@rin.alt/offer?post=<spares slug>`, rin.alt being linked to rin.trades's account
- **THEN** the browser is at `/trade/@rin.trades/offer?post=<spares slug>`

### Requirement: Offer page layout
From `lg` up, the page SHALL hold a narrow column, the title over a sticky part with the money ("You pay" or the top-up), the note, Sending as with Receive at, the send hint and Send, beside a main area with the status line across its width and then Offer on with what the post asks and says, and You get and You give side by side. The title scrolls with the page. Back to <name> SHALL lead the page. Add SHALL open the picker in a sheet from the end edge, as wide as the main area, with the column still in view.

#### Scenario: Desktop
- **WHEN** the sender opens rin.trades's offer page at 1440 px with 200 matches from "doubles" added under You get
- **THEN** the column shows the title, top-up, note and Send, the line "Added from doubles: 200 you get…" spans the main area, Offer on follows it, and You get and You give sit side by side under it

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
Below `lg`, the page SHALL stack the title, the status line, Offer on with what the post asks and says, You get, You give, the money and the note, with Send and the send hint in a bottom bar, and the picker, and the serial dialog over it, SHALL take the full screen. On a purchase, where the two sides stack, "You pay" SHALL stand between You get and You give. The page SHALL not scroll sideways.

#### Scenario: Phone
- **WHEN** the sender opens the offer page at 390 px
- **THEN** the sides stack, Send sits in the bottom bar, and Add opens the picker full screen

#### Scenario: Serial dialog on a phone
- **WHEN** the sender opens HeeJin 101Z's serial dialog at 390 px
- **THEN** it covers the whole screen over the picker, its description is read to assistive technology only, Select all and Clear stay under the header while the rows scroll, each row is at least 44 px tall, and the footer is one row: the picked count, Cancel and the confirm button

#### Scenario: Buying on a phone
- **WHEN** the sender buys from "spares" at 390 px
- **THEN** "You pay" directly follows You get, with the asking total inside it

### Requirement: Leaving the offer page
Back to <name> and Cancel SHALL return to the page the offer was started from, or to the partner's person page when there is none. Leaving by Back, Cancel, a link or the browser's back SHALL ask as Closing after matches were added says; a reload or closing the tab SHALL get the browser's own prompt under the same rule. Sending SHALL go to the conversation, and from a conversation return there.

#### Scenario: Back to chat
- **WHEN** the sender opens Make offer from their conversation with rin.trades and activates Cancel with nothing changed
- **THEN** the conversation opens again

#### Scenario: Link away with a draft
- **WHEN** the sender has added a note and activates the Trade tab in the header
- **THEN** they are asked to discard the draft, and staying keeps the page as it was

### Requirement: Ask for one objekt of a post
Started from one collection of a Trade post's have or sale list, the builder SHALL be addressed to that post and ask for that collection under You get, as a copy the sender may ask for on that list: any copy where the list names the collection or hides its serials, else the first copy that list offers that can be sent, whichever of the partner's other lists also hold that copy. Where the list names copies, a tile that shows RS SHALL ask for a reprint alone, and any other tile for a copy not marked as one while such a copy can be sent, else for a reprint. You get's picker SHALL open on that list. With no such copy, the pick SHALL show as one that can't be sent (see Picks that can't be sent).

#### Scenario: Collection entry
- **WHEN** the sender starts from SeoYeon 204Z on rin.trades's have list "doubles", which names the collection with no copy
- **THEN** You get holds any copy of SeoYeon 204Z from "doubles", and You get's picker opens on "doubles"

#### Scenario: Hidden serials
- **WHEN** "doubles" hides its serials
- **THEN** You get holds any copy of SeoYeon 204Z, with no serial shown

#### Scenario: Entries that name copies
- **WHEN** "doubles" names SeoYeon 204Z #12 and #40, and #12 is in an accepted trade still in progress
- **THEN** You get holds #40, and the sender MAY swap it for another copy in the picker

#### Scenario: From a tile with RS
- **WHEN** rin.trades's sale list "spares" names JiWoo 107Z #12 and then the reprint #1270, Trade's Version filter is on RS, and the sender starts from the JiWoo 107Z tile
- **THEN** You get holds #1270 with its RS chip

#### Scenario: From a tile without RS
- **WHEN** "spares" names the reprint #1270 and then #12, and the sender starts from the one JiWoo 107Z tile with no filter on
- **THEN** You get holds #12

#### Scenario: The reprint is in a trade
- **WHEN** the sender starts from the tile with RS, and #1270 is in a trade in progress while #12 can be sent
- **THEN** You get holds #1270 as a pick that can't be sent, with its reason, and not #12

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
- **WHEN** rin.trades's "doubles", paired with "hunting", is open, and the sender turns off "Only what they want", which started on, and gives SeoYeon 204Z #88, on "hunting", and HyeRin 301Z #1203, which is not
- **THEN** #1203 is marked "Not on their Want" as a warning, #88 has no mark, and Send stays enabled; the offer is sent

#### Scenario: Warning on an open post without a want list
- **WHEN** rin.trades's "extras", posted alone, is open, and the sender gives HyeRin 301Z #1203
- **THEN** You give's picker has no "Only what they want" switch, #1203 is marked "Not on their Want" as a warning, and Send stays enabled

#### Scenario: Counter asking for nothing new
- **WHEN** the sender counters rin.trades's offer, keeping under You get only objekts rin.trades offered
- **THEN** the line reads that rin.trades only takes objekts on their want lists, and the picker shows collections on the want list of any of their closed posts, whatever Offer on reads

#### Scenario: Counter when every post is open
- **WHEN** the sender counters as above, and every post of rin.trades's is open
- **THEN** "Only what they want" starts on and may be turned off, the picker shows collections on any of rin.trades's want lists on Trade, and no give carries "Not on their Want"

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
- **THEN** "Only what they want" starts on, keeps to "hunting" and may be turned off; changing Offer on to "spares" locks it on "wishlist", and changing back unlocks it, on and keeping to "hunting" again

### Requirement: One post per offer
While the recipient has a have or sale list on Trade, every You get item of every offer, counters included, SHALL come from the same one of those lists: the post the offer names, else one that fits every ask. An any-copy ask SHALL draw only on that list's copies. Otherwise the send SHALL be refused as from another post, naming the items: "An offer asks from one post. On another of their posts: {objekts}". Exempt: an objekt the recipient offered in the offer being countered. Offers already open SHALL stay open until they end.

#### Scenario: Asks from one post
- **WHEN** rin.trades has "doubles" and "spares" on Trade, and a user's offer on rin.trades's post "doubles" asks for two objekts on "doubles"
- **THEN** the offer is sent

#### Scenario: Ask from another post refused
- **WHEN** a user's offer on "doubles" asks for one objekt on "doubles" and SeoYeon 204Z #537, which is only on "spares"
- **THEN** the offer is refused as from another post, naming #537, the refusal reads "An offer asks from one post. On another of their posts: SeoYeon 204Z #537", and nothing is sent

#### Scenario: On a post, asks only another
- **WHEN** a user's offer on "doubles" asks only for objekts on "spares"
- **THEN** the offer is refused as from another post

#### Scenario: Named no post, one post fits
- **WHEN** a request names no post and asks for two objekts that are both on "spares"
- **THEN** the offer is sent, on "spares"

#### Scenario: Named no post, two posts
- **WHEN** a request names no post and asks for one objekt on "doubles" and one only on "spares"
- **THEN** the offer is refused as from another post

#### Scenario: Objekt on two posts
- **WHEN** SeoYeon 204Z #537 is on both "doubles" and "spares", and a user's offer on "doubles" asks for #537 and another objekt on "doubles"
- **THEN** the offer is sent, both asks counted through "doubles"

#### Scenario: Counter keeps their objekt
- **WHEN** rin.trades offered HyeRin 301Z #1203, which is on none of their lists, and the user counters on "doubles", keeping #1203 under You get and asking for one objekt on "doubles"
- **THEN** the counter is sent

#### Scenario: Counter asks from two posts
- **WHEN** the user counters rin.trades's offer, asking for one objekt on rin.trades's "doubles" and SeoYeon 204Z #537, which is only on rin.trades's "spares"
- **THEN** the counter is refused as from another post, naming #537: a counter's new asks come from one of the original sender's posts

#### Scenario: Any copy from two lists
- **WHEN** "doubles" and "spares" each name one SeoYeon 204Z, and a request on "doubles" asks for two copies of SeoYeon 204Z in any serial
- **THEN** the offer is refused naming SeoYeon 204Z, and nothing is sent

#### Scenario: Counter on an offer across posts
- **WHEN** rin.trades's offer, sent before this rule and still open, asks from the user's posts "binary" and "extras", and the user counters, keeping rin.trades's gives under You get and giving the objekts it asked for
- **THEN** the counter is sent: the objekts from "binary" and "extras" are now under You give, which no post rule checks, and the kept gives are exempt

#### Scenario: Replacing an offer across posts
- **WHEN** the sender of that open offer sends a new one in its place, asking from the user's "binary" and "extras" again
- **THEN** the new offer is refused as from another post, and the open one stays as it was

#### Scenario: Open offers across posts stay
- **WHEN** an offer to rin.trades asking from "doubles" and "spares" was sent before this rule and is still open
- **THEN** it stays open until it is answered, withdrawn or expires, and rin.trades may accept, decline or counter it

### Requirement: Choosing the post
A **Buy post** is a want list of the partner's on Trade, with at least one entry, that leads its own post: no have or sale list is paired with it.

When the partner has a have or sale list on Trade (One post per offer), the builder's header SHALL hold an **Offer on** choice: each of those lists, then each of their Buy posts, each by its tags, label and name (see Tags of the post an offer is on), the name being the post's own when it has one, else its list's, with no "No post". A counter SHALL offer no Buy post. With exactly one choice it SHALL instead read the line "Offer on {post}", with no choice. Where it opens is in Where Offer on opens. You get's button SHALL read "Add from {post}" and its picker SHALL show only that post, with no List choice. A pick from another list SHALL be one that can't be sent, "Not on {post}".

While Offer on names a Buy post, the offer asks for nothing: You get SHALL have no Add button, and a line under You get SHALL say why. Only a Buy post open to buying only SHALL be called one on screen: "{post} is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on." On one open to swaps only the line SHALL say "{post} lists only what {name} wants. To ask for their objekts, change Offer on."; on one open to swaps or buying, "{post} lists only what {name} wants, and they can also pay. To ask for their objekts, change Offer on." Every You get pick is then one that can't be sent, "Not on {post}". The offer may give objekts and a top-up, and is sent naming the Buy post.

When the partner has no have or sale list on Trade, the header SHALL have no Offer on choice. When the builder started from one of their Buy posts (its Make offer, its matches, or a row whose lead post it is), it SHALL read the line "Offer on {Buy post}"; You get asks for nothing, since they list nothing to ask for. When that Buy post is open to swaps, the line under You get SHALL also say to message them first to swap.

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
- **THEN** the header reads "Offer on doubles" as a line, with no choice to open, and You get's button reads "Add from doubles"

#### Scenario: One have post and one Buy post
- **WHEN** rin.trades has the have list "doubles", paired with the want list "wishlist", and the Buy post "looking for", open to buying only, on Trade, and the sender opens the builder from their conversation with rin.trades
- **THEN** Offer on reads "doubles" and offers "doubles", then "looking for" with the WTB tag; "wishlist" is not offered

#### Scenario: Choosing a Buy post
- **WHEN** You get holds nothing and the sender changes Offer on to "looking for", tagged WTB and not WTT
- **THEN** You get has no Add button, the line under You get reads "looking for is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on.", and an offer giving HyeRin 301Z #1203 for a top-up is sent on "looking for"

#### Scenario: Choosing a Buy post open to swaps only
- **WHEN** the sender changes Offer on to "looking for", tagged WTT and not WTB
- **THEN** the line under You get reads "looking for lists only what rin.trades wants. To ask for their objekts, change Offer on.", and says nothing about a Buy post or paying

#### Scenario: Choosing a Buy post open to swaps or buying
- **WHEN** the sender changes Offer on to "looking for", tagged WTT and WTB
- **THEN** the line under You get reads "looking for lists only what rin.trades wants, and they can also pay. To ask for their objekts, change Offer on."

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

#### Scenario: Partner whose only post is a want post that swaps
- **WHEN** rin.trades has no have or sale list on Trade and the want post "looking for", open to swaps only, and the sender chooses Make offer on it
- **THEN** the line under You get reads "rin.trades has nothing on Trade to ask for. To swap, message them first. You can still offer objekts or a top-up."

#### Scenario: A post with a name
- **WHEN** rin.trades's posts are "RS trade" `#P-008`, made in the composer, and the have list "doubles", with no name of its own
- **THEN** Offer on offers `#P-008` RS trade and doubles, reads "RS trade" with its tags when closed, and You get's button then reads "Add from RS trade"

### Requirement: Where Offer on opens
Offer on SHALL open on the post the builder started from (a post or a Market listing), else the post a row's matches came from, else the row's lead post when it is one of the partner's have or sale lists, else the list of the first You get pick, else the partner's first list. Where the start or the matches name a want list paired with one of those posts, Offer on SHALL open on that post. Where they name a Buy post (that post's own Make offer, a conversation whose newest card is that post's card with a match, or a row's You give matches from it), Offer on SHALL open on the Buy post. A row's lead post never opens Offer on a Buy post: a row whose lead post is a Buy post opens on the first list that follows. A partner with no have or sale list on Trade has no Offer on choice, and there a start from their Buy post, a row's lead post included, reads as Choosing the post says.

#### Scenario: From a WTB row
- **WHEN** the sender opens the builder from rin.trades's row, whose lead post is the Buy post "looking for", with no matches, and rin.trades has "doubles" then "spares" on Trade
- **THEN** Offer on opens on "doubles", and offers "looking for" after "spares"

#### Scenario: From a Buy post
- **WHEN** the sender chooses Make offer on rin.trades's Buy post "looking for", with or without matches, and rin.trades has "doubles" then "spares" on Trade
- **THEN** Offer on opens on "looking for"

#### Scenario: You give matches from a Buy post
- **WHEN** the builder opens from rin.trades's row with only You give matches, all on the Buy post "looking for"
- **THEN** Offer on opens on "looking for"

#### Scenario: You give matches from a paired want list
- **WHEN** the builder opens from rin.trades's row with only You give matches, all on "wishlist", the want list of "spares"
- **THEN** Offer on opens on "spares"

#### Scenario: Counter
- **WHEN** rin.trades counters the user's offer, keeping the objekt the user gave under You get, and the user has "sale1" then "doubles" on Trade
- **THEN** Offer on opens on "sale1", and the kept objekt can be sent whichever post is chosen, since the user offered it

### Requirement: Row matches from one post
Opened from a Trade row's Make offer for a partner with a have or sale list on Trade, when the matches don't come from a Can swap pair, the builder SHALL count You get matches only from the partner's have or sale post with the most of them (on a tie, the row's lead post, then list order), and You give matches only from the partner's want list with the most of them (on a tie, the row's lead post when it is that want list, then list order), and only then choose the direction with more, You get on a tie. When You get is filled, the added-matches line SHALL name that post and Offer on SHALL open on it. When You give wins, You get SHALL stay empty, the line SHALL name that want list, and Offer on SHALL open on it when it is a Buy post, else on the post it pairs with, so You give is held to it (see Recipients who take only what they want). Can swap pairs, whose sides come from one post already, SHALL stay as in Matches added when the builder opens.

#### Scenario: Matches across two posts
- **WHEN** rin.trades's row reads "They have 5 you want" with no Can swap mark, 3 of them on "doubles" and 2 on "spares", and the sender chooses Make offer on the row
- **THEN** the builder opens with the 3 from "doubles" under You get, the line reads "Added from doubles: 3 you get", Offer on reads "doubles", and Send is enabled

#### Scenario: Tie between posts
- **WHEN** rin.trades has 2 matches each on "doubles", the lead post of their row, and "spares"
- **THEN** the builder adds the 2 from "doubles"

#### Scenario: You give wins after the cut
- **WHEN** rin.trades's row reads "They have 4 you want · You have 4 they want" with no Can swap mark, 2 of the 4 on "doubles", the row's lead post, and 2 on "spares", and of the user's 4, 3 are on rin.trades's Buy post "looking for" and 1 on "hunting"
- **THEN** the builder opens with the 3 on "looking for" under You give, nothing under You get, the line "Added from looking for: 3 you give", Offer on reading "looking for", and You give held to "looking for"

#### Scenario: You give across want lists
- **WHEN** rin.trades's row has no Can swap mark, 1 match under You get on "doubles", and of the user's matches 2 are on "hunting" and 2 on "wishlist", "hunting" first in list order
- **THEN** the builder opens with the 2 on "hunting" under You give and nothing under You get

#### Scenario: Can swap pair unchanged
- **WHEN** the sender's row with rin.trades reads "You can swap 3" through "doubles"
- **THEN** the builder adds that pair's matches as before, all of You get on "doubles"

### Requirement: Not on your wants label
On an offer card and the offer page, the recipient (never the sender) SHALL see "Not on your wants" on a You give item whose collection is on none of their want lists, shown on Trade or not, unless they asked for it in the offer being countered. A post's own want list while its side is off Trade SHALL not count (see `web-lists` A post's own lists). The label SHALL be information only and SHALL not block accept, decline or counter.

#### Scenario: Unwanted give labelled
- **WHEN** rin.trades opens an offer giving HyeRin 301Z #1203, which is on none of rin.trades's want lists, and SeoYeon 204Z #88, which is on "hunting"
- **THEN** #1203 reads "Not on your wants", #88 has no label, and rin.trades can still accept

#### Scenario: Counter gives what they asked for
- **WHEN** rin.trades asked for the user's JiWoo 108Z #88, which is on none of rin.trades's want lists, and the user counters, still giving #88
- **THEN** #88 has no "Not on your wants" label on rin.trades's side

#### Scenario: Sender sees no wants label
- **WHEN** the user who sent the offer opens it
- **THEN** no item reads "Not on your wants"

#### Scenario: Only on a post off Trade
- **WHEN** rin.trades opens an offer giving SeoYeon 204Z #88, which is only on the Wants of rin.trades's `#P-017`, and `#P-017` is off Trade or not yet posted
- **THEN** #88 reads "Not on your wants", and loses the label once `#P-017` is back on Trade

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

### Requirement: Grouped tile lines
Under its collection label, a tile that opens the serial dialog SHALL read "Choose from N serials" ("Choose from 1 serial"), N counting the available copies shown by serial, until one is picked; then "{picked} of {count} picked", or "All {count} picked" once every available copy is, any serial counting in both. A mark on its card SHALL show how many are picked. The tile's accessible name SHALL be its label and its first line.

#### Scenario: Partly picked
- **WHEN** rin.trades lists five SeoYeon 204Z by serial on "doubles", and the sender has picked #537 and #904
- **THEN** the tile reads "2 of 5 picked", its card is marked "2", and it is named "SeoYeon 204Z, 2 of 5 picked"

#### Scenario: All picked
- **WHEN** the sender has picked JiWoo 207Z #221, #640 and #1002, the only three on rin.trades's lists
- **THEN** the tile reads "All 3 picked" and its card is marked "3"

#### Scenario: Any serial counted
- **WHEN** rin.trades lists SeoYeon 204Z for the whole collection on "doubles", which shows serials, and holds five, and the sender has checked #537 and "Any serial"
- **THEN** the tile reads "2 of 5 picked"

### Requirement: Copies that can't be offered on a tile
A copy that is not transferable or in a trade in progress can't be offered. A tile for one such copy SHALL show its serial and its flag, stay focusable, and do nothing when chosen. A tile for several copies SHALL add "{count} can't be offered" for those, read "None available" when none is left, and still open the serial dialog, read-only then. A copy in another of the sender's open offers stays pickable, its warning on its row, or on the tile that stands for it alone.

#### Scenario: Some copies can't be offered
- **WHEN** rin.trades lists YooYeon 310Z #44, #318, #702, #955 and #1460 on "spares", #318 is not transferable and #702 is in a trade in progress
- **THEN** the tile reads "Choose from 3 serials" and "2 can't be offered", and in the serial dialog the rows for #318 and #702 read "Not transferable" and "In a trade in progress" and can't be checked

#### Scenario: One copy in a trade
- **WHEN** rin.trades's only JinSoul 203Z, #77, is in a trade in progress
- **THEN** the tile reads "#77" and "In a trade in progress", and choosing it does nothing

#### Scenario: None left
- **WHEN** both copies of a collection rin.trades lists by serial are in trades in progress
- **THEN** the tile reads "None available" and "2 can't be offered", and its serial dialog shows both rows unchecked and disabled, with the confirm button disabled

#### Scenario: Copy in another open offer
- **WHEN** HeeJin 101Z #588, one of twelve on "doubles", is in the sender's open offer O-874
- **THEN** the HeeJin 101Z tile shows no warning, the row for #588 reads "Also in your open offer O-874" and can be checked, and once picked its card in the builder shows the same warning

### Requirement: Serial dialog
The serial dialog SHALL be a modal over the picker, titled with the collection, under it its artist and season and, in You get, the names of the lists its copies come from. It SHALL list each copy shown by serial as a checkbox row, the whole row its target, in ascending serial order, with its serial and, when they apply, its list (when the copies span lists), its ratio (when ratios differ) and its flag. It SHALL open with the picker's current picks of those copies checked.

#### Scenario: Opening
- **WHEN** the sender chooses the HeeJin 101Z tile in You get's picker, its twelve copies all on "doubles"
- **THEN** the dialog is titled "HeeJin 101Z", reads "ARTMS · Atom01 · doubles" and "Pick the copies you want from rin.trades.", lists #8 to #1499 in ascending order, and focus is on the first row that can be checked

#### Scenario: Your own copies
- **WHEN** the sender chooses the Mayu 210Z tile in You give's picker
- **THEN** the dialog reads "tripleS · Binary01" and "Pick the copies you'll give.", with a row for each of the sender's copies

#### Scenario: Copies on two lists
- **WHEN** rin.trades lists KimLip 108Z #133 and #540 on "doubles" and #2048 on "spares", and Offer on reads "doubles"
- **THEN** the dialog reads "ARTMS · Atom01 · doubles", and its rows read "#133" and "#540", with no list name and no row for #2048

#### Scenario: Estimated serials
- **WHEN** the four Nien 402Z copies rin.trades lists have estimated serials
- **THEN** the rows read "~#12", "~#57", "~#88" and "~#140", each read as "estimated #12" and so on, and the dialog says once below the rows "~ marks a serial we estimated. Cosmo may show a different number, so check the objekt in Cosmo before you send it."

#### Scenario: Reopening
- **WHEN** the sender has picked SeoYeon 204Z #537 and #904 and chooses its tile again
- **THEN** the dialog opens with #537 and #904 checked

### Requirement: Select all and Clear
The serial dialog SHALL offer "Select all", which checks each available row not yet checked, in order, until the side is full, and leaves "Any serial" as it is, except that a checked "Any serial" over shown copies only is unchecked once every available row is checked, as when the last row is checked by hand; and "Clear", which unchecks every row and sets "Any serial" to none. "Select all" SHALL be disabled when every available row is checked, and "Clear" when nothing in the dialog is picked.

#### Scenario: Select all
- **WHEN** the sender opens the YooYeon 310Z dialog, three of whose five copies can be offered, and chooses "Select all"
- **THEN** #44, #955 and #1460 are checked, the other two stay unchecked, and "Select all" is disabled

#### Scenario: Select all with Any serial checked
- **WHEN** a collection's three copies are all shown by serial, "Any serial" is checked, and the sender chooses "Select all"
- **THEN** the three serials are checked and "Any serial" is unchecked, since no copy is left for it

#### Scenario: Clear
- **WHEN** the dialog has two rows checked and "Any serial" set to 1, and the sender chooses "Clear"
- **THEN** nothing is checked, "Any serial" is at none, and "Clear" is disabled

### Requirement: Any serial in the serial dialog
In You get over lists, the serial dialog SHALL put an "Any serial" control above the rows when the collection allows one: a count from 0 to N with − and +, reading "They choose the serial · N available", when copies only any serial reaches remain (see Hidden serials stay hidden in offers); else a checkbox worth one copy, reading "They choose the serial", when two or more shown copies are available. You give and the collection picker SHALL offer none.

#### Scenario: Checkbox worth one copy
- **WHEN** rin.trades lists five SeoYeon 204Z by serial on "doubles", and the sender checks "Any serial" in its dialog
- **THEN** the footer reads "1 of 5 picked", and the confirm button reads "Pick 1 copy"

#### Scenario: Every serial checked
- **WHEN** "Any serial" is checked and the sender checks all five SeoYeon 204Z serials
- **THEN** "Any serial" unchecks itself and is disabled, and the footer reads "5 of 5 picked"

#### Scenario: Count for copies only any serial reaches
- **WHEN** rin.trades lists SooMin 204Z #615 and #1077 on "spares" and two more on "quiet haves", which hides serials, and the sender opens the SooMin 204Z dialog with Offer on "spares"
- **THEN** "Any serial" is a checkbox worth one copy reading "They choose the serial", with no count: the copies only any serial reaches are on "quiet haves", another post

#### Scenario: One available copy
- **WHEN** rin.trades lists JiWoo 207Z #221 and #640 by serial, and #640 is in a trade in progress
- **THEN** the JiWoo 207Z dialog offers no "Any serial"

#### Scenario: A count held from before
- **WHEN** You get holds three copies of SeoYeon 204Z in any serial from a whole-collection entry on "doubles", which shows serials, and the sender opens its dialog
- **THEN** "Any serial" shows as a count at 3 whose + is disabled, so it can only come down, its buttons named "One fewer copy of SeoYeon 204Z" and "One more copy of SeoYeon 204Z" and its field "Any serial of SeoYeon 204Z"

### Requirement: Confirming or leaving the serial dialog
The serial dialog's footer SHALL read "{picked} of {count} picked" and "{count} of 200 on this side", with Cancel and a confirm button reading "Pick 1 copy" or "Pick {count} copies"; with nothing picked, "Remove all" when the collection had picks, else a disabled "Pick copies". Confirming SHALL set the picks of the copies the dialog shows in the picker's selection, and Done writes them to the builder. Enter SHALL never confirm: Space checks a row.

#### Scenario: Confirm
- **WHEN** the sender checks SeoYeon 204Z #537 and #812 and chooses "Pick 2 copies"
- **THEN** the dialog closes, focus is on the SeoYeon 204Z tile, which reads "2 of 5 picked", the picker's footer counts the two, and the builder's You get is unchanged until Done

#### Scenario: Remove all
- **WHEN** the sender opens the dialog with #537 and #904 picked, unchecks both, and chooses "Remove all"
- **THEN** SeoYeon 204Z has no picks, and its tile reads "Choose from 5 serials"

#### Scenario: Dismissed
- **WHEN** the sender checks #812 and then presses Escape, chooses Cancel or Close, or clicks outside the dialog
- **THEN** the dialog closes without #812, the picker stays open, and focus is on the tile that opened it

#### Scenario: Escape with the dialog open
- **WHEN** the serial dialog is open over the picker and the sender presses Escape once
- **THEN** only the dialog closes

### Requirement: Side limit in the serial dialog
The serial dialog's room SHALL be 200 less the side's other picks in the picker. When its picks reach the room, each unchecked available row, an unchecked "Any serial", the count's + and "Select all" SHALL be disabled, and the footer SHALL read "This side is full. Remove one to pick another." On a full side, a tile with no picks SHALL do nothing when chosen; a tile with picks SHALL open the dialog, where copies can only be taken out.

#### Scenario: Room runs out
- **WHEN** the side holds 197 other picks and the sender chooses "Select all" in the twelve-copy HeeJin 101Z dialog
- **THEN** #8, #73 and #140 are checked, every other row is disabled, and the footer reads "This side is full. Remove one to pick another."

#### Scenario: Full side
- **WHEN** You get holds 200, two of them SeoYeon 204Z serials
- **THEN** choosing an unpicked tile does nothing, and the SeoYeon 204Z dialog lets the sender uncheck its two rows but check none

### Requirement: Serial dialog across posts
A tile SHALL stand for the copies the picker shows: in You get, only those of the post chosen under Offer on, "Any serial" included; in You give narrowed by List, only that list's. Confirming SHALL change only the picks of the copies the dialog shows, so a pick of the same collection from another post stays, and the builder marks it as one that can't be sent, "Not on {post}".

#### Scenario: One post
- **WHEN** Offer on reads "doubles", and rin.trades lists SeoYeon 204Z #537 and #812 on "doubles" and #904 on "spares"
- **THEN** the SeoYeon 204Z tile reads "Choose from 2 serials", its dialog reads "tripleS · Cream01 · doubles" with rows for #537 and #812 only, and its "Any serial" asks for one of those two

#### Scenario: Across posts
- **WHEN** the sender changes Offer on to "spares" and opens You get's picker
- **THEN** the SeoYeon 204Z tile reads "#904", choosing it picks #904 at once, and no row reads "#537 · doubles" or "#812 · doubles"

#### Scenario: A pick from another post stays
- **WHEN** the sender picked #904 from "spares", changed Offer on to "doubles", and confirms #537 in the SeoYeon 204Z dialog
- **THEN** You get holds #537 and #904, and #904 is outlined with "Not on doubles"

### Requirement: Picks made outside the picker
Picks the builder opens with or gains outside the picker (matches added when the builder opens, near matches, Make offer for one objekt of a post, a Market listing, a counter) SHALL stay one pick per copy or one any-copy pick, chosen by the rules they follow now. The grouped picker SHALL show each as its own: a copy as a checked row or a picked tile, an any-copy pick as its count or its checked "Any serial".

#### Scenario: Match asks for the lowest serial
- **WHEN** rin.trades lists HaSeul 302Z #88 and #140 by serial on "doubles", both sendable, and the builder opens with the matches
- **THEN** You get holds #88, and its HaSeul 302Z tile reads "1 of 2 picked" with #88 checked in the dialog

#### Scenario: Match through a list that shows serials
- **WHEN** rin.trades lists SooMin 204Z #615 and #1077 on "spares" and two more on "quiet haves", which hides serials, and the builder opens with a match that runs through "spares" only
- **THEN** You get holds #615, not a copy in any serial

#### Scenario: One objekt of a post
- **WHEN** "doubles" names SeoYeon 204Z #12 and #40, #12 is in a trade in progress, and the sender starts from Make offer for this objekt on SeoYeon 204Z
- **THEN** You get holds #40, and its dialog opens with #40 checked

#### Scenario: Counter with an any-copy ask
- **WHEN** the sender counters an offer whose You get holds two ChaeYeon 105Z in any serial from "quiet haves"
- **THEN** the ChaeYeon 105Z tile shows its count at 2, and the builder lists it once with "× 2"

### Requirement: Sort in the pickers
Each picker (You give, and You get over lists) SHALL offer a **Sort** select, labelled "Sort by", with two orders. The first is the picker's default order, selected until the user picks another: "Newest received" in You give, collections by their most recently received copy, newest first; "List order" in You get over lists, collections in the order the post lists them. The second is "Collection No.".

#### Scenario: List order in You get
- **WHEN** rin.trades's post "doubles" lists HeeJin 101Z, then Kaede 301Z, then YooYeon 110Z, and the sender opens You get's picker
- **THEN** Sort reads "List order" and the tiles follow the list, and after the sender picks "Collection No." they read HeeJin 101Z, YooYeon 110Z, Kaede 301Z

### Requirement: Collection number order
Under "Collection No.", collections SHALL come by collection number, low to high, compared character by character: 101A before 101Z, 101Z before 110Z, 110Z before 201Z. Collections with the same number SHALL come by member, in the member's place in their artist's roster, a member missing from the roster last. Collections that tie on both SHALL keep the default order. Artist, season and class SHALL not order them.

#### Scenario: Collection number in You give
- **WHEN** the sender holds HeeJin 110Z received today, JiWoo 207Z received yesterday and SeoYeon 101Z received last month, and opens You give's picker
- **THEN** the tiles read HeeJin 110Z, JiWoo 207Z, SeoYeon 101Z under "Newest received", and SeoYeon 101Z, HeeJin 110Z, JiWoo 207Z after the sender picks "Collection No."

#### Scenario: Same number, roster order
- **WHEN** the sender holds tripleS JiWoo 101Z, received today, and tripleS SeoYeon 101Z, received last week, and sorts by "Collection No."
- **THEN** SeoYeon 101Z comes before JiWoo 101Z, since SeoYeon comes first in the tripleS roster

#### Scenario: Same number and member in two seasons
- **WHEN** the sender holds SeoYeon Atom01 101Z, received last week, and SeoYeon Binary01 101Z, received today, and sorts by "Collection No."
- **THEN** SeoYeon Binary01 101Z comes first, as it does under "Newest received"

### Requirement: Sorting keeps collections whole
Sort SHALL order whole collections, each tile's copies in ascending serial order, and a page SHALL still end where a collection ends. Loading more SHALL continue in the chosen order, group by group in a grouped picker. "From your have lists" SHALL follow Collection No. when chosen, else keep its list order. Changing Sort SHALL show the first page again and keep every pick.

#### Scenario: Paging by collection number
- **WHEN** the sender holds one copy each of 260 collections and sorts You give's picker by "Collection No."
- **THEN** the first page holds the 200 collections that come first by number, and the next page holds the other 60, still by number

#### Scenario: Changing Sort keeps picks
- **WHEN** the sender has picked Mayu 210Z #212 and HeeJin 110Z #3 and changes Sort
- **THEN** the picker shows its first page in the new order, and both picks stay checked and counted in the footer

### Requirement: Hide not transferable in the pickers
Each picker SHALL offer a **Hide not transferable** switch. While it is on, the picker SHALL leave out every copy that is not transferable before it pages, so no page comes back short. Tiles, their counts and the serial dialog SHALL cover only the copies left, and a collection with none left SHALL have no tile. The switch applies to "From your have lists" too, and on top of the filters, List and the matching switch.

#### Scenario: Copies left out of a tile
- **WHEN** the sender holds Mayu 210Z #57, which is not transferable, and #212 and #498, and turns on Hide not transferable in You give's picker
- **THEN** the Mayu 210Z tile reads "Choose from 2 serials" with no "can't be offered" line, and its serial dialog lists #212 and #498 only

#### Scenario: A collection with nothing left
- **WHEN** the sender's only Kaede 301Z, #9, is not transferable, and the switch is on
- **THEN** You give's picker shows no Kaede 301Z tile

### Requirement: What Hide not transferable keeps
Copies in a trade in progress, and copies in another of the sender's open offers, SHALL stay shown with their flags while the switch is on, as SHALL "Any serial" and its count in You get, which count only copies that can be sent. A pick of a copy the switch leaves out, made before or outside the picker, SHALL stay on its side, and confirming the serial dialog SHALL leave it. The switch never changes what may be sent.

#### Scenario: Reserved copies stay
- **WHEN** rin.trades lists YooYeon 310Z #44, #318, #702, #955 and #1460 on "spares", #318 is not transferable and #702 is in a trade in progress, and the sender turns the switch on in You get's picker
- **THEN** the tile reads "Choose from 3 serials" and "1 can't be offered", and the serial dialog lists #44, #702, #955 and #1460, with #702 reading "In a trade in progress"

#### Scenario: A hidden pick stays
- **WHEN** You give holds Kaede 301Z #9 from a counter, #9 is not transferable, and the sender opens You give's picker with the switch on
- **THEN** no tile shows #9, the footer still counts it, and after Done You give still holds #9 marked as one that can't be sent

### Requirement: Empty picker under Hide not transferable
When the switch is on, Only extras is off and the picker is empty, and no search, facet or matching switch is set, the picker SHALL read "Nothing transferable to show" and offer Turn off, which turns the switch off. With any of those also set, it SHALL read "Nothing matches these filters". In You get over lists, "{name} hasn't listed anything to trade" SHALL still win over both.

#### Scenario: Everything left out
- **WHEN** every copy rin.trades lists on "doubles" is not transferable, the sender turns the switch on in You get's picker, and no filter is set
- **THEN** the picker reads "Nothing transferable to show" with Turn off, and choosing Turn off shows those copies again with "Not transferable"

#### Scenario: Left out with a filter set
- **WHEN** the switch is on, the sender picks ARTMS under Artist, and the only ARTMS copy they hold is not transferable
- **THEN** the picker reads "Nothing matches these filters"

### Requirement: Sort and the switch beside the filters
Reset SHALL leave Sort, Hide not transferable and Only extras as they are, as it leaves the matching switch. Below `sm`, the Filters button's count SHALL include Hide not transferable while it is on, and in You give Only extras while it is on, and SHALL never count Sort, which hides nothing.

#### Scenario: Counted on a phone
- **WHEN** the sender opens You give's picker at 390 px with the switch on, Sort on "Collection No." and nothing else set
- **THEN** the Filters button reads "Filters 1"

#### Scenario: Reset leaves the switch and Sort
- **WHEN** the switch is on, Sort reads "Collection No.", the sender has picked Season Atom01 and chooses Reset
- **THEN** Season is cleared, and the switch stays on and Sort stays on "Collection No."

#### Scenario: Only extras counted
- **WHEN** the sender opens You give's picker at 390 px, turns "Only what they want" off and Only extras on, with nothing else set
- **THEN** the button reads "Filters 1"

### Requirement: Remembered picker view
Sort SHALL start on the default order and Hide not transferable SHALL start off. Once the user changes either one, this browser SHALL remember the choice. The choice applies in every picker the next time one opens, for any partner and on either side, and it lasts after a reload. It is kept in the browser only and is not tied to the account. Where the browser stores nothing, the pickers SHALL still work, and a choice lasts until the page reloads.

#### Scenario: First open
- **WHEN** a sender who has never changed either control opens You give's picker
- **THEN** Sort reads "Newest received" and Hide not transferable is off

#### Scenario: Remembered across sides and reloads
- **WHEN** the sender turns the switch on and picks "Collection No." in You give's picker, closes it, and opens You get's picker over rin.trades's "doubles"
- **THEN** the switch is on and Sort reads "Collection No.", and both stay so after the page reloads

#### Scenario: Default order on each side
- **WHEN** the sender picks "Newest received" again in You give's picker and then opens You get's picker over lists
- **THEN** Sort reads "List order"

#### Scenario: Browser storage blocked
- **WHEN** the browser refuses site storage, and the sender turns the switch on
- **THEN** the picker hides the copies that are not transferable, and after a reload the switch is off again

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

### Requirement: Receive at in the offer builder
For a sender with two or more linked profiles, the offer builder SHALL show "Receive at" with Sending as, beside it or under it, at every width: a choice among their linked profiles, each by its nickname or, with none, its shortened address, starting on their default profile. The recipient SHALL not see the choice before accept, and accepting SHALL add no step.

#### Scenario: Two profiles
- **WHEN** rin, with rin.main (default) and rin.alt linked, opens the offer builder for binary.bin
- **THEN** "Receive at · rin.main" stands with Sending as, not under You get, and offers rin.main and rin.alt

#### Scenario: One profile
- **WHEN** a sender with one linked profile opens the offer builder
- **THEN** no Receive at shows

#### Scenario: Recipient sees no choice
- **WHEN** binary.bin opens rin's offer that chose rin.alt
- **THEN** the offer does not name rin.alt, and Accept opens no extra step

### Requirement: Receive at carried onto the trade
A choice other than the default SHALL be sent with the offer. On accept the trade SHALL start with it as the sender's receiving profile (see Receive at on the trade page, `web-verified-trades`) while that profile is still linked to them, and otherwise with no choice. A counter-offer SHALL carry its own sender's choice, not that of the offer it counters. An offer naming a profile not linked to its sender SHALL be refused.

#### Scenario: Carried onto the trade
- **WHEN** rin chooses rin.alt, sends the offer, and binary.bin accepts it
- **THEN** rin's trade page reads "Receive at · rin.alt", and binary.bin's next-step card reads "Send to rin.alt in Cosmo"

#### Scenario: Left on the default
- **WHEN** rin sends the offer without touching Receive at, and binary.bin accepts it
- **THEN** the trade starts with no choice, and binary.bin's card reads "Send to rin.main in Cosmo" and "or rin.alt"

#### Scenario: Counter-offer
- **WHEN** rin sent an offer with Receive at rin.alt, binary.bin counters it, and rin accepts the counter
- **THEN** rin's trade page starts on "Receive at · rin.main"

#### Scenario: Unlinked before accept
- **WHEN** rin sent an offer with Receive at rin.alt, then unlinked rin.alt before binary.bin accepted
- **THEN** the trade starts with no choice for rin

#### Scenario: Someone else's profile
- **WHEN** a request sends an offer whose receiving profile is an address linked to another account
- **THEN** it is refused and no offer is made

### Requirement: Only what they want follows the post
You give's "Only what they want" SHALL be on each time the picker opens, and turning it off SHALL last until the picker closes. On an offer on a post with a want list, a Buy post included, it SHALL keep to that want list, the one "Not on their Want" checks. On an offer on no post, it SHALL keep to the partner's want lists on Trade, or to those of their closed posts while the offer rule filters the offer. On a post without a want list, the picker SHALL show no switch.

#### Scenario: Only what they want starts on
- **WHEN** the sender opens the builder on rin.trades's open post "doubles", paired with the want list "hunting", and opens You give's picker
- **THEN** "Only what they want" is on and may be turned off, and the picker shows only collections on "hunting"

#### Scenario: Only the post's want list
- **WHEN** rin.trades also has the open post "spares", paired with the want list "wishlist", and the sender opens You give's picker with Offer on "doubles"
- **THEN** the picker shows no collection that is only on "wishlist", and nothing it offers is marked "Not on their Want" once picked

#### Scenario: Turned off for one opening
- **WHEN** the sender turns "Only what they want" off in You give's picker, chooses Done, and opens the picker again
- **THEN** the switch is on again

#### Scenario: Post without a want list
- **WHEN** Offer on reads rin.trades's open post "extras", posted alone, and the sender opens You give's picker
- **THEN** the picker shows no "Only what they want" switch and lists every objekt the sender can offer

#### Scenario: Nothing held on the post's want list
- **WHEN** the sender holds nothing on "hunting" and opens You give's picker with Offer on "doubles"
- **THEN** the picker says "You hold nothing on the want list of doubles" and offers "Show all my objekts", which turns the switch off and shows every objekt the sender can offer

#### Scenario: Before their posts load
- **WHEN** the sender opens the builder on rin.trades's open post "doubles", paired with "hunting", and the builder is still reading rin.trades's posts
- **THEN** You give's Add button, like You get's, stays disabled until they load, so You give's picker never opens on another post's want list

#### Scenario: Nothing held for a closed post
- **WHEN** "doubles" is closed to other offers, the sender holds nothing on "hunting", and opens You give's picker
- **THEN** the picker says "You hold nothing on the want list of doubles", with no button, since the switch is locked

### Requirement: Wants added by hand come first
You give's picker SHALL be grouped while "Only what they want" is on and the want lists it keeps to hold both collections added by hand and collections wanted only through a rule. A grouped picker SHALL show the collections added by hand first, under the heading "Wanted by name", and the others below them, under "Wanted through a rule". A heading with nothing under it SHALL not show.

#### Scenario: Named wants above a broad rule
- **WHEN** rin.trades's "hunting", the want list of the open post "doubles", holds five collections by hand and an any-FCO rule, the sender holds two of the five and 300 other FCO collections, and opens You give's picker on "doubles"
- **THEN** the two show first under "Wanted by name", and the FCO collections show below them under "Wanted through a rule"

#### Scenario: Nothing held by name
- **WHEN** the sender holds none of the five, and holds FCO collections the rule takes
- **THEN** the picker shows them under "Wanted through a rule", with no "Wanted by name" heading and no empty message

#### Scenario: A rule match is a valid give
- **WHEN** "doubles" is closed and the sender picks a collection under "Wanted through a rule"
- **THEN** it joins You give with no "Not on their Want" mark, and the offer can be sent

#### Scenario: Narrowed
- **WHEN** the sender picks a member, searches, picks one of their lists under List, or turns on Hide not transferable in a grouped picker
- **THEN** both groups keep only what is left, still in the same order

### Requirement: What counts as added by hand
A collection SHALL count as added by hand when any want list the switch keeps to holds it by hand, even if a rule on one of those lists takes it too. It SHALL then show under "Wanted by name" and never under "Wanted through a rule". A want list the switch does not keep to SHALL not count.

#### Scenario: By hand and through a rule
- **WHEN** "hunting" holds SeoYeon 101Z by hand, its any-FCO rule takes SeoYeon 101Z too, and the sender holds it
- **THEN** SeoYeon 101Z shows under "Wanted by name" and not under "Wanted through a rule"

#### Scenario: By hand on another post's want list
- **WHEN** rin.trades's "wishlist", the want list of "spares", holds HeeJin 101Z by hand, "hunting" wants it only through its rule, and Offer on reads "doubles"
- **THEN** HeeJin 101Z shows under "Wanted through a rule"

#### Scenario: Offer on no post
- **WHEN** a counter is on no post, so the switch keeps to every want list rin.trades has on Trade, and the sender opens You give's picker
- **THEN** HeeJin 101Z, by hand on "wishlist", shows under "Wanted by name"

### Requirement: From your have lists in a grouped picker
While You give's picker is grouped, "From your have lists" SHALL stay above both groups and hold only collections added by hand. What the sender's have and sale lists hold that is wanted only through a rule SHALL show in "Wanted through a rule", with the sender's other copies.

#### Scenario: Rule matches on the sender's have list
- **WHEN** the sender's have list holds SeoYeon 204Z, which "hunting" holds by hand, and 80 FCO collections only its rule takes
- **THEN** "From your have lists" holds SeoYeon 204Z alone, and the 80 show under "Wanted through a rule"

#### Scenario: Nothing by name on the sender's have list
- **WHEN** the sender's have list holds only FCO collections the rule takes
- **THEN** the picker shows no "From your have lists" heading

### Requirement: Sort and pages in a grouped picker
Sort SHALL order each group of a grouped picker on its own. Loading more SHALL finish "Wanted by name" before "Wanted through a rule" starts, and one page MAY hold the end of the first and the start of the second.

#### Scenario: Sorting a grouped picker
- **WHEN** "hunting" holds SeoYeon 204Z and JiWoo 207Z by hand and an any-FCO rule that takes HeeJin 101Z and Mayu 105Z, the sender holds all four, and sorts You give's picker by "Collection No."
- **THEN** "Wanted by name" reads SeoYeon 204Z, JiWoo 207Z, and "Wanted through a rule" below it reads HeeJin 101Z, Mayu 105Z

#### Scenario: Paging a grouped picker
- **WHEN** the sender holds one copy each of 150 collections "hunting" holds by hand and of 300 it wants only through a rule
- **THEN** the first page holds the 150 and the first 50 of the 300, later pages hold the other 250, and no collection shows in both groups

### Requirement: Pickers that are not grouped
You give's picker SHALL show no group heading, and keep its sections and order, while the switch is off or absent, while the want lists it keeps to hold no collection by hand, and while they hold none that is wanted only through a rule. You get's picker SHALL never be grouped.

#### Scenario: Want list of rules only
- **WHEN** "hunting" holds only an any-FCO rule, and the sender's have list and wallet hold FCO collections
- **THEN** the picker shows "From your have lists", then "All your objekts", with neither group heading

#### Scenario: Want list without rules
- **WHEN** every collection on "hunting" was added by hand
- **THEN** the picker shows neither group heading

#### Scenario: Switch turned off
- **WHEN** the sender turns "Only what they want" off in a grouped picker
- **THEN** the picker lists every objekt the sender can offer, with "From your have lists" first and neither group heading

### Requirement: A serial stored for one objekt marks only that objekt exact
A stored serial that holds for one offline objekt only (see `worker-offline-serials`) SHALL make that objekt's serial read with no mark while the site shows the stored serial. It SHALL NOT remove "~" from any other objekt of the range.

#### Scenario: Nothing else pins the range
- **WHEN** a range of a post-cutoff offline collection holds only a serial stored for one objekt, 38 on token 29519351, and an offer holds 29519351 and 29519352
- **THEN** 29519351 reads "#38" and 29519352 reads with "~"

#### Scenario: Reads pin the range
- **WHEN** the same range also holds confirmed serials that agree on one count, and confirmed serials are enabled
- **THEN** both serials read with no mark

### Requirement: You pay on a sale post
An offer is a purchase while Offer on names a sale post and You give holds nothing, unless it is a counter or a fix that is none (see Money in a fix). For one, the builder SHALL show an open section headed "You pay" in place of the top-up, with an amount and a currency, paid by the sender. The currency SHALL start as the sale post's when it has a rate, else as the sender's own (see When exchange rates are missing). It SHALL always say that payment is outside the site and not verified.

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

### Requirement: Tags of the post an offer is on
Where the builder or a sent offer names the post it is on, that post's tags SHALL stand before the name, the same and in the same order as on Trade (see `web-trade-browse`, Posts from lists on Trade): in Offer on's choices, in Offer on when closed, and in the line "Offer on {post}" in the builder, on the offer card and on the offer page. Offer on's choices SHALL also show the post's label between the two. A post off Trade, or a line that names a list whose post is gone, SHALL show no tags.

#### Scenario: Choices
- **WHEN** rin.trades has on Trade the have list "doubles" as `#P-003` and the sale list "spares", open to swaps, as `#P-004`, and the sender opens Offer on
- **THEN** it offers WTT `#P-003` doubles, then WTS WTT `#P-004` spares, and neither shows a Have or Sale badge

#### Scenario: Three tags
- **WHEN** rin.trades's sale list "spares", open to swaps, is paired with the want list "hunting", open to swaps or buying, and both are on Trade
- **THEN** "spares" carries WTS, WTT and WTB, in that order, in Offer on and on the card of an offer sent on it

#### Scenario: Post made without lists
- **WHEN** Offer on offers rin.trades's Swap post `#P-007`, made in the composer with no name
- **THEN** the choice reads WTT `#P-007`, with the label once

#### Scenario: Want post open to swaps
- **WHEN** Offer on offers "looking for", a want list on its own open to swaps only
- **THEN** it carries WTT, not WTB, as on Trade

#### Scenario: Closed
- **WHEN** Offer on is on "spares", tagged WTS and WTT, and its menu is closed
- **THEN** it reads "Offer on", then WTS, WTT and "spares", with no label

#### Scenario: One post
- **WHEN** rin.trades's only post on Trade is "doubles", a have list
- **THEN** the builder's line reads "Offer on doubles" with WTT before "doubles"

#### Scenario: Sent offer
- **WHEN** an offer on "doubles", tagged WTT, is sent
- **THEN** the line "Offer on doubles" on both people's cards and on the offer page has WTT before "doubles"

#### Scenario: Post edited after the offer
- **WHEN** an offer on "spares", tagged WTS, was sent, and rin.trades then opens the post to swaps
- **THEN** both cards show WTS and WTT before "spares" on their next load

#### Scenario: Post taken off Trade
- **WHEN** an offer on "doubles" was sent, and rin.trades takes the post off Trade or deletes the post and keeps the list
- **THEN** both cards read "Offer on doubles" with no tags

#### Scenario: Word order
- **WHEN** a Korean or Japanese reader sees the line
- **THEN** the tags stand right before the post's name, wherever that language puts the name in the sentence

#### Scenario: Screen reader
- **WHEN** a screen reader user moves through Offer on's choices
- **THEN** each tag is read by its words, "Want to trade" for WTT, as on Trade

#### Scenario: Narrow screen
- **WHEN** Offer on is on a post with three tags and a name too long for the row, at 390 px
- **THEN** the page does not scroll sideways, the tags show in full, and the name is cut at the end

#### Scenario: Where a list is chosen
- **WHEN** the sender opens the List choice of You give's picker
- **THEN** each list keeps its list type badge, Have, Sale or General, with no tags

#### Scenario: Named post made without lists
- **WHEN** Offer on offers rin.trades's Swap post "RS trade" `#P-008`, made in the composer
- **THEN** the choice reads WTT `#P-008` RS trade, and Offer on when closed reads WTT and "RS trade"

### Requirement: Ask before ending an offer with a sent objekt
When an open offer holds an objekt marked as already sent, Decline and Withdraw SHALL first open a dialog. It SHALL name the objekt, or the number of them, say who sent it, and say that ending the offer doesn't return it and that a return is settled in chat. Its actions SHALL be Keep offer, and Decline anyway or Withdraw anyway. Only the second starts the 5-second hold (see Offer lifecycle). Without such an objekt, both SHALL work as before.

#### Scenario: Decline what the partner sent
- **WHEN** mina sent the user SeoAh 203Z #722 while their offer was open, and the user presses Decline
- **THEN** a dialog titled "SeoAh 203Z #722 was already sent" reads "mina sent it to you. Declining doesn't send it back: settle any return in chat."

#### Scenario: Withdraw what the user sent
- **WHEN** the user sent mina #722 from their own open offer, and presses Withdraw
- **THEN** the dialog reads "You sent it to mina. Withdrawing doesn't bring it back: settle any return in chat."

#### Scenario: Both sent
- **WHEN** the user sent 2 of the offer's objekts, mina sent 1, and the user presses Decline
- **THEN** the dialog is titled "3 objekts were already sent" and says that the user sent 2 and mina sent 1

#### Scenario: Keep offer
- **WHEN** the user chooses Keep offer, or closes the dialog
- **THEN** nothing is sent, the offer stays open, and focus returns to the button that opened the dialog

#### Scenario: Decline anyway
- **WHEN** the user chooses Decline anyway
- **THEN** the dialog closes, the card shows "Declining…" with Undo in focus, and the offer is declined after 5 seconds

#### Scenario: Marked while the dialog is closed
- **WHEN** the user presses Decline before the transfer has been recorded
- **THEN** no dialog shows, and the decline is held for 5 seconds as before

### Requirement: Ended offer with a sent objekt
The card of an offer that ended without a trade and holds an objekt marked as already sent SHALL say so, to both parties: that the objekt, or how many, was sent before the offer ended, that it isn't returned automatically, and that a return is settled in chat. This SHALL hold for a declined, withdrawn, countered, cancelled or expired offer.

#### Scenario: Expired
- **WHEN** an offer expires after mina sent SeoAh 203Z #722
- **THEN** both people's cards read "SeoAh 203Z #722 was sent before this offer ended. It isn't returned automatically: settle any return in chat."

#### Scenario: Cancelled
- **WHEN** an offer in which 2 objekts were sent is cancelled because an objekt left its wallet
- **THEN** the card shows that reason, and says that 2 objekts were sent before the offer ended

#### Scenario: Accepted
- **WHEN** an offer with a sent objekt is accepted
- **THEN** its card shows no such line, since the trade records the transfer

### Requirement: Keeping an objekt that was already sent
An offer that counters or replaces the open offer SHALL be allowed to keep, from the same giver, a specific objekt that this giver has sent to the other party since the open offer was sent, as long as the receiver still holds it. The objekt SHALL be marked as sent on the new offer from the start, with the time of that transfer, and SHALL no longer be marked on the older one. An objekt whose transfer already verified a trade SHALL be refused as before. Every other rule for what an offer may give and ask for SHALL apply as before.

#### Scenario: Counter keeps it
- **WHEN** mina offers SeoAh 203Z #722 for #80 and sends #722 at once, and the user counters with #722 for #81
- **THEN** the counter is sent, #722 is marked as already sent on it, and the older offer no longer marks it

#### Scenario: Sent a moment ago
- **WHEN** the user counters after the transfer was recorded but before the card marked it
- **THEN** the counter is sent, with #722 marked as already sent

#### Scenario: A second counter
- **WHEN** mina counters that counter and keeps #722
- **THEN** #722 is still marked as already sent, with the time it was first sent

#### Scenario: Counter leaves it out
- **WHEN** the user's counter doesn't hold #722
- **THEN** the older offer, now Countered, keeps the mark and says that #722 was sent before it ended

#### Scenario: Sender replaces their own offer
- **WHEN** mina, who already sent #722, sends another offer that still gives #722 while the first is open
- **THEN** the new offer is sent with #722 marked as already sent

#### Scenario: Replacing an offer the partner already sent for
- **WHEN** the user, who asked mina for #80 from their list and received it, sends another offer that asks for #80 while the first is open
- **THEN** it is refused as not listed, since #80 left mina's list when it was sent

#### Scenario: Named as another collection
- **WHEN** mina already sent SeoAh 203Z #722, and a request made outside the app replaces the offer giving that same objekt as another collection
- **THEN** it is refused for that objekt, and the open offer stays as it was

#### Scenario: No open offer
- **WHEN** the offer was declined, and mina makes a new offer giving #722, which the user still holds
- **THEN** it is refused, since mina no longer holds #722

#### Scenario: The open offer ends meanwhile
- **WHEN** the open offer ends between the user's check and the moment their offer is stored
- **THEN** the offer is refused, and nothing is stored

### Requirement: Copies past the want count
Where the offer is on a post with a want list, each give of a collection on it by hand SHALL, past that collection's want count (see `web-lists` Want count), carry the warning "They want {count}", in the order the gives were added, whether the post is open or closed. The warning SHALL never disable Send, and the server SHALL NOT refuse an offer for it. Only the sender SHALL see it.

#### Scenario: One past the count
- **WHEN** "hunting", the want list of rin.trades's "doubles", wants SeoYeon 204Z 3 times, and the sender gives four copies of it on "doubles"
- **THEN** the first three carry no mark, the fourth reads "They want 3", and Send stays enabled

#### Scenario: Wanted once
- **WHEN** "hunting" wants SeoYeon 204Z once and the sender gives two copies
- **THEN** the second reads "They want 1"

#### Scenario: Closed post
- **WHEN** "doubles" is closed and the sender sends that offer
- **THEN** it is sent: a closed post refuses only collections not on its Want

#### Scenario: A copy removed
- **WHEN** the sender removes the first of four copies where three are wanted
- **THEN** no copy carries the mark

#### Scenario: Only through a rule
- **WHEN** "hunting" wants a collection only through a rule and the sender gives four copies of it
- **THEN** none carries "They want"

#### Scenario: Not on their Want
- **WHEN** a give's collection is not on "hunting"
- **THEN** it reads "Not on their Want", never "They want"

#### Scenario: Offer on no post
- **WHEN** the offer is on no post
- **THEN** no give carries "They want"

#### Scenario: The recipient
- **WHEN** rin.trades opens that offer
- **THEN** no objekt carries a mark about the count, and "Not on your wants" shows as before

### Requirement: Gives the recipient asked for and the want count
In a counter on a post with a want list, an objekt the recipient asked for in the countered offer SHALL never carry "They want {count}", but SHALL take up the count, so that another copy of its collection past the count carries it. Adding matches to an offer SHALL keep adding one copy of each matched collection, whatever its want count.

#### Scenario: Asked for, then one more
- **WHEN** the recipient asked for SeoYeon 204Z #88, the counter asks for one more objekt on their "doubles", whose "hunting" wants SeoYeon 204Z once, and it gives #88 and #91
- **THEN** #88 carries no mark and #91 reads "They want 1"

#### Scenario: Matches added
- **WHEN** the builder adds its matches, the partner wants SeoYeon 204Z 3 times and the sender holds five copies
- **THEN** You give gets one copy of SeoYeon 204Z

### Requirement: Ratio of an any-serial ask
An any-serial tile, control or pick SHALL carry the ratio chip only when every copy it can take from the list under Offer on asks the same ratio. When they differ, an objekt with no ratio counting as different, it SHALL carry none.

#### Scenario: Copies agree
- **WHEN** "quiet haves" hides serials and asks ratio 2 for each of its three Lynn 301A, and the sender picks two in any serial
- **THEN** the pick carries "1:2"

#### Scenario: Copies differ
- **WHEN** "quiet haves" asks ratio 2 for one Lynn 301A, 3 for another and none for a third, and the sender picks one in any serial
- **THEN** neither the tile nor the pick carries a chip

### Requirement: What they ask for the picks
While Offer on names a have post and an objekt under You get carries a ratio, the builder SHALL show one line under it: "These for {asked} of yours. You give {given}." {asked} SHALL be the sum of the picks' ratios, one with none counting as 1 unless the post has a ratio (see What picks come to under a post's ratio). {given} SHALL be the number under You give; with none, and no top-up the sender pays, "You give {given}." SHALL be left out, since the line above Send says it. A pick that can't be sent SHALL not count. With one objekt under You get it SHALL open "This one for {asked} of yours." It SHALL not show while the line above Send says what is missing (see What is missing is said beside Send).

#### Scenario: Two at 1:2 and one with no ratio
- **WHEN** the sender picks A and B, each at ratio 2, and C with no ratio from rin.trades's "doubles", and gives 2 objekts
- **THEN** the line reads "These for 5 of yours. You give 2."

#### Scenario: Any-serial copies
- **WHEN** the sender picks 2 copies in any serial of a collection whose copies all ask ratio 2, and gives nothing
- **THEN** the line reads "These for 4 of yours.", and "You give nothing yet." shows above Send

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
While the top-up holds an amount above 0, the line about what they ask SHALL name it after the count and SHALL give no amount: "You give {given} and a top-up." when the sender pays, "You give {given}, and they pay a top-up." when the partner pays. With nothing under You give and the sender paying, it SHALL read "You give only a top-up." With none given and the partner paying, the line SHALL stop after the count asked: "You give nothing yet." above Send says the rest.

#### Scenario: Sender pays
- **WHEN** the picks ask 5, the sender gives 2 and adds a top-up of 10 USD paid by them
- **THEN** the line reads "These for 5 of yours. You give 2 and a top-up."

#### Scenario: Only a top-up
- **WHEN** the picks ask 5 and the sender gives no objekt and a top-up of 10 USD
- **THEN** the line reads "These for 5 of yours. You give only a top-up."

#### Scenario: Partner pays
- **WHEN** the picks ask 2 for one objekt, the sender gives 3 and sets the partner as payer of a top-up
- **THEN** the line reads "This one for 2 of yours. You give 3, and they pay a top-up."

#### Scenario: Nothing given, partner pays
- **WHEN** the picks ask 5, the sender gives no objekt and sets the partner as payer of a top-up
- **THEN** the line reads "These for 5 of yours."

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

### Requirement: Ratio lines on a post with no ratio only inform
On a post with no ratio of its own, neither line about ratios SHALL disable Send, ask for confirmation, or change a pick or the top-up, whether the post is open or closed to other offers, and the server SHALL refuse no offer for giving fewer than asked. On every post, both lines SHALL use the same neutral text at, above and below the number, and the server SHALL refuse no offer because it could not work out what was asked.

#### Scenario: Below on a closed post
- **WHEN** "doubles" is closed to other offers and its post has no ratio, the line reads "These for 5 of yours. You give 1.", and the sender presses Send offer
- **THEN** the offer is sent

#### Scenario: Same tone
- **WHEN** the sender goes from giving 1 to giving 5 where they ask 5
- **THEN** only the number in the line changes: no colour, icon or added word

### Requirement: What an offer keeps of the ask
When an offer that is not a counter is sent on a have or sale post, the server SHALL store what the post's owner asked for the picks then, worked out from the post, never from the request. On a have post that is the number the picks ask for, else the post's ratio, and nothing with neither or with no objekt asked for. On a sale post it is the total of the picks with a single price, its currency, and how many have none, or nothing with no objekt asked for.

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
A picked set with a number wanted SHALL add that number to what they ask, in place of its objekts' own ratios, and SHALL make the ask line show. A set with no number SHALL add its objekts one by one, each at its own ratio. A set SHALL never follow the post's ratio, but on a post with one it SHALL make the line show even with no number and no ratio on its objekts, unless the line above Send says what is missing (see What is missing is said beside Send). The offer SHALL store the same number.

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
- **THEN** the line above Send reads "They ask for 4 of yours. Add 2 more, or pay a top-up.", and no line shows under You get

#### Scenario: No number, and enough given
- **WHEN** the sender then gives 4
- **THEN** the line under You get reads "These for 4 of yours. You give 4."

### Requirement: The refusal for part of a set
When an offer is refused for asking for part of a set, the builder SHALL say which objekts go only as part of a set, and to add the whole set or take them out. It SHALL read the partner's lists again, keep every pick and the note, and outline the objekts named.

#### Scenario: Grouped while the page was open
- **WHEN** the owner groups four objekts while a sender has one of them picked, and the sender presses Send offer
- **THEN** the offer is not sent, the page names that objekt as part of a set, and the picker now shows the set's tile

### Requirement: Sending while an offer is open
When the conversation already holds an open offer and the page is not a counter to it, the offer page SHALL say so above Send, before anything is sent, with View offer leading to the chat that holds it:
- the viewer's own: "You have an open offer to {name}, O-n. Sending this one withdraws it.";
- the partner's: "{name} has an open offer to you, O-n. Sending this one counters it, so you can't accept it any more."

The line SHALL only inform: it SHALL not disable Send or ask for a second press, and Send SHALL be described by it to a screen reader. An offer past its expiry SHALL give no line. What sending does stays as Offer lifecycle says.

#### Scenario: Another post of the same person
- **WHEN** the user has O-881 open to rin.trades on "doubles" and opens Make offer on their sale post "spares"
- **THEN** the page reads "You have an open offer to rin.trades, O-881. Sending this one withdraws it.", and Send works

#### Scenario: Their offer not answered yet
- **WHEN** rin.trades sent the user O-882, and the user presses Make offer on their Trade row
- **THEN** the page reads "rin.trades has an open offer to you, O-882. Sending this one counters it, so you can't accept it any more."

#### Scenario: Counter
- **WHEN** the user presses Counter on O-882
- **THEN** no such line shows

#### Scenario: No open offer
- **WHEN** the last offer between them was declined, or has expired
- **THEN** no such line shows

#### Scenario: Straight after sending
- **WHEN** the user sends an offer to rin.trades and opens Make offer on another of their posts at once
- **THEN** the line names the offer just sent

#### Scenario: Leaving to look
- **WHEN** the user has picked objekts and presses View offer
- **THEN** the page asks before the picks are lost, as leaving it does elsewhere (see Leaving the offer page)

### Requirement: Hints on an empty side
On a post, an empty side of the offer page SHALL suggest leaving it empty only where the post's tags take such a deal (see Tags of the post an offer is on):
- You give, on WTS: "Leave it empty to buy with money alone."
- You get, on WTB: "Leave it empty to sell or give."

The sentence SHALL be a small line with the side's dashed box, and be that button's description. Else the box SHALL stand alone. On no post both lines show. The hint SHALL not change what can be sent. In a fix, see A side a fix leaves empty; for a side that takes nothing, see A side that can't be used.

#### Scenario: Swaps only
- **WHEN** the user opens an offer on a post tagged WTT alone, open to other offers
- **THEN** both sides are their dashed box with no line

#### Scenario: Sale post
- **WHEN** the user opens an offer on a post tagged WTS that takes objekts
- **THEN** You give suggests buying with money alone, and You get has no line

#### Scenario: Swap post that would also pay
- **WHEN** the user opens an offer on a post tagged WTT and WTB
- **THEN** You get suggests selling or giving, and You give has no line

#### Scenario: Another post chosen
- **WHEN** the user picks a WTS post in Offer on, after a WTT one, with both sides empty
- **THEN** You give changes to suggest buying with money alone

#### Scenario: No post
- **WHEN** the offer is on no post
- **THEN** each side shows its line

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches You give's box on a post tagged WTS
- **THEN** it is read as the button "Add from your collection", described by "Leave it empty to buy with money alone."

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

### Requirement: What picks come to under a post's ratio
On a have post whose ratio is any G for T, the picks under You get that follow it SHALL come to T of the sender's for every G of them, started ones included. The line under You get SHALL add to that each pick with its own ratio at that ratio, and each set at its number, or one for each of its objekts at that objekt's own ratio. A give with its own ratio can lower or raise it. Where the sender gives fewer than that sum, the line above Send carries it instead.

#### Scenario: Two ordinary picks and one with its own
- **WHEN** the post trades any 2 for 1, Lynn 312Z has its own ratio 2, and the sender picks 2 ordinary objekts and Lynn
- **THEN** they come to 1 + 2, 3 in all

#### Scenario: Own ratio replaces
- **WHEN** the post trades any 2 for 1 and the sender picks only Lynn 312Z, at its own 2
- **THEN** they come to 2, not 1 and not 4

#### Scenario: One for several
- **WHEN** the post trades any 1 for 2 and the sender picks 3 objekts that follow it, giving 6
- **THEN** the line reads "These for 6 of yours. You give 6."

#### Scenario: One for one
- **WHEN** the post trades any 1 for 1 and the sender picks 3 objekts that follow it, giving 3
- **THEN** the line reads "These for 3 of yours. You give 3."

#### Scenario: Swap in fours
- **WHEN** the post trades any 4 for 4 and the sender picks 8
- **THEN** they come to 8

#### Scenario: A started round
- **WHEN** the post trades any 8 for 8 and the sender picks 9, giving 8
- **THEN** they come to 16, and the line above Send asks for 8 more

#### Scenario: Part of a round
- **WHEN** the post trades any 3 for 1 and the sender picks 4 that follow it, giving 2
- **THEN** the line reads "These for 2 of yours. You give 2."

#### Scenario: Own number beside the post's
- **WHEN** the post trades any 1 for 2, Lynn 312Z has its own ratio 10, and the sender picks Lynn and 2 ordinary objekts, giving 14
- **THEN** the line reads "These for 14 of yours. You give 14."

#### Scenario: With a set
- **WHEN** the post trades any 3 for 1, and the sender picks 3 that follow it and a set of 4 that wants 6
- **THEN** they come to 7

#### Scenario: Any serial
- **WHEN** the post trades any 2 for 1 and the sender picks 4 copies of one collection in any serial, none with its own ratio
- **THEN** they come to 2

#### Scenario: A pick that can't be sent
- **WHEN** the post trades any 2 for 1, You get holds 3 objekts that follow it, and one of them can't be sent
- **THEN** the line counts the other two and opens "These for 1 of yours."

#### Scenario: Kept in a fix
- **WHEN** the post trades any 2 for 1, and the user fixes an offer, keeping Lynn 312Z, which rin.trades had offered and lists at its own 10, and adding 1 objekt that follows the post
- **THEN** they come to 1: rin.trades's own offer set Lynn's terms, not the listing

#### Scenario: A set in a fix
- **WHEN** the post trades any 3 for 1, and a fix restores a set of 4 that wants 6
- **THEN** they come to 6

### Requirement: A post's ratio with no sum
Where a have post has a ratio and no sum can be told, no line SHALL show under You get, and nothing is said to be missing: the ratio stands at the top of the builder. That is so with nothing under You get; when an any-serial pick covers copies with different ratios; when a give has its own ratio on the post's Want and You get holds a set or an objekt with its own ratio; when rules on the Want give different ratios for a give; and when the Want's ratios could not be read.

#### Scenario: Not a multiple
- **WHEN** the post trades any 3 for 1 and the sender picks 4 that follow it, giving 1
- **THEN** there is a sum, since a started round counts as full: the line above Send reads "They ask for 2 of yours. Add 1 more, or pay a top-up."

#### Scenario: Fours, two picked
- **WHEN** the post trades any 4 for 4 and the sender picks 2
- **THEN** there is a sum, and they come to 4

#### Scenario: Nothing picked
- **WHEN** the sender opens the builder on a have post at any 3 for 1 and has picked nothing
- **THEN** no line shows under You get, and the top of the builder reads "Give at least 1 for any 3 you get"

#### Scenario: A give they give more for
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 3, and the sender gives Xinyu 318Z for 2 objekts
- **THEN** there is a sum: the line under You get reads "These for 1 of yours. You give 1.", and the line under You give reads "3 of theirs for your Xinyu 318Z."

#### Scenario: Own numbers on both sides
- **WHEN** the post trades any 2 for 1, its Want has Xinyu 318Z at its own 3, and the sender gives Xinyu 318Z for Lynn 312Z, at its own 2, and one that follows the post
- **THEN** no line shows under You get, and the line under You give reads "3 of theirs for your Xinyu 318Z."

#### Scenario: Any serial with different ratios
- **WHEN** the post trades any 2 for 1 and an any-serial pick covers copies that ask 2, 3 and none
- **THEN** no line shows under You get, and Send is as it was

#### Scenario: Only a set with no number
- **WHEN** the post trades any 3 for 1 and You get holds only a set of 4 with no number and no ratio on its objekts
- **THEN** there is a sum, one for each objekt of the set: they come to 4

#### Scenario: With a top-up
- **WHEN** no sum can be told and the sender adds a top-up
- **THEN** still no line shows under You get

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

### Requirement: Who ended a cancelled offer
The card of an offer cancelled because an objekt in it went SHALL name the person and the objekt, to both people, in place of the general reason:
- traded here: "You traded {objekt}" or "{name} traded {objekt}";
- left the wallet: "{objekt} left your wallet" or "{objekt} left {name}'s wallet";
- not transferable any more: "Your {objekt} can no longer be transferred" or "{name}'s {objekt} can no longer be transferred".

#### Scenario: The sender's objekt was traded
- **WHEN** jinsoul.blue's offer to mina gives Lynn 312Z #301, and jinsoul.blue trades #301 in another offer
- **THEN** mina's card reads "jinsoul.blue traded Lynn 312Z #301", and jinsoul.blue's card reads "You traded Lynn 312Z #301"

#### Scenario: The recipient's own objekt was traded
- **WHEN** jinsoul.blue's offer asks mina for HeeJin 101Z #80, and mina accepts someone else's offer for #80
- **THEN** mina's card reads "You traded HeeJin 101Z #80", and jinsoul.blue's card reads "mina traded HeeJin 101Z #80"

#### Scenario: Left outside an offer
- **WHEN** jinsoul.blue sends #301 to a wallet that is linked to neither of them
- **THEN** mina's card reads "Lynn 312Z #301 left jinsoul.blue's wallet", jinsoul.blue's card reads "Lynn 312Z #301 left your wallet", and neither says it was traded

#### Scenario: Spun
- **WHEN** jinsoul.blue spins #301
- **THEN** both cards read as for any objekt that left the wallet, and neither says that it was sent to someone

#### Scenario: Not transferable
- **WHEN** the offer is cancelled because #301 can no longer be transferred
- **THEN** mina's card reads "jinsoul.blue's Lynn 312Z #301 can no longer be transferred"

### Requirement: Several objekts went
When more than one of a person's objekts ended the offer, the line SHALL name the first in the offer's order and count the rest: "You traded {objekt} and {count} more", "{objekt} and {count} more left your wallet". When objekts of both people went, the card SHALL show one line for each person, the viewer's own first.

#### Scenario: Three of one person's
- **WHEN** mina accepts an offer that takes three objekts jinsoul.blue also asked for, Lynn 312Z #301 the first of them
- **THEN** mina's card reads "You traded Lynn 312Z #301 and 2 more"

#### Scenario: Both people's
- **WHEN** an offer is cancelled because #80 left mina's wallet, and #301 and #302 left jinsoul.blue's
- **THEN** mina's card reads "HeeJin 101Z #80 left your wallet", then "Lynn 312Z #301 and 1 more left jinsoul.blue's wallet"

### Requirement: When the card can't say who
The card SHALL keep the general reason, naming nobody and marking nothing, when the offer was cancelled before objekts were recorded, or when the site can't tell that the objekt left its giver's wallet for one that was linked to neither person at that time. It SHALL never name a person on a guess.

#### Scenario: Cancelled earlier
- **WHEN** a person opens an offer that was cancelled before this was recorded
- **THEN** its card reads "an objekt in it was traded" or "an objekt in it left its wallet", as before

#### Scenario: Profile unlinked
- **WHEN** an offer is cancelled because its giver unlinked the profile that still holds the objekt
- **THEN** the card reads "an objekt in it left its wallet", and names nobody

#### Scenario: Receiver unlinked the profile it was sent to
- **WHEN** jinsoul.blue sent #301 to mina's linked profile before the accept, and mina unlinks that profile
- **THEN** both cards and both bells give the general reason, naming nobody, and #301 is not marked as gone, whether or not it was shown as already sent

#### Scenario: Giver unlinked the profile they moved it to
- **WHEN** jinsoul.blue moves #301 to their second linked profile, then unlinks that profile
- **THEN** the card reads "an objekt in it left its wallet", and names nobody

#### Scenario: Passed on by the receiver
- **WHEN** jinsoul.blue sent #301 to mina before the accept, and mina passes it on to a third person
- **THEN** the card reads "an objekt in it left its wallet", and does not say that it left jinsoul.blue's wallet

### Requirement: Objekts that went are marked
On the card and in the sheet that lists a side, each objekt that ended the offer SHALL be marked as traded, as gone from the wallet or as not transferable, for both people. The mark SHALL not rest on colour alone and SHALL be read with the objekt's name by assistive technology. Only objekts that ended the offer are marked, never one that goes later.

#### Scenario: Two of five
- **WHEN** an offer giving five objekts is cancelled because two of them were traded
- **THEN** both people's cards mark those two and leave the other three as they are

#### Scenario: One goes later
- **WHEN** a third objekt of that cancelled offer is traded the next day
- **THEN** the card still marks two

### Requirement: Fix this offer
The newest offer card of a conversation SHALL hold Fix this offer, for both people, when the offer was cancelled because an objekt in it was traded, left its wallet or can no longer be transferred. Offers cancelled before objekts were recorded are included. Every other card SHALL not hold it. It SHALL open the partner's offer page.

#### Scenario: Both people see it
- **WHEN** O-881 is cancelled because jinsoul.blue traded #301, and it is the newest offer between them
- **THEN** the cards of both jinsoul.blue and mina hold Fix this offer

#### Scenario: A newer offer exists
- **WHEN** either of them has sent another offer since
- **THEN** O-881's card has no Fix this offer

#### Scenario: Cancelled for another reason
- **WHEN** an offer was cancelled because an account in it can't trade or was deleted
- **THEN** its card has no Fix this offer

### Requirement: What a fix opens with
Fix this offer SHALL open the offer page with the cancelled offer's objekts and money, seen from the presser's side, without what can't go any more (see What a fix leaves out). The note and the receiving profile SHALL be filled in only when the presser chose them. The page SHALL be titled as a new offer, and every pick, the money and the note can be changed.

#### Scenario: The sender fixes it
- **WHEN** jinsoul.blue offered #301 and #302 for mina's #80 with a note, traded #301, and presses Fix this offer
- **THEN** the page gives #302, asks for #80 and holds the note

#### Scenario: The recipient fixes it
- **WHEN** mina presses Fix this offer on the same card
- **THEN** the page gives #80, asks for #302, and has an empty note

#### Scenario: A receiving profile was chosen
- **WHEN** jinsoul.blue had chosen to receive at their second profile, and it is still linked
- **THEN** their fix starts with that profile, and neither mina's page nor any response to mina names it

#### Scenario: A set with an objekt they had offered
- **WHEN** the cancelled offer asked for a whole set, one objekt of which the partner had put up in an earlier offer
- **THEN** the page asks for that set as one pick, and it can be sent

#### Scenario: A set they had offered whole
- **WHEN** jinsoul.blue, whose only post is closed and has no Want, offered both objekts of a set on it for #80, mina countered with #81 and #82 for both, #82 was traded, and she fixes the counter
- **THEN** the page asks for both as jinsoul.blue offered them, #81 carries no mark, and the new offer is on no post

#### Scenario: Asked for a whole set
- **WHEN** the cancelled offer asked for a set that is still whole
- **THEN** the page asks for that set as one pick

#### Scenario: Part of a set went
- **WHEN** an objekt of the set the offer asked for was traded
- **THEN** the rest of that set shows as picks that can't be sent, with the reason, and no other set is added

### Requirement: What a fix leaves out
A fix SHALL leave out every specific objekt that can't go when the page opens: its giver no longer holds it and did not send it to the other person, it can't be transferred, or it is in a trade in progress. An objekt that ended the offer and can go again SHALL stay in, while the card keeps its words and mark. A line above both sides SHALL name what was left out. An objekt that goes after the page opened SHALL be refused at Send, as on any offer.

#### Scenario: Another one went since
- **WHEN** O-881 was cancelled over #301, jinsoul.blue then trades #302 too, and mina presses Fix this offer
- **THEN** the page holds neither, and the line names #301 and #302

#### Scenario: Available again
- **WHEN** O-881 was cancelled because jinsoul.blue traded #301, that trade is then cancelled, and mina presses Fix this offer
- **THEN** the page asks for #301 and no line says it was left out, while O-881's card still reads "jinsoul.blue traded Lynn 312Z #301" and marks it

#### Scenario: Gone while the page is open
- **WHEN** #80 is traded after the page opened, and the sender presses Send
- **THEN** the offer is refused naming #80, which is outlined, and the other picks stay

### Requirement: A side a fix leaves empty
A fix SHALL open also when nothing is left on one side or on both. While the presser would give objekts or money and get neither, the empty You get side SHALL read "You get nothing in this offer now. Add a replacement or money." While they would get objekts or money and give neither, the empty You give side SHALL read "You give nothing in this offer now. Add a replacement or money." The text SHALL stand in place of the hint about leaving the side empty, be announced, and leave the side's dashed box in place. See When an empty side was empty before.

#### Scenario: Nothing left to get
- **WHEN** mina gives two objekts for #301, #301 was traded, and mina presses Fix this offer
- **THEN** You get reads "You get nothing in this offer now. Add a replacement or money.", no other line repeats it, and Send works

#### Scenario: Nothing left to give
- **WHEN** mina gives #80 for #301 on a post with no ratio, she traded #80 in another offer, and she presses Fix this offer
- **THEN** You give reads "You give nothing in this offer now. Add a replacement or money." in place of the hint to buy with money alone, and Send works

#### Scenario: Money covers the side
- **WHEN** that offer also had mina pay 5,000 KRW, or she types an amount to pay
- **THEN** You give reads as on any offer

#### Scenario: Replacement added
- **WHEN** she adds an objekt to the empty side
- **THEN** the objekt shows in place of the text

#### Scenario: Nothing left at all
- **WHEN** a one for one offer is fixed after both objekts went
- **THEN** both sides read as on any offer, and Send is disabled until an objekt is added

#### Scenario: Not a fix
- **WHEN** a new offer or a counter has the same picks
- **THEN** its empty side reads as before

### Requirement: When an empty side was empty before
In a fix, an empty box SHALL say that the presser gets or gives nothing now only when the cancelled offer had objekts or money on that side. Else it SHALL read as on any offer. The text of an empty box SHALL not change what can be sent.

#### Scenario: Asked for a price
- **WHEN** mina's cancelled offer asked for two objekts of a sale post with "Ask for their price" and gave nothing, one of them was traded, and she fixes it
- **THEN** the You give box reads as on any offer

#### Scenario: Paid with money
- **WHEN** that offer had mina pay 6,000 KRW instead, and she clears the amount in the fix
- **THEN** the You give box reads "You give nothing in this offer now. Add a replacement or money."

### Requirement: Hearing that a side is empty
In a fix, when the text of an empty box appears or changes while the page is open, assistive technology SHALL announce it without moving focus.

#### Scenario: Last objekt removed
- **WHEN** a person using a screen reader removes the only objekt under You give in a fix that still asks for one
- **THEN** it reads out "You give nothing in this offer now. Add a replacement or money."

#### Scenario: Amount cleared
- **WHEN** You give is empty and they clear the amount they were to pay
- **THEN** it reads out the same text

### Requirement: Money in a fix
A fix SHALL keep the amount, the currency and who pays as the cancelled offer had them. When it has money and something was left out, a line SHALL say that the money is the same as before and to check the amount. The asking total SHALL show as on any offer. A fix SHALL be a purchase (see You pay on a sale post) only when the presser sent the cancelled offer, gave no objekts in it and was not to be paid. An offer that asked for a price SHALL open asking for one again.

#### Scenario: A swap on a sale post
- **WHEN** mina gave #80 and no money for #301 of a sale post that asks 6,000 KRW, #80 was traded, and she fixes it
- **THEN** the page has the closed top-up and no "You pay", no amount is filled in, and sending it unchanged promises no money

#### Scenario: They were to pay
- **WHEN** jinsoul.blue was to pay 4,000 KRW in that offer
- **THEN** the top-up still holds 4,000 KRW paid by jinsoul.blue

#### Scenario: Given nothing, to be paid
- **WHEN** mina's cancelled offer gave nothing and had jinsoul.blue pay 4,000 KRW, and its fix opens on a sale post
- **THEN** it still has jinsoul.blue pay 4,000 KRW, and no asking total is filled in

#### Scenario: Two of three left to buy
- **WHEN** mina offered 3,000 KRW for three objekts of a sale post, one was traded, and she presses Fix this offer
- **THEN** the page holds 3,000 KRW for the two that are left, asks her to check the amount, and shows the asking total of the two

### Requirement: A fix keeps what they put up
A fix SHALL be allowed to ask, off the partner's lists and posts, for an objekt of the cancelled offer that the partner gave in it, gave in an earlier offer of the same conversation, or has already sent to the asker. Such an objekt SHALL count as one the partner offered in a countered offer does. This SHALL hold only while no newer offer exists in the conversation. Any other ask follows the rules of a new offer.

#### Scenario: Not on any list
- **WHEN** jinsoul.blue's cancelled offer gave #302, which is on none of their lists, and mina fixes it keeping #302 under You get
- **THEN** the offer is sent

#### Scenario: The one who countered fixes it
- **WHEN** jinsoul.blue offered #302 from no list, mina countered keeping it, and mina's counter is cancelled because she traded her own objekt
- **THEN** mina can fix the counter and keep #302

#### Scenario: Never put up by them
- **WHEN** the cancelled offer asked for #80 from mina's list, and mina has since taken #80 off her lists
- **THEN** in jinsoul.blue's fix #80 reads "Not on their lists" and can't be sent

#### Scenario: A request that names someone else's offer
- **WHEN** a request to send names as its cancelled offer one from another conversation, one that ended another way, or one with a newer offer after it
- **THEN** the offer is judged as a new offer, with nothing kept

### Requirement: A fix gives what they asked for
In a fix, an objekt the partner asked for in the cancelled offer or in an earlier offer of the same conversation, or that the presser already sent them while it was open, SHALL be exempt from their "Open to other offers" rule and carry no mark about their Want in the builder, as in a counter. Any other give follows the rules of a new offer. On the sent offer, the recipient's "Not on your wants" label SHALL stay as for any offer that is not a counter.

#### Scenario: Closed post
- **WHEN** jinsoul.blue, whose posts are all closed, asked mina for #80, which is on none of their Wants, and mina fixes that cancelled offer giving #80
- **THEN** #80 carries no mark, and the offer is sent

#### Scenario: Sent, then taken off their Want
- **WHEN** mina had sent #722 early, and jinsoul.blue, whose post is closed, takes it off their Want before mina fixes the offer
- **THEN** #722 carries no mark, and the offer is sent

#### Scenario: Replacement off their Want
- **WHEN** mina gives another objekt that is on none of those Wants in place of the one that went
- **THEN** it is refused as not wanted, as on a new offer

### Requirement: A fix keeps an objekt already sent
A fix SHALL be allowed to keep, from the same giver, a specific objekt that this giver sent to the other party while the cancelled offer was open, as a counter may (see Keeping an objekt that was already sent). The new offer SHALL mark it as sent from the start, with the time of that transfer, and the cancelled offer SHALL no longer mark it. The fix SHALL be refused, with nothing stored, when it keeps such an objekt and another offer is open in the conversation by then.

#### Scenario: Sent before the cancel
- **WHEN** mina offers SeoAh 203Z #722 and Lynn 312Z #301, sends #722, the offer is cancelled because she traded #301, and she fixes it giving #722 and another objekt
- **THEN** the new offer is sent with #722 marked as already sent, and the cancelled offer no longer marks it

#### Scenario: The partner sent it early
- **WHEN** the presser asked for an objekt through a whole collection on the partner's list, the partner sent it early, and the presser counters, replaces or fixes that offer keeping it
- **THEN** the offer is sent with that objekt marked as already sent

#### Scenario: Another offer is open by then
- **WHEN** a fix keeps an objekt already sent, and the partner's own new offer reaches the conversation first
- **THEN** the fix is refused, and nothing is stored

### Requirement: The address of a fix
The offer page's URL SHALL name the cancelled offer a fix starts from, beside the conversation it is addressed to and where to return. It SHALL never carry the presser's picks. Reopening it, from the card or by a reload, SHALL start the fix again from the objekts that can still go at that time.

#### Scenario: Reloaded
- **WHEN** mina presses Fix this offer, adds a replacement and reloads the page
- **THEN** the page opens as Fix this offer opened it, without the replacement

#### Scenario: Reloaded after another objekt went
- **WHEN** #302 is traded between opening the page and reloading it
- **THEN** the reloaded page leaves #302 out and names it

### Requirement: The post of a fix
When the presser sent the cancelled offer on a post, Offer on SHALL open on the post that offer was on. When that post has closed to other offers, is off Trade or is gone, the rules of a new offer SHALL apply as they stand now: Offer on opens as Where Offer on opens says, and a pick that no longer fits says why. When the partner sent it, or it was on no post because it asked only for what the partner had put up, the fix SHALL be on no post until it asks for something new.

#### Scenario: Post still there
- **WHEN** mina's cancelled offer was on jinsoul.blue's "spares", their second post, and mina fixes it
- **THEN** Offer on reads "spares"

#### Scenario: Post gone
- **WHEN** "spares" is off Trade by then
- **THEN** the page opens, Offer on names another of jinsoul.blue's posts, and the asks from "spares" read "Not on their lists"

#### Scenario: Post closed to other offers
- **WHEN** "spares" no longer holds "Open to other offers", and mina gives an objekt that is not on its Want
- **THEN** that give is marked "Not on their Want" and Send is disabled until it is removed

#### Scenario: Fixing one's own counter
- **WHEN** mina's counter kept only what jinsoul.blue had offered, it is cancelled, and mina fixes it
- **THEN** the gives are judged as in that counter, and the new offer is on none of jinsoul.blue's posts

#### Scenario: The post's owner fixes it
- **WHEN** jinsoul.blue fixes mina's offer on "spares" and asks only for what mina had put up
- **THEN** the new offer is on none of mina's posts

### Requirement: Sending a fix
Sending a fix SHALL create a new offer that the partner must accept. The cancelled offer SHALL stay cancelled, and every limit on a new offer SHALL apply. When the conversation has an open offer by then, the page SHALL say what sending does, and sending SHALL counter or replace that offer, as Sending while an offer is open says.

#### Scenario: Sent as it is
- **WHEN** mina presses Fix this offer and then Send, changing nothing
- **THEN** jinsoul.blue gets a new offer waiting for them, no trade is made, and the old card stays Cancelled without its button

#### Scenario: The partner was faster
- **WHEN** both open the page, and jinsoul.blue sends first
- **THEN** mina's Send counters that offer; if it keeps an objekt only jinsoul.blue's cancelled offer allowed, it is refused instead, saying that there is a newer offer in the chat, and nothing is stored

#### Scenario: Sent twice
- **WHEN** a fix that keeps such an objekt was stored but its answer was lost, and mina presses Send again
- **THEN** it says that there is already a newer offer in the chat, names no objekt to remove, and nothing more is stored

### Requirement: An offer that can't be fixed
An offer page address that names a cancelled offer to fix SHALL say that the offer can't be fixed, and offer Back, when the viewer is no party to it, it wasn't cancelled over an objekt, or a newer offer exists. The words SHALL be the same for all of these.

#### Scenario: Reloaded after another offer
- **WHEN** the sender reloads the page after the partner sent a new offer
- **THEN** it says that this offer can't be fixed, and offers Back

#### Scenario: Not cancelled over an objekt
- **WHEN** the address names an offer that was declined, or one cancelled by a block
- **THEN** both show the same words

### Requirement: A fix never reveals a block
An offer cancelled by a block SHALL show Cancelled with no reason, no mark and no Fix this offer, and its responses SHALL carry none of them. Whether a card holds the button SHALL depend only on the reason the card already shows and on newer offers, never on a block that exists now. When the partner can't be sent an offer, the page SHALL show the words Make offer shows, the same for a block and for a partner who can't trade.

#### Scenario: Cancelled by a block
- **WHEN** kaede.k blocks spam.seller22 while O-882 is open between them
- **THEN** both read Cancelled with no reason, as before, and no response says which objekt or person ended it

#### Scenario: Blocked afterwards
- **WHEN** O-881 was cancelled because mina traded #80, and mina then blocks jinsoul.blue
- **THEN** jinsoul.blue's card keeps its words and Fix this offer, and pressing it reads "This person isn't accepting messages"

#### Scenario: Partner can't trade
- **WHEN** mina has a trade block instead
- **THEN** pressing it reads the same words

### Requirement: Naming an objekt shows nothing new
The line, the mark and the notification SHALL name an objekt by what the card of that offer already shows both people. An ask for any copy SHALL never be named or marked as the objekt that ended an offer.

#### Scenario: Any serial
- **WHEN** an offer asks for any copy of Nien 205Z from a list that hides serials, and its owner trades one copy of it
- **THEN** the offer stays open, and nothing says that a copy went

### Requirement: Accept cancels the other offers
Accepting an offer SHALL cancel every other open offer that holds one of its specific objekts, saying who traded which objekt (see Who ended a cancelled offer), and SHALL notify both parties of each cancelled offer.

#### Scenario: Two other offers
- **WHEN** O-881 is accepted while O-874 and O-880 also hold JiWoo 108Z #88
- **THEN** both show Cancelled and say who traded JiWoo 108Z #88, and the parties of each are notified

### Requirement: Cancelling a trade in progress
Either party SHALL be able to cancel an in-progress trade until its first leg is verified (see `web-verified-trades`). Cancelling SHALL release its reservations.

#### Scenario: Free again
- **WHEN** T-1042 holds JiWoo 108Z #88 and is cancelled before any leg is verified
- **THEN** #88 can be put in an offer and accepted again

### Requirement: Offers an accept would cancel
While an offer card shows Accept, it SHALL say above its actions which of the viewer's other open offers accepting would cancel, naming the other person of each:
- one: "Accepting also cancels your offer with {name}."
- two: "Accepting also cancels your offers with {a} and {b}."
- three or more: the two newest named, the rest counted, "{a}, {b} and {count} more".

Each name SHALL link to that conversation, and the count to My trades. Accept SHALL work as without the line.

#### Scenario: One other offer
- **WHEN** rin.trades's offer asks mina for Lynn 312Z #301, and jinsoul.blue's open offer to mina asks for #301 too
- **THEN** mina's card for rin.trades's offer reads "Accepting also cancels your offer with jinsoul.blue.", and jinsoul.blue links to their conversation

#### Scenario: An offer the viewer sent
- **WHEN** mina's own open offer to jinsoul.blue gives #301, and rin.trades's offer asks mina for #301
- **THEN** mina's card for rin.trades's offer says that accepting also cancels the offer with jinsoul.blue

#### Scenario: Five other offers
- **WHEN** #301 is in five other open offers of mina's, the newest with jinsoul.blue and then with haseul.k
- **THEN** the card reads "Accepting also cancels your offers with jinsoul.blue, haseul.k and 3 more.", and "3 more" links to My trades

#### Scenario: Accepting anyway
- **WHEN** mina presses Accept under the line, on an offer that opens no dialog
- **THEN** the offer is accepted on that one press, and the offers named are cancelled

#### Scenario: Nothing to cancel
- **WHEN** no other open offer of mina's holds an objekt of rin.trades's offer
- **THEN** the card has no such line

#### Scenario: The sender's card
- **WHEN** rin.trades looks at the same offer, which has no Accept for them
- **THEN** their card has no such line

### Requirement: Which offers the accept line counts
The line SHALL count exactly the viewer's open offers that the accept would cancel: sent or received, not expired, and holding a specific objekt that the accepted offer also holds. It SHALL not count offers for another copy or for any serial. When the accept would cancel offers between the other person and someone else, the line SHALL not say so or hint at it.

#### Scenario: A second copy
- **WHEN** rin.trades asks mina for Lynn 312Z #301, and jinsoul.blue's open offer asks mina for Lynn 312Z #415
- **THEN** the card has no line about jinsoul.blue, and that offer stays open after the accept

#### Scenario: Any serial
- **WHEN** rin.trades asks mina for #301, and jinsoul.blue's open offer asks mina for Lynn 312Z with any serial
- **THEN** the card has no line about jinsoul.blue, and that offer stays open after the accept

#### Scenario: This offer asks for any serial
- **WHEN** rin.trades's offer asks mina for Lynn 312Z with any serial, and jinsoul.blue's open offer asks mina for #301
- **THEN** the card has no line about jinsoul.blue, since the accept cancels nothing

#### Scenario: The other person's offers
- **WHEN** rin.trades's offer gives mina HeeJin 101Z #80, and #80 is also in an open offer between rin.trades and jinsoul.blue
- **THEN** mina's card says nothing about it

#### Scenario: An objekt that was sent early
- **WHEN** rin.trades already sent mina #80 from this offer, and mina has put #80 in an open offer to jinsoul.blue
- **THEN** mina's card says that accepting also cancels the offer with jinsoul.blue

#### Scenario: An expired offer
- **WHEN** the only other offer with #301 expired an hour ago
- **THEN** the card has no such line

### Requirement: The accept line in the accept dialogs
When Accept opens a dialog first (see Confirm a lopsided accept, and Confirm an accept that brings nothing), the dialog SHALL carry the same sentence, without links.

#### Scenario: Lopsided offer
- **WHEN** rin.trades offers mina 17 objekts for #301, #301 is also in jinsoul.blue's open offer, and mina presses Accept
- **THEN** the dialog names the counts as before and also reads "Accepting also cancels your offer with jinsoul.blue."

### Requirement: The accept line follows the viewer's offers
The line SHALL be read again each time the card opens and whenever one of the viewer's offers changes, without a reload. While it has not been read, or when it can't be read, the card SHALL show no line and no error, and Accept SHALL work.

#### Scenario: The other offer ends
- **WHEN** the card names jinsoul.blue, and jinsoul.blue withdraws their offer while mina is looking
- **THEN** the line goes away without a reload

#### Scenario: A new offer in another chat
- **WHEN** mina opens rin.trades's chat, then sends jinsoul.blue an offer with #301, and goes back to rin.trades's chat
- **THEN** the card names jinsoul.blue

#### Scenario: The read fails
- **WHEN** the read for the line fails
- **THEN** the card looks as it does today, and pressing Accept accepts the offer

### Requirement: A new offer meets the post's ratio
A new offer on a have post with a ratio of its own SHALL give at least as many objekts as the picks ask for (see What picks come to under a post's ratio), whether the post is open or closed to other offers. One that gives fewer SHALL be refused and nothing SHALL be stored. Giving more SHALL be allowed. The post's ratio and the lists as they are when the offer is sent SHALL decide.

#### Scenario: Short
- **WHEN** "doubles" is in a post at any 1 for 2, and a request asks for 3 objekts that follow it and gives 4
- **THEN** the offer is refused, and nothing is sent

#### Scenario: Enough, and more
- **WHEN** the same offer gives 6, or 7
- **THEN** it is sent

#### Scenario: One for one
- **WHEN** the post trades any 1 for 1, and the sender asks for 3 objekts that follow it and gives 2
- **THEN** the page reads "They ask for 3 of yours. Add 1 more, or pay a top-up.", and the server refuses such an offer

#### Scenario: One for one, met
- **WHEN** the sender gives 3 or more, or pays a top-up
- **THEN** the offer is sent

#### Scenario: One for one beside an own ratio
- **WHEN** the post trades any 1 for 1, Lynn 312Z has its own ratio 10, and the sender asks for Lynn and 2 others and gives 3
- **THEN** the offer is refused, since the picks ask for 12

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
- **WHEN** the owner typed 1 and 1 for the post while that still meant no ratio, and an offer asks for 3 objekts and gives 1
- **THEN** it is sent

#### Scenario: Ratio removed
- **WHEN** the owner took the ratio 1 for 1 off the post, and an offer asks for 3 objekts and gives 1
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
While an offer that is held to the ratio gives too few, the offer page SHALL show directly above the line that says when the offer expires: "They ask for {asked} of yours. Add {missing} more, or pay a top-up." Send SHALL be off and SHALL be described by that line to a screen reader. Both SHALL follow the picks and the top-up. The line under You get SHALL not show meanwhile.

#### Scenario: Two missing
- **WHEN** the post trades any 1 for 2 and the sender picks 3 and gives 4
- **THEN** no line shows under You get, the page reads "They ask for 6 of yours. Add 2 more, or pay a top-up." above Send, and Send is off

#### Scenario: Enough added
- **WHEN** the sender adds 2 objekts
- **THEN** the line above Send goes, the line under You get reads "These for 6 of yours. You give 6.", and Send is on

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
When the server refuses an offer for giving too few, the offer page SHALL keep every pick, the top-up and the note, and SHALL say "This post asks for more than you give. Add objekts or pay a top-up, then send again." It SHALL read the partner's posts and Want again, so that the ratio and what is missing show as they are now.

#### Scenario: Changed while the page was open
- **WHEN** the sender picks 1 and gives 1 on a post at no ratio, the owner sets it to any 1 for 2, and the sender presses Send
- **THEN** the offer is not sent, the picks stay, the message shows, and the page then reads "They ask for 2 of yours. Add 1 more, or pay a top-up." above Send, with no line under You get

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

### Requirement: You get comes first
Wherever the offer builder shows both sides, You get SHALL come before You give: in reading order, in the order of focus, at the start edge when they stand side by side, and above when they are stacked.

#### Scenario: Side by side
- **WHEN** the sender opens the builder at 1440 px on a computer set to English
- **THEN** You get stands to the left of You give, and Tab reaches You get's controls first

#### Scenario: On a phone
- **WHEN** the sender opens the builder at 390 px
- **THEN** You get comes before You give

### Requirement: The post's ratio in words
While Offer on names a have post with a ratio, the builder SHALL say it right under Offer on, from the sender's view: at 1 for T, "Give at least T for each 1 you get"; at G for T, "Give at least T for any G you get". It SHALL not change with the picks. It SHALL not show in a counter or any other offer that is not held to the ratio, nor on a post with no ratio, a Sell or Buy post, or no post.

#### Scenario: 1 for 2
- **WHEN** the sender opens the builder on a post at any 1 for 2
- **THEN** it reads "Give at least 2 for each 1 you get" before anything is picked

#### Scenario: 2 for 1
- **WHEN** the post trades any 2 for 1
- **THEN** it reads "Give at least 1 for any 2 you get"

#### Scenario: 1 for 1
- **WHEN** the post trades any 1 for 1
- **THEN** it reads "Give at least 1 for each 1 you get"

#### Scenario: Another post
- **WHEN** the sender changes Offer on to a post with no ratio
- **THEN** the line goes

### Requirement: What the post says
The builder SHALL show, under Offer on and the ratio, what the post's owner wrote on the post chosen there: plain text on one line, cut at its end, with More when there is more to read. More SHALL show all of it in place, with its line breaks, and read Less. When the post's two lists carry different texts, both SHALL show, the leading list's first. A post with no text SHALL take no room.

#### Scenario: One short line
- **WHEN** rin.trades wrote "rs only, no bundles" on the post
- **THEN** that line shows whole, with no More

#### Scenario: A long text
- **WHEN** the text has nine lines and the sender presses More
- **THEN** all nine show with their breaks, the button reads Less, and focus stays on it

#### Scenario: A link in it
- **WHEN** the text holds a web address
- **THEN** it shows as text, not as a link, as on the post

#### Scenario: Another post
- **WHEN** the sender changes Offer on
- **THEN** the text is that post's, on one line

### Requirement: The builder tells only what the post tells
The post's name and text in the builder SHALL be the ones the post shows on Trade at that moment, cleaned the same way. Neither SHALL be sent for a post that is off Trade, to a viewer the owner blocked or who blocked the owner, or while the owner can't trade. A page loaded before the change, or a server that sends neither, SHALL show the list's name or label and no text.

#### Scenario: Taken off Trade
- **WHEN** rin.trades takes "doubles" off Trade
- **THEN** a builder opened afterwards has neither its name nor its text

#### Scenario: Blocked
- **WHEN** rin.trades has blocked the sender
- **THEN** the builder says the person isn't accepting offers, and nothing of the post is sent

#### Scenario: Older server
- **WHEN** the page is new and the server is not
- **THEN** Offer on names the post by its list, and no line for the text shows

### Requirement: Giving nothing on a post that asks no number
While You get holds an objekt that can be sent, You give holds none, the sender pays no amount above 0 and the offer is not held to a ratio, the builder SHALL say above Send "You give nothing yet." It SHALL never turn Send off. It SHALL not show on a purchase, whose amount is asked for instead, nor in a fix whose empty side already says so.

#### Scenario: No ratio
- **WHEN** the sender picks 3 objekts on a post with no ratio and gives nothing
- **THEN** "You give nothing yet." shows above Send, and Send can be pressed

#### Scenario: Something given
- **WHEN** the sender adds an objekt or an amount they pay
- **THEN** the line goes

#### Scenario: Top-up opened, no amount yet
- **WHEN** the sender opens a top-up they pay and leaves the amount empty or at 0
- **THEN** "You give nothing yet." stays

#### Scenario: Nothing under You get can be sent
- **WHEN** every objekt under You get is in a trade in progress
- **THEN** the line above Send asks to remove what can't be offered, and "You give nothing yet." does not show

#### Scenario: Ratio in force
- **WHEN** the post trades any 1 for 1
- **THEN** the line about what is missing shows instead, never both

### Requirement: Changes in the offer are read out
After a pick is added or taken out, assistive technology SHALL be told once, without focus moving, how many the sender gets and gives, and what Send needs when that changed. Several changes within a second SHALL be told as one. A change of money or note SHALL be told only when it changes what Send needs. Nothing SHALL be read out for this when the page opens, nor when a read it opened with ends.

#### Scenario: A pick
- **WHEN** a screen reader user on a post at any 1 for 2 picks one objekt under You get
- **THEN** it reads "You get 1, you give 0. They ask for 2 of yours. Add 2 more, or pay a top-up."

#### Scenario: Enough
- **WHEN** they then pick the second objekt they give
- **THEN** it reads "You get 1, you give 2." and when the offer expires

#### Scenario: Typing an amount
- **WHEN** they type 1500 as a top-up on an offer Send already takes
- **THEN** nothing is read out for each digit

### Requirement: Focus after Send is refused
When an offer is refused or can't be sent, focus SHALL be on Send again once it can be pressed, unless the sender moved it meanwhile. The reason SHALL be read out, and SHALL be on screen above Send at every width.

#### Scenario: Refused
- **WHEN** a keyboard user presses Send offer and the server refuses it over one objekt
- **THEN** the reason is read out and shows above Send, and focus is on Send

#### Scenario: Moved meanwhile
- **WHEN** the sender moved to the note while the offer was being sent
- **THEN** focus stays in the note

#### Scenario: On a phone
- **WHEN** the refusal comes at 390 px while the sender is at the top of the page
- **THEN** the page brings the reason into view above the bottom bar, and that objekt is outlined on its side

### Requirement: The Filters button counts what the sender set
The number on a picker's Filters button SHALL count what the sender changed: not the post under Offer on, which keeps You get's picker to its entries, and not "Only what they want" while it is on, as it starts. With nothing changed the button SHALL carry no number.

#### Scenario: Nothing set
- **WHEN** the sender opens You get's picker on "doubles" at 390 px and has set nothing
- **THEN** its Filters button carries no number

#### Scenario: One filter
- **WHEN** the sender then picks ARTMS under Artist
- **THEN** the button reads "Filters 1"

#### Scenario: Only what they want turned off
- **WHEN** the sender turns off "Only what they want" in You give's picker and has set nothing else
- **THEN** the button reads "Filters 1", and with the switch back on it carries no number

### Requirement: One add spot per side
Each side of the builder that can be used SHALL have exactly one control that opens its picker, named "Add from {post}" or "Add from your collection" as before. On an empty side it SHALL be the dashed box itself, with a plus and that name on screen. On a side with picks it SHALL be a tile with a plus, the size of a pick, before the loose picks and after any set cards, with the same name for assistive technology. While the partner's lists load it SHALL show and be off. On a full side it SHALL still open the picker.

#### Scenario: Empty side
- **WHEN** the sender opens the builder on "doubles" and has picked nothing
- **THEN** You get is one dashed box that reads "Add from doubles", pressing it anywhere opens the picker, and nothing reads "Nothing yet."

#### Scenario: Side with picks
- **WHEN** You get holds a set and 6 loose picks
- **THEN** the set's card keeps its full row, then a plus tile and the 6 picks follow in the grid, and the tile is announced as "Add from doubles"

#### Scenario: Closing the picker after the first pick
- **WHEN** a keyboard user opens the picker from the empty box, picks one objekt and chooses Done
- **THEN** focus is on the plus tile that took the box's place

#### Scenario: Closing the picker with nothing picked
- **WHEN** they open it from the box and press Escape
- **THEN** focus is back on the box

#### Scenario: Removing the last pick
- **WHEN** a keyboard user removes the only pick of a side
- **THEN** the side is the dashed box again, and focus is on it

#### Scenario: While loading
- **WHEN** the partner's lists have not loaded
- **THEN** each side's box shows and can't be pressed

### Requirement: A side that can't be used
A side that can take no objekts SHALL be its heading and the sentence that says why and what is still possible, with no box, no add spot and no count. That is You get while Offer on names a Buy post or the partner has nothing on Trade to ask for, and You give on a closed post with no want list. Picks already on such a side SHALL show with their count, their marks and Remove them, as on any side.

#### Scenario: Buy post
- **WHEN** Offer on names the Buy post "looking for" and You get holds nothing
- **THEN** You get is its heading and the line about "looking for", which says to change Offer on to ask for objekts

#### Scenario: Closed Sell post
- **WHEN** the sender opens the builder on rin.trades's closed Sell post "spares", which has no want list
- **THEN** You give is its heading and the line that rin.trades takes no objekts on "spares" and that a top-up can be offered

#### Scenario: Picks left on it
- **WHEN** You get holds two picks from "doubles" and the sender changes Offer on to "looking for"
- **THEN** both picks show with "Not on looking for" and Remove them, with no plus tile, and once they are removed focus is on the side's heading

### Requirement: The count beside a side
The heading of each side SHALL carry the number of its picks alone. From 180 picks up it SHALL read "{count} of 200", so that the limit is seen before it is met. The picker's footer SHALL keep its own count.

#### Scenario: A few picks
- **WHEN** You get holds 6 objekts
- **THEN** its heading reads "You get" and "6"

#### Scenario: Close to the limit
- **WHEN** You get goes from 179 to 180 objekts
- **THEN** "179" becomes "180 of 200"

### Requirement: Only extras in You give
You give's picker SHALL offer an **Only extras** switch after Hide not transferable. While it is on, the picker SHALL leave out every collection that is not an extra (see `web-trade-browse` What counts as an extra) before it pages, in "From your have lists" and in both groups of a grouped picker too, on top of the filters, List and the other switches. You get's picker SHALL offer no such switch, nor SHALL You give for a sender with no linked profile.

#### Scenario: The only copy is left out
- **WHEN** the sender holds one Mayu 210Z and three HeeJin 101Z, all transferable, and turns the switch on in You give's picker
- **THEN** HeeJin 101Z reads "Choose from 3 serials", and Mayu 210Z has no tile

#### Scenario: From your have lists
- **WHEN** the sender's have list "spares" holds Kaede 301Z #9, their only Kaede 301Z, and the switch is on
- **THEN** Kaede 301Z does not show under "From your have lists"

#### Scenario: Grouped picker
- **WHEN** "hunting" holds SeoYeon 204Z by hand and an any-FCO rule, the sender holds two SeoYeon 204Z and one copy each of 80 FCO collections, and the switch is on
- **THEN** "Wanted by name" holds SeoYeon 204Z, and there is no "Wanted through a rule" heading

#### Scenario: They want one version
- **WHEN** rin.trades wants JiWoo 107Z only as RS, the sender holds one Original and one RS of it, and both "Only what they want" and Only extras are on
- **THEN** the JiWoo 107Z tile shows, and stands for the RS copy alone

#### Scenario: Narrowed to one list
- **WHEN** the sender picks "spares" under List, "spares" holds one of their two YooYeon 310Z, and the switch is on
- **THEN** the YooYeon 310Z tile shows, and stands for the copy on "spares" alone

### Requirement: What Only extras keeps
A pick of a collection Only extras leaves out, made before or outside the picker, SHALL stay in You give. The matches and near matches the builder adds SHALL not follow it. A tile SHALL stand for the same copies as with the switch off, and Select all SHALL check all of them that can be offered. The switch never changes what may be sent.

#### Scenario: A hidden pick stays
- **WHEN** the sender has picked Mayu 210Z #212, their only one, turns the switch on and chooses Done
- **THEN** the footer counted it throughout, and You give still holds #212 with no mark

#### Scenario: Select all
- **WHEN** the switch is on, and the sender chooses "Select all" for HeeJin 101Z, of which they hold three
- **THEN** all three are checked

### Requirement: Empty You give under Only extras
When Only extras is on and You give's picker has nothing to show, whatever else is set, "Only what they want" included, the picker SHALL read "No extras to show", say that an extra is a collection held two or more times that can be transferred, over all linked profiles, and offer Turn off, which turns only this switch off.

#### Scenario: Wanted, but only one held
- **WHEN** the sender opens You give's picker on "doubles", where "Only what they want" starts on, holds one copy each of the collections "hunting" wants, and turns Only extras on
- **THEN** the picker reads "No extras to show" with Turn off, and Turn off shows those collections with "Only what they want" still on

#### Scenario: Nothing wanted held
- **WHEN** the sender holds nothing on "hunting" and turns Only extras off from the empty picker
- **THEN** the picker says "You hold nothing on the want list of doubles", as without the switch

### Requirement: Only extras starts off
Only extras SHALL be off each time You give's picker opens, whatever it was before, so it never hides an only copy the partner wants without the sender having asked for it.

#### Scenario: Opened again
- **WHEN** the sender turns the switch on, chooses Done and opens You give's picker again
- **THEN** the switch is off, and what they picked is still picked

#### Scenario: Next offer
- **WHEN** the sender turns the switch on in an offer to rin.trades, sends it, and later opens You give's picker for an offer to mia, who wants a Mayu 210Z of which the sender holds one
- **THEN** the switch is off and Mayu 210Z shows

### Requirement: What My trades lists under Needs you
Needs you SHALL hold each open offer and each running trade whose state is marked "Needs you" in "Deal line wording" (see `web-chat`), so that it and the Inbox go by one rule. Each offer and trade SHALL have a row of its own, also when one conversation holds several. A running trade SHALL stand in one group only, and SHALL move between Needs you and In progress when its state changes, without a reload.

#### Scenario: A trade to send
- **WHEN** the user has one offer to answer and two running trades, of which T-1042 waits for the user to send 3 objekts and T-1050 waits for the partner
- **THEN** Needs you counts 2 and holds the offer and T-1042, and In progress counts 1 and holds T-1050

#### Scenario: Asked to cancel
- **WHEN** binary.bin asks to cancel T-1050
- **THEN** T-1050 moves from In progress to Needs you

#### Scenario: Can't be sent
- **WHEN** the only objekt the user still owes in T-1042 reads as non-transferable
- **THEN** T-1042 is under In progress, as the Inbox leaves its conversation out of Needs you

#### Scenario: Same people, two trades
- **WHEN** the user owes objekts in two running trades with the same partner
- **THEN** Needs you holds both, while the Inbox lists that conversation once

### Requirement: Order of Needs you
Needs you SHALL list what ends soonest first: an offer by when it expires, a trade by when it would fail.

#### Scenario: Soonest first
- **WHEN** an offer expires in 2 days, T-1042 ends in 1 day and T-1060 ends in 9 days, and all three wait for the user
- **THEN** Needs you lists T-1042, the offer, then T-1060

### Requirement: The chip of a My trades row
The chip of an open offer, of a running trade, and of an ended trade the user can still rate and has not, SHALL read as its row line in "Deal line wording" does without the number, in the tone "Deal tones" gives (see `web-chat`). It SHALL leave out the count of verified objekts, which the ring beside it shows. At 320 px the partner's name and the whole chip SHALL both be readable, with no sideways scroll.

#### Scenario: Your turn
- **WHEN** T-1042 waits for the user to send 3 objekts
- **THEN** its chip reads "Your turn · send 3"

#### Scenario: They send first
- **WHEN** the partner was suggested to send first and hasn't, and the user owes 4 objekts they can send
- **THEN** the trade is under Needs you, and its chip reads "They send first · send 4"

#### Scenario: Waiting for the partner
- **WHEN** the user has sent everything in T-1050, and 3 of its 6 objekts are verified
- **THEN** its chip reads "Waiting for them", beside the ring and "3/6"

#### Scenario: Offer about to expire
- **WHEN** an offer to the user expires in 2 hours 20 minutes
- **THEN** its chip reads "Waiting for you · 3 hours left"

### Requirement: Narrowing History
History SHALL offer All, Trades and Offers above its rows, one picked at a time, All at first. Trades SHALL list ended trades only, and Offers ended offers only, in the same order and with the same paging. The choice SHALL live in the address (`history`), so that going back from a trade keeps it, and SHALL change History alone: the groups above it stay as they are while the rows are read. A choice with no row SHALL say so and offer Show all. While All is picked and there is no history at all, the choice SHALL not show.

#### Scenario: Only trades
- **WHEN** the user has 400 ended offers and 150 ended trades, and picks Trades
- **THEN** the address carries `history=trades`, and History lists the ended trades alone, newest first, loading more as the user scrolls

#### Scenario: Back from a trade
- **WHEN** the user picks Trades, opens one and goes back
- **THEN** Trades is still picked

#### Scenario: None of that kind
- **WHEN** the user has ended offers and no ended trade, and picks Trades
- **THEN** History says "No ended trades" and offers Show all

#### Scenario: Unknown value
- **WHEN** the user opens `/trade/mine?history=zzz`
- **THEN** All is picked

### Requirement: Trades to rate in History
An ended trade the user can still rate and has not SHALL say so on its chip in History: "Completed · rate them", or "Failed · rate them". It SHALL stay in its place in History. Once the user has rated it, or the time to rate is over, its chip SHALL read its status alone.

#### Scenario: Completed yesterday
- **WHEN** T-1042 completed yesterday and the user has not rated binary.bin
- **THEN** its row in History reads "Completed · rate them"

#### Scenario: Rated
- **WHEN** the user rates binary.bin and goes back to My trades
- **THEN** the row reads "Completed"

#### Scenario: Too late
- **WHEN** T-1042 completed 15 days ago and was never rated
- **THEN** the row reads "Completed"

#### Scenario: Failed, and the user never sent
- **WHEN** a trade failed because the user never sent their part
- **THEN** its row reads "Failed"
