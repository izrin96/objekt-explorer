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
While You get holds an objekt, You give holds none, the sender pays nothing and the offer is not held to a ratio, the builder SHALL say above Send "You give nothing yet." It SHALL never turn Send off. It SHALL not show on a purchase, whose amount is asked for instead, nor in a fix whose empty side already says so.

#### Scenario: No ratio
- **WHEN** the sender picks 3 objekts on a post with no ratio and gives nothing
- **THEN** "You give nothing yet." shows above Send, and Send can be pressed

#### Scenario: Something given
- **WHEN** the sender adds an objekt or an amount they pay
- **THEN** the line goes

#### Scenario: Ratio in force
- **WHEN** the post trades any 1 for 1
- **THEN** the line about what is missing shows instead, never both

### Requirement: Changes in the offer are read out
After a pick is added or taken out, assistive technology SHALL be told once, without focus moving, how many the sender gets and gives, and what Send needs when that changed. Several changes within a second SHALL be told as one. A change of money or note SHALL be told only when it changes what Send needs. Nothing SHALL be read out for this when the page opens.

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
From `lg` up, the page SHALL hold a narrow column, the title over a sticky part with the money ("You pay" or the top-up), the note, Sending as, the send hint and Send, beside a main area with the status line across its width and then Offer on with what the post asks and says, and You get and You give side by side. The title scrolls with the page. Back to <name> SHALL lead the page. Add SHALL open the picker in a sheet from the end edge, as wide as the main area, with the column still in view.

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
Below `lg`, the page SHALL stack the title, the status line, Offer on with what the post asks and says, You get, You give, the money ("You pay" or the top-up) and the note, with Send and the send hint in a bottom bar, and the picker, and the serial dialog over it, SHALL take the full screen. The page SHALL not scroll sideways.

#### Scenario: Phone
- **WHEN** the sender opens the offer page at 390 px
- **THEN** the sides stack, Send sits in the bottom bar, and Add opens the picker full screen

#### Scenario: Serial dialog on a phone
- **WHEN** the sender opens HeeJin 101Z's serial dialog at 390 px
- **THEN** it covers the whole screen over the picker, its description is read to assistive technology only, Select all and Clear stay under the header while the rows scroll, each row is at least 44 px tall, and the footer is one row: the picked count, Cancel and the confirm button

#### Scenario: Buying on a phone
- **WHEN** the sender buys from "spares" at 390 px
- **THEN** "You pay" directly follows the two sides, with the asking total inside it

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
While Offer on names a have post and an objekt under You get carries a ratio, the builder SHALL show one line under it: "These for {asked} of yours. You give {given}." {asked} SHALL be the sum of the picks' ratios, one with none counting as 1 unless the post has a ratio (see What picks come to under a post's ratio). {given} SHALL be the number under You give. A pick that can't be sent SHALL not count. With one objekt under You get it SHALL open "This one for {asked} of yours." It SHALL not show while the line above Send says what is missing (see What is missing is said beside Send).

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
