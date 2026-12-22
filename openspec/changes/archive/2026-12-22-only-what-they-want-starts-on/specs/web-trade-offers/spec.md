## MODIFIED Requirements

### Requirement: Offer builder
The builder SHALL be a page, `/trade/@<handle>/offer` (see Offer page), never a dialog. It shows:
- You give, with an Add picker over the sender's own objekts, entries on their bound have and sale lists first;
- You get, with an Add picker over the allowed entries of the post chosen under Offer on, labelled "Add from {post}", and no Add picker while Offer on names one of the partner's Buy posts (see Choosing the post); or, when the partner has no have or sale list bound to a Cosmo profile and on Trade, no Add picker, and a line saying {name} has nothing on Trade to ask for and that the sender can still offer objekts or a top-up;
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

An empty You get picker over lists SHALL say why: the partner lists nothing the sender may ask for; nothing matches the filters; or nothing on the post is available, since what they listed was traded away or can't be transferred. The first reason SHALL win over the filters. In either picker, when the matching switch is on and no other filter is set, "nothing matches the filters" SHALL instead say that nothing held is on the other side's want lists ("rin.trades holds nothing on your want lists" in You get, "You hold nothing on rin.trades's want lists" in You give, or "You hold nothing on the want list of doubles" in You give while the switch keeps to the want list of the post "doubles") and offer Turn off for the switch. When Hide not transferable is what empties a picker, the picker says so instead (see Hide not transferable in the pickers).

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

## ADDED Requirements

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
- **THEN** the picker says "You hold nothing on the want list of doubles" and offers Turn off, which turns the switch off and shows every objekt the sender can offer

#### Scenario: Before their posts load
- **WHEN** the sender opens the builder on rin.trades's open post "doubles", paired with "hunting", and the builder is still reading rin.trades's posts
- **THEN** You give's Add button, like You get's, stays disabled until they load, so You give's picker never opens on another post's want list
