# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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

### Requirement: Refused under a ratio that changed
When the server refuses an offer for giving too few, the offer page SHALL keep every pick, the top-up and the note, and SHALL say "This post asks for more than you give. Add objekts or pay a top-up, then send again." It SHALL read the partner's posts and Want again, so that the ratio and what is missing show as they are now.

#### Scenario: Changed while the page was open
- **WHEN** the sender picks 1 and gives 1 on a post at no ratio, the owner sets it to any 1 for 2, and the sender presses Send
- **THEN** the offer is not sent, the picks stay, the message shows, and the page then reads "They ask for 2 of yours. Add 1 more, or pay a top-up." above Send, with no line under You get

#### Scenario: Lowered again
- **WHEN** the owner then removes the ratio and the page has read the post again
- **THEN** Send is on

### Requirement: My trades
`/trade/mine` SHALL list the signed-in user's offers and trades in four groups:
- **Needs you**: open offers sent to the user;
- **Waiting for them**: open offers the user sent;
- **In progress**: accepted trades not yet ended;
- **History**: ended offers and trades, newest first, loading more as the user scrolls.

Each row SHALL show the partner, the O or T number, a summary of both sides and its status. The summary names what the user gets, then what they give, each side behind the mark an offer card's side carries, in for You get and out for You give; assistive technology SHALL be told "You get" and "You give" in the marks' place. From the `sm` breakpoint up both sides SHALL share one line; below it each side SHALL have a line of its own, You get above You give. A side SHALL name a top-up's amount before its objekts. Where there is no room, a side's objekt names SHALL be cut short at the end; an amount and "Nothing" SHALL always show whole. It links to the conversation, or to the trade page for a trade. The status chip SHALL be indigo for a trade in progress, green for a completed trade, and red for a cancelled, failed or expired offer or trade. Other statuses stay neutral. An in-progress trade's row SHALL also show a small ring filled to its share of verified transfers, with "n/m" beside it.

`/trade/mine/$tradeId` SHALL show a trade to its two parties only:
- a link back to My trades;
- its status, and what happens next (see `web-verified-trades`);
- when it was proposed and accepted, as steps of its progress (see `web-verified-trades`);
- each leg under You give or You get: the objekt and its state;
- Open chat, and an actions menu holding Report a problem and Cancel trade (see `web-verified-trades`).

Anyone else SHALL get the not-found page. A signed-out visitor SHALL be sent to `/login?redirect=` with the page's path.

#### Scenario: Needs you
- **WHEN** rin.trades counters the user's offer
- **THEN** My trades lists O-882 under Needs you, with "your turn"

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
- **WHEN** one of a trade's two transfers has verified
- **THEN** its row under In progress shows a ring half filled, "1/2" and an indigo In progress chip

#### Scenario: Legs by side
- **WHEN** the user opens a trade where they give HyeRin 301Z #1203 and get SeoYeon 204Z #537
- **THEN** HyeRin 301Z #1203 is under You give and SeoYeon 204Z #537 under You get, with no from and to column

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
