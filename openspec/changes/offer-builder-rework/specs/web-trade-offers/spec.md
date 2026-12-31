# Spec Delta

## ADDED Requirements

### Requirement: The offer builder's page
The builder SHALL be a page, `/trade/@<handle>/offer` (see Offer page), never a dialog. It holds a picker over what the sender may ask for on the post under Offer on, a picker over the sender's own objekts, Your offer, and Send, disabled until the offer holds an objekt. Each copy SHALL show its flags (not transferable, reserved, in another of the user's own open offers) on its tile, or on its serial dialog row with the tile counting those that can't be offered.

#### Scenario: Partner with no lists
- **WHEN** the partner has no have or sale list on Trade and had "Let people ask for anything I hold" on before it was removed, and the sender opens the builder
- **THEN** You get has no picker, the line at the top says the partner has nothing on Trade to ask for, and the sender can still send an offer that only gives objekts or a top-up

#### Scenario: Partner with no lists who takes no asks
- **WHEN** the partner has no have or sale list on Trade and never turned on Let people ask for anything I hold, and the sender opens the builder
- **THEN** You get has no picker, the line at the top says the partner has nothing on Trade to ask for, and the sender can still send an offer that only gives objekts or a top-up

#### Scenario: Partner with a list
- **WHEN** the partner has one bound have list "doubles" on Trade, and no Buy post
- **THEN** the builder reads "Offer on doubles", and You get's picker shows only that list's entries, with no List choice

#### Scenario: From a post
- **WHEN** rin.trades has the have list "doubles" and the sale list "spares" on Trade, and the sender opens the builder from rin.trades's Trade row, whose lead post is "doubles"
- **THEN** Offer on reads "doubles", and You get's picker shows only the entries of "doubles", with no List choice

#### Scenario: A list kept off Trade
- **WHEN** rin.trades has the bound have list "doubles" on Trade and the bound have list "private" off Trade, and no Buy post
- **THEN** the builder reads "Offer on doubles", You get's picker shows "doubles" only, and an offer asking for an entry only on "private" is refused when sent

#### Scenario: From a WTB post
- **WHEN** the sender opens the builder from rin.trades's Buy post "looking for", and rin.trades has "doubles" then "spares" on Trade
- **THEN** Offer on reads "looking for" and offers "doubles" and "spares", and You get has no picker until the sender changes Offer on to one of them, when it shows that post's entries only

#### Scenario: From a Market listing
- **WHEN** the sender chooses Make offer on rin.trades's listing in an objekt's Market tab, which comes from the sale list "spares"
- **THEN** the builder opens with that objekt under You get, Offer on reads "spares", and You get's picker shows only the entries of "spares"

#### Scenario: From a conversation
- **WHEN** the sender opens the builder from their conversation with rin.trades, who has "doubles" then "spares" on Trade
- **THEN** Offer on reads "doubles", and You get's picker shows the entries of "doubles" only

#### Scenario: Only what I want starts off
- **WHEN** a sender with a want list opens the builder on "doubles"
- **THEN** You get's "Only what I want" is off, and its picker lists every entry of "doubles" the sender may ask for

### Requirement: You get comes first
Wherever the offer builder shows both sides, You get SHALL come before You give: in reading order, in the order of focus, at the start edge when they stand side by side, and above when they are stacked.

#### Scenario: Side by side
- **WHEN** the sender opens the builder at 1440 px on a computer set to English
- **THEN** You get stands to the left of You give, and Tab reaches You get's controls first

#### Scenario: On a phone
- **WHEN** the sender opens the builder at 390 px
- **THEN** You get comes before You give

### Requirement: The pickers are in the page
Each side's picker SHALL be a list in the offer page, there without a press and never in a sheet. A press on a tile SHALL change the side at once, with no step to confirm it. Where a requirement says the sender opens a side's picker, it means that list coming into view: with the page from `lg` up, by its tab below.

#### Scenario: Picked at once
- **WHEN** the sender presses the HyeRin 301Z #1203 tile in You get's picker
- **THEN** the tile shows as picked, You get counts 1, and #1203 stands in Your offer

#### Scenario: Taken out at once
- **WHEN** the sender presses that tile again
- **THEN** You get counts 0, and #1203 is gone from Your offer

#### Scenario: A first swap
- **WHEN** the sender, at 390 px on a post at any 1 for 1, picks one objekt, chooses the You give tab, picks one objekt and presses Send offer
- **THEN** the offer is sent after those four presses, with no sheet opened

### Requirement: A side that can't be used
You get SHALL have no picker while Offer on names a Buy post, or when the partner has nothing on Trade to ask for; You give SHALL have none on a closed post without a want list. The line that says why SHALL stand at the top of the builder. The other picker SHALL take the room of both, and below `lg` no tabs SHALL show. Picks already on such a side SHALL stay in Your offer, marked as ones that can't be sent.

#### Scenario: Sell post, money only
- **WHEN** the sender opens the builder on rin.trades's closed Sell post "spares", which has no want list, at 390 px
- **THEN** only You get's picker shows, with no tabs, and the line at the top reads that spares has no want list, so rin.trades takes no objekts on it, and a top-up can be offered

#### Scenario: Buy post
- **WHEN** Offer on names rin.trades's Buy post "looking for" at 1440 px
- **THEN** only You give's picker shows, as wide as both would be

#### Scenario: Picks left on the side
- **WHEN** You give holds two picks and the sender changes Offer on to that closed Sell post
- **THEN** You give's picker goes, and both picks stay in Your offer marked "Not on their Want", with Remove them

### Requirement: Filters in a picker
Each picker SHALL narrow by artist, member, season, class, collection number, and online or offline, in that order, with the page filter bar's controls. All but the last take several values, and picking artists limits the members offered. Reset SHALL clear them and leave List, "Only what I want", Sort, Hide not transferable and Only extras. Search SHALL cover every objekt of that side, also those not loaded yet.

#### Scenario: Artist narrows members
- **WHEN** the sender picks ARTMS under Artist
- **THEN** the member choice offers only ARTMS members, and the picker shows only ARTMS objekts

#### Scenario: Online and collection number
- **WHEN** the sender picks Offline and collection number 204Z
- **THEN** the picker shows only offline objekts of collections numbered 204Z

#### Scenario: Search past the first page
- **WHEN** the sender holds 900 objekts and searches "SeoYeon 204Z" in You give, which is among the oldest
- **THEN** You give shows it once the rest has loaded, and You get's picker is unchanged

### Requirement: The Filters button in the builder
At every width, each picker SHALL keep its search field and a Filters button in view while its list scrolls. The button SHALL count the filters, List, "Only what I want", Hide not transferable and Only extras that the sender has set; never Sort, and never the post under Offer on. Choosing it SHALL show those controls in place, above the list.

#### Scenario: Nothing set
- **WHEN** the sender opens the builder on "doubles" and has set nothing
- **THEN** neither Filters button carries a number

#### Scenario: Picker on a phone
- **WHEN** the sender looks at You get's picker at 390 px with "Only what I want" on and Hide not transferable off
- **THEN** the search field and "Filters 1" sit on one row, and choosing Filters shows the filters, the switch, Sort and Hide not transferable, with no List

#### Scenario: Two lists on a wide screen
- **WHEN** the sender picks ARTMS under You get's Filters at 1440 px
- **THEN** You get's button reads "Filters 1", and You give's list and button are as before

### Requirement: How the pickers load
You get's picker SHALL show every entry the post offers with nothing more to load, however long the list, except while "Only what I want" is on. You give's picker SHALL load up to 200 objekts at a time as the sender nears the end of what it shows. A page SHALL end where a collection ends: a collection's copies SHALL never be split across two pages, and a collection with more than 200 copies SHALL be a page of its own.

#### Scenario: A collection's copies on one page
- **WHEN** the sender holds one copy each of 199 collections, all received after their newest JiWoo 207Z, and three JiWoo 207Z, and You give's Sort is "Newest received"
- **THEN** the first page holds the 199 and no JiWoo 207Z, and the next page holds all three JiWoo 207Z in one tile

#### Scenario: A list of two thousand
- **WHEN** "doubles" holds 2,133 entries and the sender scrolls to its end
- **THEN** every collection has its tile, and only the tiles near the window are drawn

#### Scenario: You give on a phone
- **WHEN** the sender opens the builder at 390 px and never chooses the You give tab
- **THEN** the sender's own objekts are not read for the list

### Requirement: List in You give's picker
You give's picker SHALL offer a **List** choice after the filters: All your objekts, the default, or one of the sender's have, sale or general lists, each with its list type badge, which shows only the objekts on that list the sender still holds at a linked address. The filters apply on top of it, and what they want still comes first. You get's picker SHALL offer no List while a post is chosen under Offer on: another post is reached by changing Offer on.

#### Scenario: Pick one of my lists
- **WHEN** the sender picks their sale list "doubles" under List, and holds 4 of its 6 entries
- **THEN** the picker shows those 4 objekts only, the ones the partner wants first

#### Scenario: Pick one of their lists
- **WHEN** the sender, in their conversation with rin.trades, changes Offer on to rin.trades's sale list "spares" and opens You get's picker
- **THEN** the picker shows only the entries of "spares" the sender may ask for, with no List choice

### Requirement: An empty picker says why
An empty You get picker SHALL say why: the partner lists nothing the sender may ask for; nothing matches the filters; or nothing on the post is available, since it was traded away or can't be transferred. The first reason SHALL win over the filters. With "Only what I want" on and nothing else set it SHALL say that the partner holds nothing on the sender's want lists, with Turn off. An empty You give picker SHALL say that nothing matches the filters, or that there is nothing to offer.

#### Scenario: Partner lists nothing
- **WHEN** the partner's only list on Trade is a have list with no entries, and the sender opens You get's picker with "Only what I want" on
- **THEN** the picker says the partner lists nothing the sender can ask for, not that the filters match nothing

#### Scenario: Nothing I want
- **WHEN** rin.trades holds nothing on the sender's want lists and the sender turns "Only what I want" on
- **THEN** You get's picker reads "rin.trades holds nothing on your want lists" with Turn off, which shows every entry again

### Requirement: What they want comes first in You give
On an offer on a post with a want list, a Buy post included, You give's picker SHALL show first what that list wants and the sender holds, under "They want", then the sender's other objekts, ending with "Everything else you hold". On an offer on no post, the first part SHALL keep to the partner's want lists on Trade, or to those of their closed posts while the offer rule filters the offer. No copy SHALL show in both parts. On a post without a want list there SHALL be no first part.

#### Scenario: Wanted, then the rest
- **WHEN** the sender opens the builder on rin.trades's open post "doubles", paired with "hunting", and holds SeoYeon 204Z #88, on "hunting", and 60 other objekts
- **THEN** SeoYeon 204Z stands alone under "They want", and the 60 follow it

#### Scenario: Only the post's want list
- **WHEN** rin.trades also has the open post "spares", paired with "wishlist", and Offer on reads "doubles"
- **THEN** nothing that is only on "wishlist" stands under "They want", and nothing there is marked "Not on their Want" once picked

#### Scenario: A post with no want list
- **WHEN** Offer on reads rin.trades's open post "extras", posted alone
- **THEN** You give's picker lists every objekt the sender can offer, with no "They want"

#### Scenario: The other version
- **WHEN** "hunting" wants JiWoo 107Z only as RS, and the sender holds one RS and one original
- **THEN** the RS copy shows under "They want", and the original in the part below

### Requirement: Nothing held that they want
When the sender holds nothing the first part of You give looks for, the picker SHALL say "You hold nothing on the want list of {post}", or on the partner's want lists for an offer on no post, and SHALL show the sender's other objekts under that line. On a closed post nothing SHALL follow but Add a money top-up. With a filter, a search, List or Only extras set, the first part SHALL go without a word.

#### Scenario: Open post
- **WHEN** the sender holds nothing on "hunting", and "doubles" is open
- **THEN** You give reads "You hold nothing on the want list of doubles", with every objekt the sender can offer below it and nothing to turn off

#### Scenario: Closed post
- **WHEN** "doubles" is closed instead
- **THEN** You give reads the same line with Add a money top-up under it, and no other objekt

#### Scenario: Search
- **WHEN** the sender then searches "HeeJin" on the open post
- **THEN** the line goes, and the HeeJin objekts they hold show

### Requirement: You give waits for the post
You give's picker SHALL show no objekt before the partner's posts are read, so it never shows what another post wants. When they can't be read, it SHALL show the sender's objekts with no first part.

#### Scenario: Before their posts load
- **WHEN** the builder is still reading rin.trades's posts
- **THEN** both pickers show placeholders, and no "They want" of another post appears

#### Scenario: They can't be read
- **WHEN** reading rin.trades's posts fails
- **THEN** You get offers to try again, and You give lists the sender's objekts

### Requirement: Your offer
Your offer SHALL hold the picks of both sides, You get first, then the money, the note, Receive at, Sending as, what Send needs, and Send. From `lg` up it SHALL stand at the start edge beside the pickers and stay in view while they scroll, Send always on screen, its own content scrolling when it is taller than the window. Below `lg` the bottom bar SHALL open it over the page, with Send at its foot too, and closing it SHALL give focus back to the control that opened it.

#### Scenario: Wide screen
- **WHEN** the sender scrolls to the last of 300 tiles at 1440 px with 6 picks
- **THEN** Your offer still shows the picks, the note and Send

#### Scenario: On a phone
- **WHEN** the sender presses the bar's Your offer button at 390 px, then Close
- **THEN** the picks, the money and the note show with Send under them, then the list is back where it was with focus on the button

#### Scenario: Low window
- **WHEN** the window is 1280 by 640 px and Your offer holds 8 picks a side
- **THEN** Your offer scrolls by itself and Send stays on screen

### Requirement: The bar at the foot of a phone
Below `lg`, a bar SHALL stay at the foot of the page on either tab. It SHALL hold what Send needs, else when the offer expires; a button that opens Your offer, with up to three thumbnails and the count of each side, and any money; and its main button (see The main button of the bar). While Your offer is open the bar SHALL be behind it.

#### Scenario: Both tabs
- **WHEN** You give holds a pick and the sender changes between the tabs at 390 px
- **THEN** Send stays in the same place with the same label

#### Scenario: What the button shows
- **WHEN** You get holds 5 objekts, You give 2, and the sender pays 5 USD
- **THEN** the button shows three thumbnails and 5, two thumbnails and 2, and the amount, and is named "Your offer" with those numbers

#### Scenario: Narrowest width
- **WHEN** the same offer shows at 320 px in Japanese
- **THEN** the page doesn't scroll sideways and the main button keeps its whole label

### Requirement: The main button of the bar
Below `lg`, the bar's main button SHALL read "Choose what you give" while the You get tab is pressed, You give can be used and holds nothing, and Send can't be pressed. It SHALL open the You give tab, with focus on that tab. In every other case it SHALL be Send, on either tab. When Send takes the place of the other button it SHALL do nothing for one second, by touch, pointer or key, and a press in that second SHALL start the second again.

#### Scenario: A first offer
- **WHEN** the sender opens the builder on a post at any 1 for 1 at 390 px and picks one objekt under You get
- **THEN** the button reads "Choose what you give", and pressing it opens the You give tab with focus on it, where the button is Send

#### Scenario: A post with no ratio
- **WHEN** You get holds nothing, the button reads "Choose what you give", and the sender picks one objekt on a post with no ratio
- **THEN** the button becomes Send, which can be pressed one second later

#### Scenario: Pressed twice
- **WHEN** the sender presses "Choose what you give" twice in a row
- **THEN** the You give tab opens and no offer is sent

#### Scenario: Nothing to give
- **WHEN** Offer on names a closed Sell post without a want list
- **THEN** the button is Send, on or off

#### Scenario: Something given
- **WHEN** You give holds a pick and the sender goes back to the You get tab
- **THEN** the button is Send

### Requirement: Two tabs on a phone
Below `lg`, You get and You give SHALL be two toggle buttons, one pressed at a time, each with its count of picks, and only the pressed one's picker SHALL show. They SHALL stay in view while the list scrolls. The page SHALL open on You get, or on You give when You get already holds picks, You give holds none and You give can be used. Each tab SHALL come back with its filters and at the place in the list it was left.

#### Scenario: Opens on You get
- **WHEN** the sender opens the builder from their conversation with rin.trades at 390 px
- **THEN** "You get 0" is pressed and its list shows

#### Scenario: One objekt asked
- **WHEN** the sender starts from Make offer for this objekt on SeoYeon 204Z, on a post that swaps
- **THEN** "You give 0" is pressed, and the other tab reads "You get 1"

#### Scenario: Coming back
- **WHEN** the sender scrolls You get to its 40th row, chooses You give, then You get
- **THEN** You get shows its 40th row again, and focus is on the tab

### Requirement: Where focus and the page go
Choosing a tab, a filter, Sort, List or a tile SHALL leave focus on it. When a filter, a search, Sort, List or Offer on changes a list whose start is above the window, the page SHALL go to that start. Taking a card out of Your offer SHALL move focus to the card in its place, else the one before it, else the side's heading. No control in focus SHALL sit under the bar, the tabs or the site's header.

#### Scenario: A filter far down
- **WHEN** the sender is at row 40 of You get and picks ARTMS under Filters
- **THEN** the page shows the first ARTMS row under You get's search field, and focus stays in Filters

#### Scenario: Last card removed
- **WHEN** the sender removes You give's only card with the keyboard
- **THEN** focus is on the You give heading in Your offer

#### Scenario: Tab through tiles
- **WHEN** a keyboard user moves down You give at 390 px
- **THEN** each tile in focus is whole above the bar

### Requirement: Past the tiles with a keyboard
Each picker SHALL start with a button that shows only in focus, "Skip to your offer". It SHALL move focus to Your offer from `lg` up, and to the bar's Your offer button below. Each picker SHALL have a heading that names its side.

#### Scenario: Two thousand tiles
- **WHEN** a keyboard user reaches You get's picker over a list of 2,133 entries and presses "Skip to your offer"
- **THEN** focus is on Your offer's heading, with none of the tiles passed one by one

### Requirement: Picks without a tile
A pick SHALL stay in the offer whatever its picker shows: under a filter, a search, List or Hide not transferable, after Offer on changes, and when no tile stands for it any more. Your offer SHALL always hold it and be where it can be taken out.

#### Scenario: Filtered out
- **WHEN** the sender picks SeoYeon 204Z #88 and then narrows You give to ARTMS
- **THEN** no tile shows #88, You give still counts it, and Your offer lets the sender remove it

#### Scenario: Gone since
- **WHEN** the sender counters an offer that held Kotone 309Z, which rin.trades has traded away
- **THEN** You get's picker has no tile for it, and Your offer shows it outlined with its reason

### Requirement: A long side in Your offer
A side with more than 8 cards SHALL show the first 8, then every other card that can't be sent or carries a warning, and "Show all {count} of {side}", which shows the rest in place. A side SHALL stay unfolded until the page is left.

#### Scenario: Thirty picks
- **WHEN** You get holds 30 picks and the 21st is in a trade in progress
- **THEN** Your offer shows 8 cards, the 21st with its reason, and "Show all 30 of You get"

### Requirement: Clear a side
A side that holds two objekts or more SHALL offer Clear in Your offer, which takes them all out at once without asking. Undo SHALL then stand in its place and put them back, until that side changes again. Clear SHALL not touch the other side, the money or the note.

#### Scenario: Clear and undo
- **WHEN** You give holds 12 picks and the sender presses Clear, then Undo
- **THEN** the 12 go, with focus on Undo, and then all 12 are back with their counts and focus on Clear

#### Scenario: Something else picked
- **WHEN** the sender presses Clear and then picks one tile
- **THEN** Undo goes

### Requirement: A counter or a fix opens on the offer
Below `lg`, a counter and a fix SHALL open with Your offer shown. There, and whenever Your offer is open below `lg`, each side that has a picker SHALL offer "Change what you get" or "Change what you give", which closes it and shows that tab. From `lg` up the pickers stand beside the picks, so neither button shows.

#### Scenario: Counter on a phone
- **WHEN** the user counters rin.trades's offer of 3 objekts for 2 at 390 px
- **THEN** the page opens on Your offer with those picks, and focus is on its title

#### Scenario: Change a side
- **WHEN** the user presses "Change what you give"
- **THEN** Your offer closes, the You give tab is pressed, and the objekts they give show as picked

### Requirement: The post's ratio in words
While Offer on names a have post with a ratio, the builder SHALL say it right under Offer on, from the sender's view: at 1 for T, "Give at least T for each 1 you get"; at G for T, "Give at least T for any G you get". It SHALL not change with the picks. It SHALL not show in a counter, which is not held to it, nor on a post with no ratio, a Sell or Buy post, or no post.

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
When an offer is refused or can't be sent, focus SHALL be on Send again once it can be pressed, unless the sender moved it meanwhile. The reason SHALL be read out, and on screen beside Send at every width.

#### Scenario: Refused
- **WHEN** a keyboard user presses Send offer and the server refuses it over one objekt
- **THEN** the reason is read out and shows above Send, and focus is on Send

#### Scenario: Moved meanwhile
- **WHEN** the sender moved to the note while the offer was being sent
- **THEN** focus stays in the note

#### Scenario: On a phone
- **WHEN** the refusal comes at 390 px with Your offer closed
- **THEN** the reason shows in the bar, and that objekt is outlined in Your offer

### Requirement: Only extras in You give
You give's picker SHALL offer an **Only extras** switch after Hide not transferable. While it is on, the picker SHALL leave out every collection that is not an extra (see `web-trade-browse` What counts as an extra) before it pages, in every part of the list, on top of the filters, List and Hide not transferable. You get's picker SHALL offer no such switch, nor SHALL You give for a sender with no linked profile.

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
- **WHEN** rin.trades wants JiWoo 107Z only as RS, the sender holds one Original and one RS of it, and the switch is on
- **THEN** the JiWoo 107Z tile under "They want" stands for the RS copy alone, and the Original has its tile in the part below

#### Scenario: Narrowed to one list
- **WHEN** the sender picks "spares" under List, "spares" holds one of their two YooYeon 310Z, and the switch is on
- **THEN** the YooYeon 310Z tile shows, and stands for the copy on "spares" alone

### Requirement: What Only extras keeps
A pick of a collection Only extras leaves out, made before or outside the picker, SHALL stay in You give. The matches and near matches the builder adds SHALL not follow it. A tile SHALL stand for the same copies as with the switch off, and Select all SHALL check all of them that can be offered. The switch never changes what may be sent.

#### Scenario: A hidden pick stays
- **WHEN** the sender has picked Mayu 210Z #212, their only one, turns the switch on
- **THEN** no tile shows #212, and Your offer still holds it with no mark

#### Scenario: Select all
- **WHEN** the switch is on, and the sender chooses "Select all" for HeeJin 101Z, of which they hold three
- **THEN** all three are checked

### Requirement: Empty You give under Only extras
When Only extras is on and You give's picker has nothing to show, whatever else is set, the picker SHALL read "No extras to show", say that an extra is a collection held two or more times that can be transferred, over all linked profiles, and offer Turn off, which turns only this switch off.

#### Scenario: Wanted, but only one held
- **WHEN** Offer on reads the closed post "doubles", the sender holds one copy each of the collections "hunting" wants, and turns Only extras on
- **THEN** the picker reads "No extras to show" with Turn off, and Turn off shows those collections again

#### Scenario: Nothing wanted held
- **WHEN** the sender holds nothing on "hunting", "doubles" is closed, and the sender turns Only extras off from the empty picker
- **THEN** the picker says "You hold nothing on the want list of doubles", as without the switch

### Requirement: Only extras starts off
Only extras SHALL be off each time the offer page opens, whatever it was before, and SHALL stay as set while the page is open, so it never hides an only copy the partner wants without the sender having asked for it.

#### Scenario: Opened again
- **WHEN** the sender turns the switch on, sends the offer and opens the offer page again
- **THEN** the switch is off

#### Scenario: Next offer
- **WHEN** the sender turns the switch on in an offer to rin.trades, sends it, and later opens the offer page for mia, who wants a Mayu 210Z of which the sender holds one
- **THEN** the switch is off and Mayu 210Z shows

## MODIFIED Requirements

### Requirement: Picks in the builder
Your offer SHALL show each side's picks as small cards, four a row, each with its art, collection code and serial (or its any-copy count) and a remove button named for the objekt. A pick's warnings SHALL show with its card. Each copy picked by serial SHALL keep a card of its own. A collection's cards SHALL sit together, its any-copy card first, then its serials in ascending order, the collections in the order they joined the side. A long side folds (see A long side in Your offer).

#### Scenario: Serials picked in one dialog
- **WHEN** the sender checks SeoYeon 204Z #904 and #537 in the serial dialog and confirms
- **THEN** You get shows two cards side by side, SeoYeon 204Z #537 then #904, each with its own remove button, and the side counts 2

#### Scenario: Any card first
- **WHEN** You get holds SooMin 204Z #1077 and then two copies of SooMin 204Z in any serial
- **THEN** the SooMin 204Z card marked "×2" comes first, then #1077

#### Scenario: Large offer
- **WHEN** the sender holds 24 picks under You give and 31 under You get
- **THEN** each side shows its first 8 cards and a button for all of them, and Send stays on screen

#### Scenario: Remove one
- **WHEN** the sender chooses the remove button on SeoAh 203Z #722
- **THEN** that pick leaves the side, and the side's count drops by one

#### Scenario: Several copies
- **WHEN** You get holds 3 copies of Lynn 301A in any serial
- **THEN** one card shows Lynn 301A marked "×3"

### Requirement: Reading the matches
While the read runs, the builder SHALL show its title, a status line reading "Adding your matches…", placeholders for the pickers and for Your offer, and no send hint or Send. The status line SHALL stay in one place from the first frame to the close, then say what was added or that the read failed. Focus SHALL start on the page's title.

#### Scenario: Loading
- **WHEN** the builder is reading the matches
- **THEN** it shows its title, the status line "Adding your matches…", placeholders for the pickers and for Your offer, with no "Add at least one objekt to either side." hint and no Send, and focus is on the page's title

#### Scenario: One status line throughout
- **WHEN** the read ends and the pickers appear
- **THEN** "Adding your matches…" is replaced in the same status line by what was added, and no second status line or alert appears

### Requirement: Offer page layout
From `lg` up, the page SHALL hold a narrow column at the start edge beside the two pickers. The column holds the title, Offer on, what the post asks and says, and Your offer. The status line about matches SHALL run across the pickers' width, over You get and You give side by side. The whole page SHALL scroll, both lists with it, while the column and each picker's heading, search field and Filters button stay in view. Back to <name> SHALL lead the page.

#### Scenario: Desktop
- **WHEN** the sender opens rin.trades's offer page at 1440 px with 20 matches from "doubles" added under You get
- **THEN** the column shows the title, Offer on and Your offer with the first picks and Send, the line "Added from doubles: 20 you get" spans the pickers, and You get and You give sit side by side under it

#### Scenario: Scrolled
- **WHEN** You get lists 2,133 entries, You give 20, and the sender scrolls far down You get
- **THEN** the column and both search fields stay in view, and typing in You give's search field brings the page to the start of that list

#### Scenario: Buying on desktop
- **WHEN** the sender buys two priced objekts from "spares" at 1440 px, then adds an objekt under You give
- **THEN** the money stays between the picks and the note in the column, first as "You pay" with the asking total inside it, then as Add a money top-up

#### Scenario: Picker
- **WHEN** the page has loaded at 1440 px
- **THEN** both pickers stand beside the column with their first tiles, and picking from either opens no sheet

#### Scenario: Between phone and desktop
- **WHEN** the page is open at 820 px
- **THEN** it is laid out as on a phone, with as many tiles a row as fit

### Requirement: Offer page on a phone
Below `lg`, the page SHALL stack the title, Offer on, what the post asks and says, the status line, the two tabs and the pressed one's picker, with the bar at the foot (see The bar at the foot of a phone). The serial dialog SHALL take the full screen. The page SHALL not scroll sideways.

#### Scenario: Phone
- **WHEN** the sender opens the offer page at 390 px
- **THEN** You get's list shows under the two tabs, four tiles a row or fewer as they fit, and Send sits in the bar

#### Scenario: Serial dialog on a phone
- **WHEN** the sender opens HeeJin 101Z's serial dialog at 390 px
- **THEN** it covers the whole screen, its description is read to assistive technology only, Select all and Clear stay under the header while the rows scroll, each row is at least 44 px tall, and the footer is one row: the picked count, Cancel and the confirm button

#### Scenario: Buying on a phone
- **WHEN** the sender buys from "spares" at 390 px
- **THEN** "You pay" directly follows You get's picks in Your offer, with the asking total inside it, and the bar's button shows the amount

### Requirement: Choosing the post
A **Buy post** is a want list of the partner's on Trade, with at least one entry, that leads its own post: no have or sale list is paired with it.

When the partner has a have or sale list on Trade (One post per offer), the builder's header SHALL hold an **Offer on** choice: each of those lists, then each of their Buy posts, each by its tags, label and name (see Tags of the post an offer is on), the name being the post's own when it has one, else its list's, with no "No post". A counter SHALL offer no Buy post. With exactly one choice it SHALL instead read the line "Offer on {post}", with no choice. Where it opens is in Where Offer on opens. You get's picker SHALL show only that post. A pick from another list SHALL be one that can't be sent, "Not on {post}".

While Offer on names a Buy post, the offer asks for nothing: You get SHALL have no picker, and a line at the top of the builder SHALL say why. Only a Buy post open to buying only SHALL be called one on screen: "{post} is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on." On one open to swaps only the line SHALL say "{post} lists only what {name} wants. To ask for their objekts, change Offer on."; on one open to swaps or buying, "{post} lists only what {name} wants, and they can also pay. To ask for their objekts, change Offer on." Every You get pick is then one that can't be sent, "Not on {post}". The offer may give objekts and a top-up, and is sent naming the Buy post.

When the partner has no have or sale list on Trade, the header SHALL have no Offer on choice. When the builder started from one of their Buy posts (its Make offer, its matches, or a row whose lead post it is), it SHALL read the line "Offer on {Buy post}"; You get asks for nothing, since they list nothing to ask for. When that Buy post is open to swaps, the line that says so SHALL also say to message them first to swap.

#### Scenario: From a post
- **WHEN** the sender chooses Make offer on rin.trades's post "doubles"
- **THEN** Offer on reads "doubles", and You get's picker shows only the entries of "doubles", with no List choice

#### Scenario: From a Market listing
- **WHEN** the sender chooses Make offer on rin.trades's Market listing from the sale list "spares"
- **THEN** Offer on reads "spares"

#### Scenario: From chat
- **WHEN** the sender opens the builder from their conversation with rin.trades, whose lists on Trade are "doubles" then "spares"
- **THEN** Offer on reads "doubles" and offers "doubles" and "spares" only, with no "No post"

#### Scenario: One post
- **WHEN** rin.trades's only have or sale list on Trade is "doubles", and rin.trades has no Buy post
- **THEN** the header reads "Offer on doubles" as a line, with no choice to open, and You get's picker shows its entries

#### Scenario: One have post and one Buy post
- **WHEN** rin.trades has the have list "doubles", paired with the want list "wishlist", and the Buy post "looking for", open to buying only, on Trade, and the sender opens the builder from their conversation with rin.trades
- **THEN** Offer on reads "doubles" and offers "doubles", then "looking for" with the WTB tag; "wishlist" is not offered

#### Scenario: Choosing a Buy post
- **WHEN** You get holds nothing and the sender changes Offer on to "looking for", tagged WTB and not WTT
- **THEN** You get has no picker, the line at the top reads "looking for is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on.", and an offer giving HyeRin 301Z #1203 for a top-up is sent on "looking for"

#### Scenario: Choosing a Buy post open to swaps only
- **WHEN** the sender changes Offer on to "looking for", tagged WTT and not WTB
- **THEN** the line at the top reads "looking for lists only what rin.trades wants. To ask for their objekts, change Offer on.", and says nothing about a Buy post or paying

#### Scenario: Choosing a Buy post open to swaps or buying
- **WHEN** the sender changes Offer on to "looking for", tagged WTT and WTB
- **THEN** the line at the top reads "looking for lists only what rin.trades wants, and they can also pay. To ask for their objekts, change Offer on."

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
- **THEN** the header reads "Offer on looking for" as a line, You get has no picker, the line at the top says that rin.trades has nothing on Trade to ask for, and an offer giving objekts or a top-up is sent on "looking for"

#### Scenario: Partner whose only post is a want post that swaps
- **WHEN** rin.trades has no have or sale list on Trade and the want post "looking for", open to swaps only, and the sender chooses Make offer on it
- **THEN** the line at the top reads "rin.trades has nothing on Trade to ask for. To swap, message them first. You can still offer objekts or a top-up."

#### Scenario: A post with a name
- **WHEN** rin.trades's posts are "RS trade" `#P-008`, made in the composer, and the have list "doubles", with no name of its own
- **THEN** Offer on offers `#P-008` RS trade and doubles, and reads "RS trade" with its tags when closed

### Requirement: Builder for a want-only recipient
The rule filters the offer while the post that holds it is closed (holds no "Open to other offers"), or, for an offer on no post, while any of the partner's posts on Trade is closed (see Recipients who take only what they want). When the rule filters the offer, You give's picker SHALL show only what they want from the first frame, and a line at the top of the builder SHALL say what it keeps to. It keeps to the want list the rule holds the offer to, and the line names the want list of {list}: the post under Offer on, a Buy post included, or, for a partner with no have or sale list on Trade, the Buy post the builder started from. Where the offer is on no post, it keeps to the want lists of their closed posts on Trade, and the line says their want lists. Where the rule holds the offer to a closed post without a want list, You give SHALL have no picker and the line SHALL say that {name} takes no objekts on {post} and a top-up can be offered instead. The line and You give's picker SHALL follow the first ask added under You get, the last one removed, and Offer on when it changes. Offer on itself SHALL keep choosing where You get's asks come from.

Each give that is not on the Want of the post the offer is on SHALL carry the mark "Not on their Want", from the first frame it is known, whether or not the post is open:
- on an open post, as a warning: the offer can still be sent, and the line says they are open to other offers but may decline;
- on a closed post, as a refusal: Send SHALL stay disabled until the give is removed or Offer on changes, as the server refuses it as not wanted, and You give's banner counts it.

On a post without a want list, every give is not on its Want. An offer on no post SHALL mark as refused each give off the want lists of the partner's closed posts, and SHALL mark nothing when every post is open. A give the recipient asked for in the countered offer SHALL carry no mark, warning or refusal, since every case exempts it. A give the server refuses as not wanted at Send SHALL carry the refusal mark too.

#### Scenario: Switch locked on
- **WHEN** the sender opens the builder for rin.trades, whose post "doubles", paired with the want list "hunting", is closed
- **THEN** with Offer on "doubles", the line reads that rin.trades only takes objekts on the want list of doubles, and the picker shows only collections on "hunting"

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
- **THEN** You give has no picker, and the line reads that extras has no want list, so rin.trades takes no objekts on it, and a top-up can be offered

#### Scenario: Post without a want list, nothing asked
- **WHEN** Offer on reads "extras", posted alone and closed, and You get holds nothing
- **THEN** You give has no picker, and the line reads that extras has no want list, so rin.trades takes no objekts on it: a top-up can still be offered

#### Scenario: Gives already on the side
- **WHEN** You give holds picks and the sender changes Offer on to the closed "extras"
- **THEN** each pick is marked "Not on their Want" as refused, You give's banner counts them, and Send is disabled until they are removed or Offer on changes back

#### Scenario: Warning on an open post
- **WHEN** rin.trades's "doubles", paired with "hunting", is open, and the sender gives SeoYeon 204Z #88, on "hunting", and HyeRin 301Z #1203, which is not
- **THEN** #1203 is marked "Not on their Want" as a warning, #88 has no mark, and Send stays enabled; the offer is sent

#### Scenario: Warning on an open post without a want list
- **WHEN** rin.trades's "extras", posted alone, is open, and the sender gives HyeRin 301Z #1203
- **THEN** You give's picker has no "They want" part, #1203 is marked "Not on their Want" as a warning, and Send stays enabled

#### Scenario: Counter asking for nothing new
- **WHEN** the sender counters rin.trades's offer, keeping under You get only objekts rin.trades offered
- **THEN** the line reads that rin.trades only takes objekts on their want lists, and the picker shows collections on the want list of any of their closed posts, whatever Offer on reads

#### Scenario: Counter when every post is open
- **WHEN** the sender counters as above, and every post of rin.trades's is open
- **THEN** the picker shows collections on any of rin.trades's want lists on Trade first and the sender's other objekts below, and no give carries "Not on their Want"

#### Scenario: Counter keeps a give they asked for
- **WHEN** rin.trades, with every post closed, offered to take the user's JiWoo 108Z #88, which is on none of rin.trades's want lists, and the user counters, still giving #88
- **THEN** #88 carries no "Not on their Want" mark, and Send stays enabled

#### Scenario: Partner with no posts
- **WHEN** rin.trades has no have or sale list on Trade, and the Buy posts "hunting" and "wishlist" on Trade, both closed, and the builder names no post
- **THEN** the line reads that rin.trades only takes objekts on their want lists, and the picker shows collections on "hunting" or "wishlist"

#### Scenario: Partner with no posts, from their Buy post
- **WHEN** rin.trades, as above, and the sender chooses Make offer on "hunting"
- **THEN** the line names the want list of hunting and the picker shows only collections on "hunting"

#### Scenario: Refused on send
- **WHEN** rin.trades removes a collection from "hunting" after the sender picked it, and the sender chooses Send
- **THEN** the server refuses it as not wanted, and that pick is marked "Not on their Want" as refused and counted in You give's banner

#### Scenario: Setting off
- **WHEN** the sender opens the builder for rin.trades with Offer on "doubles", which is open, while "spares" is closed
- **THEN** You give's picker shows what "hunting" wants first and everything else below; changing Offer on to "spares" leaves only what "wishlist" wants, and changing back brings both parts of "doubles" back

### Requirement: Copies grouped by collection in the pickers
Each picker (You give, and You get over lists) SHALL show one tile per collection, standing for every copy of it the picker shows. A collection with exactly one copy shown by serial and none reached only in any serial SHALL toggle that copy at once. One whose copies are all in any serial SHALL pick one copy and show the count under it. Any other SHALL open the serial dialog over the page.

#### Scenario: Several copies
- **WHEN** rin.trades's have list "doubles" shows serials and lists twelve HeeJin 101Z, and the sender opens You get's picker
- **THEN** HeeJin 101Z is one tile reading "Choose from 12 serials", and choosing it opens its serial dialog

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

### Requirement: Confirming or leaving the serial dialog
The serial dialog's footer SHALL read "{picked} of {count} picked" and "{count} of 200 on this side", with Cancel and a confirm button reading "Pick 1 copy" or "Pick {count} copies"; with nothing picked, "Remove all" when the collection had picks, else a disabled "Pick copies". Confirming SHALL set the side's picks of the copies the dialog shows, at once. Enter SHALL never confirm: Space checks a row.

#### Scenario: Confirm
- **WHEN** the sender checks SeoYeon 204Z #537 and #812 and chooses "Pick 2 copies"
- **THEN** the dialog closes, focus is on the SeoYeon 204Z tile, which reads "2 of 5 picked", and You get in Your offer holds the two

#### Scenario: Remove all
- **WHEN** the sender opens the dialog with #537 and #904 picked, unchecks both, and chooses "Remove all"
- **THEN** SeoYeon 204Z has no picks, and its tile reads "Choose from 5 serials"

#### Scenario: Dismissed
- **WHEN** the sender checks #812 and then presses Escape, chooses Cancel or Close, or clicks outside the dialog
- **THEN** the dialog closes without #812, and focus is on the tile that opened it

#### Scenario: Escape with the dialog open
- **WHEN** the serial dialog is open and the sender presses Escape once
- **THEN** only the dialog closes, and the page stays

### Requirement: Sorting keeps collections whole
Sort SHALL order whole collections, each tile's copies in ascending serial order, and a page SHALL still end where a collection ends. Loading more SHALL continue in the chosen order, group by group in a grouped picker. "From your have lists" SHALL follow Collection No. when chosen, else keep its list order. Changing Sort SHALL show the first page again and keep every pick.

#### Scenario: Paging by collection number
- **WHEN** the sender holds one copy each of 260 collections and sorts You give's picker by "Collection No."
- **THEN** the first page holds the 200 collections that come first by number, and the next page holds the other 60, still by number

#### Scenario: Changing Sort keeps picks
- **WHEN** the sender has picked Mayu 210Z #212 and HeeJin 110Z #3 and changes Sort
- **THEN** the picker shows its first page in the new order, and both picks stay in Your offer and checked where their tiles show

### Requirement: What Hide not transferable keeps
Copies in a trade in progress, and copies in another of the sender's open offers, SHALL stay shown with their flags while the switch is on, as SHALL "Any serial" and its count in You get, which count only copies that can be sent. A pick of a copy the switch leaves out, made before or outside the picker, SHALL stay on its side, and confirming the serial dialog SHALL leave it. The switch never changes what may be sent.

#### Scenario: Reserved copies stay
- **WHEN** rin.trades lists YooYeon 310Z #44, #318, #702, #955 and #1460 on "spares", #318 is not transferable and #702 is in a trade in progress, and the sender turns the switch on in You get's picker
- **THEN** the tile reads "Choose from 3 serials" and "1 can't be offered", and the serial dialog lists #44, #702, #955 and #1460, with #702 reading "In a trade in progress"

#### Scenario: A hidden pick stays
- **WHEN** You give holds Kaede 301Z #9 from a counter, #9 is not transferable, and the sender opens You give's picker with the switch on
- **THEN** no tile shows #9, and Your offer still holds it, marked as one that can't be sent

### Requirement: Remembered picker view
Sort SHALL start on the default order and Hide not transferable SHALL start off. Once the user changes either one, this browser SHALL remember the choice. The choice SHALL apply at once in both pickers of the page, and in every later one for any partner, and it lasts after a reload. It is kept in the browser only and is not tied to the account. Where the browser stores nothing, the pickers SHALL still work, and a choice lasts until the page reloads.

#### Scenario: First open
- **WHEN** a sender who has never changed either control opens You give's picker
- **THEN** Sort reads "Newest received" and Hide not transferable is off

#### Scenario: Remembered across sides and reloads
- **WHEN** the sender turns the switch on and picks "Collection No." in You give's picker, with You get's picker over rin.trades's "doubles" beside it
- **THEN** the switch is on and Sort reads "Collection No." in both, and they stay so after the page reloads

#### Scenario: Default order on each side
- **WHEN** the sender picks "Newest received" again in You give's picker
- **THEN** Sort reads "List order" in You get's picker over lists

#### Scenario: Browser storage blocked
- **WHEN** the browser refuses site storage, and the sender turns the switch on
- **THEN** the picker hides the copies that are not transferable, and after a reload the switch is off again

### Requirement: Receive at in the offer builder
For a sender with two or more linked profiles, the offer builder SHALL show "Receive at" in Your offer, beside Sending as: a choice among their linked profiles, each by its nickname or, with none, its shortened address, starting on their default profile. The recipient SHALL not see the choice before accept, and accepting SHALL add no step.

#### Scenario: Two profiles
- **WHEN** rin, with rin.main (default) and rin.alt linked, opens the offer builder for binary.bin
- **THEN** Your offer reads "Receive at · rin.main", offering rin.main and rin.alt

#### Scenario: One profile
- **WHEN** a sender with one linked profile opens the offer builder
- **THEN** no Receive at shows

#### Scenario: Recipient sees no choice
- **WHEN** binary.bin opens rin's offer that chose rin.alt
- **THEN** the offer does not name rin.alt, and Accept opens no extra step

### Requirement: Wants added by hand come first
You give's first part SHALL be grouped while the want lists it keeps to hold both collections added by hand and collections wanted only through a rule. A grouped picker SHALL show the collections added by hand first, under the heading "Wanted by name", and the others below them, under "Wanted through a rule", both in the place of "They want". A heading with nothing under it SHALL not show.

#### Scenario: Named wants above a broad rule
- **WHEN** rin.trades's "hunting", the want list of the open post "doubles", holds five collections by hand and an any-FCO rule, the sender holds two of the five and 300 other FCO collections, and opens You give's picker on "doubles"
- **THEN** the two show first under "Wanted by name", and the FCO collections show below them under "Wanted through a rule"

#### Scenario: Nothing held by name
- **WHEN** the sender holds none of the five, and holds FCO collections the rule takes
- **THEN** the picker shows them under "Wanted through a rule", with no "Wanted by name" heading and no line that nothing is held

#### Scenario: A rule match is a valid give
- **WHEN** "doubles" is closed and the sender picks a collection under "Wanted through a rule"
- **THEN** it joins You give with no "Not on their Want" mark, and the offer can be sent

#### Scenario: Narrowed
- **WHEN** the sender picks a member, searches, picks one of their lists under List, or turns on Hide not transferable in a grouped picker
- **THEN** both groups keep only what is left, still in the same order

### Requirement: What counts as added by hand
A collection SHALL count as added by hand when any want list the first part keeps to holds it by hand, even if a rule on one of those lists takes it too. It SHALL then show under "Wanted by name" and never under "Wanted through a rule". A want list the first part does not keep to SHALL not count.

#### Scenario: By hand and through a rule
- **WHEN** "hunting" holds SeoYeon 101Z by hand, its any-FCO rule takes SeoYeon 101Z too, and the sender holds it
- **THEN** SeoYeon 101Z shows under "Wanted by name" and not under "Wanted through a rule"

#### Scenario: By hand on another post's want list
- **WHEN** rin.trades's "wishlist", the want list of "spares", holds HeeJin 101Z by hand, "hunting" wants it only through its rule, and Offer on reads "doubles"
- **THEN** HeeJin 101Z shows under "Wanted through a rule"

#### Scenario: Offer on no post
- **WHEN** a counter is on no post, so the first part keeps to every want list rin.trades has on Trade, and the sender opens You give's picker
- **THEN** HeeJin 101Z, by hand on "wishlist", shows under "Wanted by name"

### Requirement: From your have lists in a grouped picker
Under "They want", and under each heading of a grouped picker, the sender's have and sale list entries SHALL come before their other copies, with no heading of their own. Below that part, what is left of the sender's have and sale lists SHALL show under "From your have lists", before "Everything else you hold". No copy SHALL show twice.

#### Scenario: Rule matches on the sender's have list
- **WHEN** the sender's have list holds SeoYeon 204Z, which "hunting" holds by hand, 80 FCO collections only its rule takes, and 5 objekts nobody wants
- **THEN** SeoYeon 204Z leads "Wanted by name", the 80 lead "Wanted through a rule", and the 5 show under "From your have lists" below

#### Scenario: Nothing by name on the sender's have list
- **WHEN** everything on the sender's have list is wanted
- **THEN** no "From your have lists" heading shows, and "Everything else you hold" follows what they want

### Requirement: Sort and pages in a grouped picker
Sort SHALL order each group of You give's picker on its own. Loading more SHALL finish "Wanted by name" before "Wanted through a rule" starts, and all that they want before the sender's other objekts start. One page MAY hold the end of one group and the start of the next.

#### Scenario: Sorting a grouped picker
- **WHEN** "hunting" holds SeoYeon 204Z and JiWoo 207Z by hand and an any-FCO rule that takes HeeJin 101Z and Mayu 105Z, the sender holds all four, and sorts You give's picker by "Collection No."
- **THEN** "Wanted by name" reads SeoYeon 204Z, JiWoo 207Z, and "Wanted through a rule" below it reads HeeJin 101Z, Mayu 105Z

#### Scenario: Paging a grouped picker
- **WHEN** the sender holds one copy each of 150 collections "hunting" holds by hand and of 300 it wants only through a rule
- **THEN** the first page holds the 150 and the first 50 of the 300, later pages hold the other 250, and no collection shows in both groups

#### Scenario: The rest after what they want
- **WHEN** the sender holds 260 objekts "hunting" wants and 400 others, and scrolls down You give
- **THEN** all 260 show before the first of the 400, and none of the 260 shows again

### Requirement: Pickers that are not grouped
You give's picker SHALL show "They want" alone over its first part while the want lists it keeps to hold no collection by hand, and while they hold none that is wanted only through a rule. With no first part, it SHALL show "From your have lists", then "Everything else you hold", and no heading when the sender's have and sale lists hold nothing. You get's picker SHALL never be grouped.

#### Scenario: Want list of rules only
- **WHEN** "hunting" holds only an any-FCO rule, and the sender's have list and wallet hold FCO collections
- **THEN** the FCO collections show under "They want", those of the have list first, with neither group heading

#### Scenario: Want list without rules
- **WHEN** every collection on "hunting" was added by hand
- **THEN** what the sender holds of it shows under "They want", with neither group heading

#### Scenario: Switch turned off
- **WHEN** the sender looks below what "hunting" wants
- **THEN** their other objekts show under "From your have lists" and then "Everything else you hold", with neither group heading there

#### Scenario: No want list and no have list
- **WHEN** Offer on reads the open post "extras", posted alone, and the sender has no have or sale list
- **THEN** You give lists their objekts with no heading

### Requirement: What they ask for the picks
While Offer on names a have post and an objekt under You get carries a ratio, Your offer SHALL show one line under You get's picks: "These for {asked} of yours. You give {given}." {asked} SHALL be the sum of the picks' ratios, one with none counting as 1 unless the post has a ratio; {given} the number under You give. A pick that can't be sent SHALL not count. With one objekt it SHALL open "This one for {asked} of yours." It SHALL not show while the line above Send says what is missing.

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
While an offer that is held to the ratio gives too few, the page SHALL show directly above the line that says when the offer expires: "They ask for {asked} of yours. Add {missing} more, or pay a top-up." Send SHALL be off and described by that line to a screen reader. "pay a top-up" SHALL be a button that opens a top-up the sender pays, in Your offer, with focus on its amount. All of it SHALL follow the picks and the top-up.

#### Scenario: Two missing
- **WHEN** the post trades any 1 for 2 and the sender picks 3 and gives 4
- **THEN** no line shows under You get, the page reads "They ask for 6 of yours. Add 2 more, or pay a top-up." above Send, and Send is off

#### Scenario: Enough added
- **WHEN** the sender adds 2 objekts
- **THEN** the line above Send goes, and Send is on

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

#### Scenario: Top-up from the line
- **WHEN** the sender presses "pay a top-up" in the bar at 390 px
- **THEN** Your offer opens with a top-up set to be paid by the sender, and focus is in its amount

### Requirement: Picks that can't be sent
A pick that can't be sent (not on their lists, not on the Want of the offer's closed post, not on the offer's post, in a trade in progress, not transferable, more copies than are spare, or refused when sent) SHALL be outlined and name its reason under its card. Its side SHALL carry a banner counting such picks, with their reasons, and Remove them, which takes only those picks out. The line above Send SHALL say why it is disabled while any remain, with a button that brings that banner into view, opening Your offer first below `lg`. A give marked "Not on their Want" on an open post is a warning, not a pick that can't be sent (see Builder for a want-only recipient).

#### Scenario: Two blocked
- **WHEN** You get holds 31 picks, one no longer on the partner's lists and one in a trade in progress
- **THEN** both cards are outlined with their reasons, You get's banner reads that 2 can't be offered, and Send is disabled with the line above it saying why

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

#### Scenario: Found from the bar
- **WHEN** one pick can't be sent at 390 px and the sender presses "Remove the objekts" in the line above Send
- **THEN** Your offer opens with the banner in view and focus on Remove them

### Requirement: Sale prices in the builder
While Offer on names one of the partner's sale lists that has a currency, You get's picker and You get's picks SHALL show the price each objekt asks on that list, in the list's currency, as the post's "+N" sheet writes it (see `web-trade-browse`): the price; "QYOP"; "No price", muted; or, for a tile or pick standing for copies that ask different prices, the lowest and highest ("6,000 KRW–9,000 KRW"). In the picker, a collection's tile SHALL carry one price when every copy it stands for, any serial included, asks the same, else the range, and each row of the serial dialog, and its "Any serial" control, SHALL carry its own. A pick by serial SHALL show that copy's price, and an any-serial pick the price of the copies it can take. A pick that list does not list, such as a counter's kept objekt that is on none of its entries, SHALL show no price.

The price SHALL be the one on the list under Offer on, also when the partner lists the same copy at another price on another list, and whatever Market shows for it. Changing Offer on SHALL change the prices shown to that post's.

Nothing new SHALL show while Offer on names a have list or a Buy post, for a partner with no have or sale list on Trade, on a sale list with no currency, or anywhere under You give.

On a list that hides serials, a price SHALL be read and shown per collection only: nothing the builder reads or shows SHALL tie a price to one copy's objekt id or serial.

#### Scenario: Prices in the picker
- **WHEN** rin.trades's sale list "spares", in KRW, shows serials and lists SeoYeon 204Z #537 at 6,000 KRW and HyeRin 301Z #1203 as QYOP, and the sender looks at You get's picker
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

### Requirement: Hints on an empty side
On a post, an empty side of Your offer SHALL suggest leaving it empty only where the post's tags take such a deal (see Tags of the post an offer is on):
- You give, on WTS or a closed post with no want list: "Nothing yet. Leave it empty to buy with money alone."
- You get, on WTB: "Nothing yet. Leave it empty to sell or give."

Else it SHALL read "Nothing yet." On no post both longer lines stay. The hint SHALL not change what can be sent. In a fix, see A side a fix leaves empty.

#### Scenario: Swaps only
- **WHEN** the user opens an offer on a post tagged WTT alone, open to other offers
- **THEN** both sides read "Nothing yet."

#### Scenario: Sale post
- **WHEN** the user opens an offer on a post tagged WTS
- **THEN** You give suggests buying with money alone, and You get reads "Nothing yet."

#### Scenario: Swap post that would also pay
- **WHEN** the user opens an offer on a post tagged WTT and WTB
- **THEN** You get suggests selling or giving, and You give reads "Nothing yet."

#### Scenario: Another post chosen
- **WHEN** the user picks a WTS post in Offer on, after a WTT one, with both sides empty
- **THEN** You give changes to suggest buying with money alone

#### Scenario: No post
- **WHEN** the offer is on no post
- **THEN** both sides read as they do today, with their longer lines

### Requirement: Leaving the offer page
Back to <name>, and Cancel beside Send from `lg` up, SHALL return to the page the offer was started from, or to the partner's person page when there is none. Leaving by Back, Cancel, a link or the browser's back SHALL ask as Closing after matches were added says; a reload or closing the tab SHALL get the browser's own prompt under the same rule. Sending SHALL go to the conversation, and from a conversation return there.

#### Scenario: Back to chat
- **WHEN** the sender opens Make offer from their conversation with rin.trades and activates Back with nothing changed
- **THEN** the conversation opens again

#### Scenario: Link away with a draft
- **WHEN** the sender has added a note and activates the Trade tab in the header
- **THEN** they are asked to discard the draft, and staying keeps the page as it was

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

### Requirement: Empty picker under Hide not transferable
When the switch is on, Only extras is off and the picker is empty, and no search, facet or matching switch is set, the picker SHALL read "Nothing transferable to show" and offer Turn off, which turns the switch off. With any of those also set, it SHALL read "Nothing matches these filters". In You get over lists, "{name} hasn't listed anything to trade" SHALL still win over both.

#### Scenario: Everything left out
- **WHEN** every copy rin.trades lists on "doubles" is not transferable, the sender turns the switch on in You get's picker, and no filter is set
- **THEN** the picker reads "Nothing transferable to show" with Turn off, and choosing Turn off shows those copies again with "Not transferable"

#### Scenario: Left out with a filter set
- **WHEN** the switch is on, the sender picks ARTMS under Artist, and the only ARTMS copy they hold is not transferable
- **THEN** the picker reads "Nothing matches these filters"

### Requirement: Sort and the switch beside the filters
Reset SHALL leave Sort, Hide not transferable and Only extras as they are, as it leaves "Only what I want". The Filters button's count SHALL include Hide not transferable while it is on, and in You give Only extras while it is on, and SHALL never count Sort, which hides nothing.

#### Scenario: Counted on a phone
- **WHEN** the sender opens You give's picker at 390 px with the switch on, Sort on "Collection No." and nothing else set
- **THEN** the Filters button reads "Filters 1"

#### Scenario: Reset leaves the switch and Sort
- **WHEN** the switch is on, Sort reads "Collection No.", the sender has picked Season Atom01 and chooses Reset
- **THEN** Season is cleared, and the switch stays on and Sort stays on "Collection No."

#### Scenario: Only extras counted
- **WHEN** the sender opens You give's picker at 390 px, turns Only extras on, with nothing else set
- **THEN** the button reads "Filters 1"

## REMOVED Requirements

### Requirement: Offer builder
**Reason**: It described two Add pickers, "Only what they want", a phone footer with Done, and controls that this change moves into the page. The page itself stays.
**Migration**: See The offer builder's page, The pickers are in the page, A side that can't be used, Filters in a picker, The Filters button in the builder, How the pickers load, List in You give's picker, An empty picker says why, and What they want comes first in You give.

### Requirement: Only what they want follows the post
**Reason**: The switch is gone. You give shows what the post's want list wants first and everything else below it, so nothing has to be turned off to reach the rest, and a closed post shows the first part alone.
**Migration**: See What they want comes first in You give, Nothing held that they want, You give waits for the post, and Builder for a want-only recipient.
