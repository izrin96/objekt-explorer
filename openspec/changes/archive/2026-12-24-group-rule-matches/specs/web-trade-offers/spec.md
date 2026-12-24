# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Offer builder
The builder SHALL be a page, `/trade/@<handle>/offer` (see Offer page), never a dialog. It shows:
- You give, with an Add picker over the sender's own objekts, entries on their bound have and sale lists first (while the picker is grouped, only those the partner added by hand: see From your have lists in a grouped picker);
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

### Requirement: Sorting keeps collections whole
Sort SHALL order whole collections, each tile's copies in ascending serial order, and a page SHALL still end where a collection ends. Loading more SHALL continue in the chosen order, group by group in a grouped picker. "From your have lists" SHALL follow Collection No. when chosen, else keep its list order. Changing Sort SHALL show the first page again and keep every pick.

#### Scenario: Paging by collection number
- **WHEN** the sender holds one copy each of 260 collections and sorts You give's picker by "Collection No."
- **THEN** the first page holds the 200 collections that come first by number, and the next page holds the other 60, still by number

#### Scenario: Changing Sort keeps picks
- **WHEN** the sender has picked Mayu 210Z #212 and HeeJin 110Z #3 and changes Sort
- **THEN** the picker shows its first page in the new order, and both picks stay checked and counted in the footer
