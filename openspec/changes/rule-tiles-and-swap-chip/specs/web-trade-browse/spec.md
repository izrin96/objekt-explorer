# Spec Delta

## MODIFIED Requirements

### Requirement: Trade card
Each person in the feed SHALL be one row, a bordered card on the card surface, one row to a line at every width. A row holds:
- **Header**:
  - the avatar;
  - the name, headed as For you heads a partner (see `web-trade-for-you` Partner identity), linking to the profile, with the Discord and X badges the person chose to show, wrapping onto the next line when they don't fit. On Browse, the viewer's own row SHALL carry a muted "You" tag after the name;
  - the reputation line (see `web-verified-trades`), wrapping between its " · " segments rather than truncating, so its full text always shows;
  - for a signed-in viewer on another person's row, the header sentence, from the counts in Matches to the signed-in viewer, with A the "They have" count, B the "You have" count and M the mutual score. A chip, "You can swap M", when M is above zero, on the post M comes from (see Swap chip on its post); any other row has no chip. Under the reputation line, a muted line with "They have A you want" when A is above zero and "You have B they want" when B is above zero. With no count above zero the row SHALL show neither, so a row without them reads as no match. Each number SHALL be in monospace and stand out from the words, and the visible words SHALL be the accessible text;
  - on the reputation line, after it, muted: the number of the person's kept posts ("3 posts"), every post the row holds under the current filters, whether the row shows it or "Show N more" holds it back and when their newest post was last bumped, or last changed if that is later;
  - the ⋯ menu, holding View Trade page, which opens their person page, and Copy link, which copies it (see `web-trade-person-pages`), then Hide, Block and Report for a signed-in viewer who is not the person; a signed-out visitor's menu holds View Trade page and Copy link alone. View Trade page SHALL be left out on the person page itself. Both SHALL be disabled, saying why, for a person with no linked Cosmo profile. The name keeps linking to the profile.
- **Actions**: Message, then Make offer as the primary button, both for the row's lead post (see Message a post's owner and Make offer on a post). An account that doesn't take messages from the viewer shows "Not taking messages" in their place. For a person with no linked Cosmo profile, Make offer shows disabled with its reason. The viewer's own row has no Message or Make offer; on their person and post pages it carries the owner's actions instead (see `web-trade-person-pages` Owner's view).
- **Posts**, under the header: each of the person's kept posts, in this order: the post the mutual score comes from first; then posts with a list count above zero, most matched collections first; then the rest, newest bump first. The first post in this order is the row's lead post. Each post shows:
  - its tags, which say what it takes (see Tag help);
  - a WTT post with both lists: the HAVE strip and the WANT strip side by side, sharing the width equally, with a ⇄ mark between them;
  - a post with one side (WTS, WTB, or half a pair): that one strip across the width;
  - a side with no related objekt or no entries: the muted line Filters describes, under the other strip, with no ⇄ mark;
  - its lists' descriptions, empty sides' included, in one muted block set off by a rule at its start edge, under all its sides: each clipped to eight lines, keeping the owner's line breaks. A text both lists of a pair share SHALL show once. When two different descriptions show, each SHALL lead with its side's role label in its list type's colour. Under all the sides, never under one strip, so a description never pushes one strip's thumbnails below the other's.
  - a ⋯ menu (see Post menu) holding View post, which opens that post's page, and Copy link, which copies it (see `web-trade-person-pages`), both disabled, saying why, for a person with no linked Cosmo profile. View post SHALL be left out on that post's own page.
- **All lists**: the row SHALL show every post it holds.

**Strip**: a monospace role label in its list type's colour, then " · " and the list's name, truncated to one line, then the list's own count when above zero ("14 you want", "2 you have"), on an outlined chip (see Trade colours); under a narrowing filter the label reads as Filters says. The label SHALL link to the list page, carrying the list's name in its title; the list's description sits under the post's sides (see Posts). The count SHALL sit beside the link, not in it, and activating it SHALL open a popover, "Matched with your lists", naming each of the viewer's lists that count was taken against, with its type and a link to it: on a want list the viewer's have and sale lists, on a have or sale list the viewer's want lists, as Compare with narrows them. Under a want list, it SHALL also name each rule the match went through, "via rule" with the rule's label and how many collections, on Browse as on For you (see Matched through your rules). Under it, one line of thumbnails 2.5rem wide with no caption, ringed objekts first. A strip SHALL never wrap: it shows as many thumbnails as fit its width, and when some don't fit, the last place holds a "+N" tile counting the copies not shown. On a narrowed strip that shows its count chip, which counts collections, the "+N" tile SHALL count the collections not shown instead, as its sheet's All tab does, and "of N" all the collections the list wants or offers, those its rules want included, so the count is never above it.

**All of a list.** Activating a strip's "+N" tile SHALL open a sheet of that one list, never of the person's other posts, sliding in from the end side at every width: the viewport less 3rem below `sm`, up to 48rem from `sm` up. Its title is the list's name and its description the list's type. When the list has a description, the sheet SHALL show it in full above the objekts, scrolling with them. It SHALL list the list's objekts in columns that follow its width, one per 112 px and at least three, as the objekt pickers lay theirs out, copies of a collection stacked into one card with their count, those that match the viewer ringed as the strip rings them and first, then newest; a rule's objekts stay on its tile. When any match, two tabs SHALL lead it, "N you want" (on a want list "N you have") and "All N", counting collections, with the matching tab open first; otherwise it shows the list alone. Every collection of the list SHALL be reachable by scrolling, however many it holds: the objekts load in pages as the viewer nears the end of those shown, and nothing is left for the list page to show. On a sale side, each card SHALL show its price under its art, as the list page shows it: one price when every priced copy of its stack agrees, the lowest and highest ("RM 10–RM 15") when they differ, "QYOP" when no copy is priced and one is QYOP, and otherwise "No price", muted. A card whose copies carry notes SHALL offer them behind the note button beside its price, each distinct note once. A have or want side's cards SHALL show no price or note. The rings follow For you's Compare with, the owner's own list rings nothing, and a signed-out visitor sees no rings or tabs. A want side's rules SHALL lead the sheet as the strip's RULE tiles, since its objekt counts leave them out. When the feed's filters or matching narrowed the strip, the sheet SHALL still show the whole list of objekts and say that those aren't filtered; the RULE tiles keep the strip's counts, except as A match count shows once says. The objekts SHALL load only when the sheet opens. Activating an objekt SHALL close the sheet and open the objekt view. The footer SHALL offer Open list, which goes to the list page, and Close. On a post not the viewer's own, it SHALL first offer Message about this post and Make offer on this post, for the same post and under the same rules as its ⋯ menu (see Message a post's owner and Where Make offer on one post shows), each closing the sheet before it opens anything. The footer SHALL wrap rather than scroll sideways.

From `@3xl` of the feed's width, the actions SHALL sit at the header's end and the posts SHALL be indented to start under the name. Narrower, the row SHALL stack: the header, each strip at full width with the ⇄ mark turned to point down, then the actions in one row, Make offer filling the remaining width. The strips SHALL still not wrap, and the page SHALL not scroll sideways. Every row SHALL have the same layout whatever the number of objekts.

#### Scenario: Person with several posts
- **WHEN** nuppotoz has three listed want posts, "WISHLIST" with 3 collections the viewer has, "S24 WISHLIST" and "Atom01 leftovers" with none, at 1280 px
- **THEN** one row shows nuppotoz's header reading "You have 3 they want" and "3 posts", then the WISHLIST strip reading "3 you have", then S24 WISHLIST, then Atom01 leftovers

#### Scenario: Same partner on both tabs
- **WHEN** the viewer sees rin.trades's row on Browse and on For you, and rin.trades has 4 collections the viewer wants and wants 2 of the viewer's
- **THEN** both rows show the name, reputation line and ⋯ in the same order and read "You can swap 2"

#### Scenario: Chip without a mutual score
- **WHEN** a person has 3 collections the viewer wants and wants none of the viewer's
- **THEN** their row reads "They have 3 you want", and a screen reader announces the same words

#### Scenario: Chip for the other way
- **WHEN** a person wants 1 collection on the viewer's bound have lists and has nothing the viewer wants
- **THEN** their row reads "You have 1 they want"

#### Scenario: No match
- **WHEN** a signed-in viewer sees mira's row, whose lists match nothing of the viewer's
- **THEN** the header shows no match sentence, only the post count and time, and no strip shows a count

#### Scenario: Want-only WTT post
- **WHEN** a want list on its own is open to swaps only and on Trade
- **THEN** its post in the person's row shows the WTT tag with "Swaps only, not buying" beside it, and one WANT strip

#### Scenario: Pair has no note
- **WHEN** a WTT post holds a have list and its linked want list
- **THEN** its tag shows with no "Swaps only" note

#### Scenario: Hide from a post
- **WHEN** a signed-in viewer opens the ⋯ menu on rin.trades's row
- **THEN** it offers View Trade page, Copy link, Hide, Block and Report, and Copy link copies `/trade/@rin.trades`

#### Scenario: Copy a post's link from the row
- **WHEN** a visitor chooses Copy link in the ⋯ menu of rin.trades's post anchored on "spares"
- **THEN** `/trade/@rin.trades/<spares slug>` is copied

#### Scenario: Desktop grid
- **WHEN** the viewer opens `/trade` at 1280 px with 10 people loaded
- **THEN** the people sit in 10 rows, one each, and the feed keeps loading more as it scrolls

#### Scenario: Pair side by side
- **WHEN** a person's WTT post holds a have list and its linked want list, at 1280 px
- **THEN** the HAVE strip and the WANT strip sit side by side with ⇄ between them, their labels on one line, under the header

#### Scenario: One row at desktop width
- **WHEN** a post's have side holds 27 objekts and its HAVE strip has room for 6 thumbnails
- **THEN** the strip shows 5 thumbnails and a "+22" tile on one line

#### Scenario: Ringed first
- **WHEN** a have list's first entries match nothing, and its 10th and 12th entries are on the viewer's want lists
- **THEN** its strip shows those 2 ringed thumbnails first, then the rest

#### Scenario: Short side
- **WHEN** a post's want side holds 2 objekts
- **THEN** its WANT strip shows both thumbnails and no "+N" tile, and the strip is as tall as a full one

#### Scenario: Resize
- **WHEN** the viewer widens the window so a strip has room for 3 more thumbnails
- **THEN** the strip shows 3 more and the "+N" count drops by 3

#### Scenario: Which of my lists matched
- **WHEN** a person's HAVE strip reads "2 you want", matched through the viewer's want lists "binary hunt" and "store hunt"
- **THEN** activating "2 you want" opens a popover titled "Matched with your lists" naming both, each tagged Want and linking to its list

#### Scenario: See all of a list
- **WHEN** at 390 px a person's HAVE strip holds 24 collections, 14 of them on the viewer's want lists, and shows 4 thumbnails then "+20"
- **THEN** activating "+20" opens a sheet from the end side titled with that list's name, its objekts in three columns, with tabs "14 you want", open first and all 14 ringed, and "All 24"

#### Scenario: See all of a list on a desktop
- **WHEN** at 1280 px a person's HAVE strip holds 40 collections and shows "+34"
- **THEN** activating "+34" opens a sheet from the end side, 48rem wide, its objekts in six columns, and the feed stays in view beside it

#### Scenario: A very long list
- **WHEN** a person's SALE strip holds 2,834 collections and the viewer opens its "+N"
- **THEN** the sheet reads "All 2,834" or shows no tabs, more objekts load as the viewer scrolls, the last collection can be reached, and no line sends the viewer to the list page for the rest

#### Scenario: Sale prices in the sheet
- **WHEN** a sale list in ringgit holds Lynn SCO three times, priced RM 10, RM 15 and QYOP, JiWoo SCO once at RM 8 with the note "nego", and Kaede SCO once with no price
- **THEN** its sheet shows Lynn SCO as one card with its count 3 and "RM 10–RM 15", JiWoo SCO with "RM 8" and a note button reading "nego", and Kaede SCO with a muted "No price"

#### Scenario: Only QYOP
- **WHEN** every copy of a sale side's Lynn SCO is QYOP
- **THEN** its card in the sheet reads "QYOP"

#### Scenario: No price on a have side
- **WHEN** the viewer opens a have list's "+N"
- **THEN** its cards show no price and no note button

#### Scenario: Descriptions under a pair
- **WHEN** at 1280 px a WTT post's have list "spares" has the description "dm for proofs" and its want list "binary hunt" has a ten-line description
- **THEN** the HAVE and WANT strips' thumbnails start on the same line, and under both strips the post's note block reads "HAVE dm for proofs", then "WANT" with the first eight lines of the other; the "+N" sheet of "binary hunt" shows all ten lines

#### Scenario: Nothing matches
- **WHEN** the viewer opens a strip's "+N" on a list none of whose objekts match them
- **THEN** the sheet shows the list's objekts with no tabs and no rings

#### Scenario: WTS post
- **WHEN** a person's WTS post's sale list holds 19 objekts
- **THEN** one SALE strip runs across the width, its thumbnails showing only their art, with no price caption

#### Scenario: Phone width
- **WHEN** Browse is shown at 390 px
- **THEN** each row stacks its header, its strips at full width with ⇄ pointing down between a pair, and the actions with Make offer filling the row, each strip stays one line ending in "+N", and the page doesn't scroll sideways

#### Scenario: New account on a phone
- **WHEN** at 390 px a person has no completed and no unfinished trades
- **THEN** their reputation shows as a small muted "New" tag, with nothing cut off

#### Scenario: Established account on a phone
- **WHEN** at 390 px a person has 5 verified trades, 50% positive, since March 2025
- **THEN** their row's reputation reads "5 verified · 50%", without "since Mar 2025", and their profile still shows it

#### Scenario: Long line wraps on a phone
- **WHEN** at 390 px a person's header sentence and reputation don't fit one line
- **THEN** each wraps onto further lines between words, and nothing is cut off

#### Scenario: Own post on Browse
- **WHEN** the viewer's have list "spares" is on Trade and they open `/trade`
- **THEN** their row shows "You" after their name, no header sentence, and no Message or Make offer

#### Scenario: One list
- **WHEN** a person's only post is a WTS post holding sale list "duplicates"
- **THEN** its SALE label reads "SALE · duplicates", links to the "duplicates" list page, and the header reads "1 post"

#### Scenario: Two lists
- **WHEN** a WTT post holds have list "spares" and want list "binary hunt"
- **THEN** its HAVE label names and links to "spares", its WANT label names and links to "binary hunt", and the header counts them as one post

#### Scenario: Twitter in the sheet
- **WHEN** rin.trades shows both Discord and Twitter
- **THEN** their row's header shows both badges after the name, as their profile does

#### Scenario: One-way post on For you
- **WHEN** on For you a person has 3 collections the viewer wants on have list "spares" and wants none of the viewer's
- **THEN** the row reads "They have 3 you want", and the spares strip reads "3 you want" with those 3 ringed

#### Scenario: Mutual post on For you
- **WHEN** on For you a person has a mutual score of 2 with the viewer
- **THEN** the post the 2 come from is first, and its chip reads "You can swap 2" in the page's text colour

#### Scenario: View a person's Trade page
- **WHEN** a viewer on Browse chooses View Trade page in the ⋯ menu of rin.trades's row
- **THEN** `/trade/@rin.trades` opens, and activating rin.trades's name on the row still opens their profile

#### Scenario: No View Trade page on the person page
- **WHEN** a viewer opens the ⋯ menu of the row on `/trade/@rin.trades`
- **THEN** it offers Copy link and no View Trade page

#### Scenario: View a post's page
- **WHEN** a visitor chooses View post in the ⋯ menu of rin.trades's post anchored on "spares"
- **THEN** `/trade/@rin.trades/<spares slug>` opens

#### Scenario: Actions in the sheet
- **WHEN** a signed-in user opens "+20" on rin.trades's post "doubles" and activates Make offer on this post in the sheet's footer
- **THEN** the sheet closes and the builder opens as Make offer on this post on "doubles" opens it

#### Scenario: Message from the sheet
- **WHEN** a signed-in user activates Message about this post in the footer of the sheet of rin.trades's post "spares"
- **THEN** the sheet closes and the conversation with rin.trades opens with a post card for "spares"

#### Scenario: Own sheet
- **WHEN** the viewer opens "+N" on one of their own posts
- **THEN** the footer offers Open list and Close only

#### Scenario: Sheet footer on a phone
- **WHEN** at 390 px a signed-in user opens "+N" on another person's post
- **THEN** the footer's four controls wrap onto as many lines as they need, and the sheet doesn't scroll sideways

### Requirement: Trade colours
Trade rows on Browse and For you SHALL colour their type marks (see `web-lists` List type colours):
- post tags, list badges and strip role labels take their list type's colour;
- the "You can swap N" chip, a list's count chip and a rule's "N you have" take the page's text colour, as a matched card's ring does, the swap chip with the stronger edge;
- the numbers of the counts under the name stay neutral.

Rows, buttons, avatars and backgrounds SHALL stay neutral.

#### Scenario: A WTS post
- **WHEN** the viewer sees a person whose only post is a WTS post holding 3 collections on the viewer's want lists, and who wants none of the viewer's
- **THEN** the WTS tag and SALE label are rose, the header reads "They have 3 you want" with a neutral number and no chip, and the SALE strip's chip reads "3 you want"

#### Scenario: Mutual partner
- **WHEN** rin.trades's row reads "You can swap 2", with 14 collections on have list "spares" and 2 the viewer has on want list "binary hunt"
- **THEN** the "You can swap 2" chip and the count chips are in the page's text colour, the HAVE label is teal and the WANT label amber, and the chips read "14 you want" and "2 you have"

### Requirement: Rules on a post
A post whose want list holds rules SHALL show each rule in its Want strip as one tile, above the strip's thumbnails and as tall: a small stack of cards (see Cards in a rule's stack), then the rule's name with one muted line under it (see Name of a rule on a post). The tile SHALL have no box and no RULE badge. Its text SHALL wrap in full, never cut. Activating a tile the viewer has objekts for SHALL list them; any other tile SHALL not be a control.

#### Scenario: Rule tile
- **WHEN** jinsoul.blue's WTT post wants the rule CC366, any member, with 24 objekts, and the viewer's bound have list holds Lynn CC366 and Nien CC366
- **THEN** the Want strip starts with one tile reading "Any CC366" and "tripleS · 24 objekts", its front card ringed, beside the strip's "2 you have", and no card per member

#### Scenario: Only a rule
- **WHEN** a post's want list holds the rule SoHyun and Xinyu, any season, any class, and nothing else
- **THEN** its Want side shows that stack with "Any SoHyun or Xinyu" beside it, and the words "any season" and "any class" appear nowhere on the post

#### Scenario: Many members on a phone
- **WHEN** a rule names 8 members and the post is shown at 390 px
- **THEN** all 8 names are readable, wrapped beside the stack, and the page does not scroll sideways

### Requirement: Rule counts on a post
For a signed-in viewer, each rule tile SHALL, only when N is above zero, read (see A match count shows once) "N you have" in place of how many objekts the rule wants, and carry the match ring on its front card. N is the rule's objekts on the viewer's bound have lists, still owned, by the rules of Matches to the signed-in viewer. A tile whose N is zero SHALL show no such count and no ring. A rule's objekts SHALL count in the person's header sentence, the list's count and Can swap like objekts added by hand.

#### Scenario: Counted like objekts
- **WHEN** that post's want list also holds the 3rd edition rule, of which the viewer has 2, and Kotone CC302, which the viewer has, and jinsoul.blue has 4 the viewer wants
- **THEN** the row reads "You can swap 4 · They have 4 you want · You have 5 they want"

#### Scenario: Signed out
- **WHEN** a visitor without a session sees the post
- **THEN** the rule tiles show their names and how many objekts each rule wants, with no "you have" count and no ring

#### Scenario: Zero you have
- **WHEN** a signed-in viewer's bound have lists hold none of the objekts a rule tile covers
- **THEN** the tile shows its stack, name and how many objekts the rule wants, with no "0 you have" and no ring

## ADDED Requirements

### Requirement: Swap chip on its post
The "You can swap N" chip SHALL sit on the post the mutual score comes from, after its tags, name and number, on Browse, For you and the person page. When the row doesn't show that post, because a filter leaves it out or "Show N more" holds it back, the chip SHALL sit beside the person's name instead. It SHALL show once on a row, and its number SHALL NOT change with the filters.

#### Scenario: Two posts
- **WHEN** rin.trades has a WTS post with 14 collections the viewer wants, and a WTT post through which the two can swap 2
- **THEN** the WTT post is first with "You can swap 2" on it, the WTS post is under it with no such chip, and nothing sits beside rin.trades's name

#### Scenario: The row acts on that post
- **WHEN** the viewer activates Message on that row
- **THEN** the conversation opens with a post card for the WTT post, the row's lead post

#### Scenario: Filtered out
- **WHEN** the viewer filters to a member only rin.trades's other WTT post holds
- **THEN** that post shows with no chip, and "You can swap 2" sits beside the name

#### Scenario: Message when the post is filtered out
- **WHEN** a filter leaves the post the two can swap through out of rin.trades's row, and the viewer activates Message on the row
- **THEN** the post card is for the first post the row shows, its lead post, though "You can swap 2" sits beside the name

#### Scenario: Make offer when the post is filtered out
- **WHEN** the viewer activates Make offer on that row
- **THEN** the offer opens with the matches of the swap "You can swap 2" counts, on the post they come from

#### Scenario: Another post's page
- **WHEN** the viewer opens the page of rin.trades's WTS post
- **THEN** "You can swap 2" sits beside the name, and once "Show 1 more" is chosen it sits on the WTT post only

#### Scenario: On a phone
- **WHEN** at 390 px that post has two tags, a name and a number
- **THEN** the chip wraps to the next line whole, and the page does not scroll sideways

### Requirement: A match count shows once
When a rule tile's "N you have" is the same number as the list's own count on its strip, the tile SHALL keep how many objekts the rule wants instead. Its front card SHALL still carry the match ring, and choosing it SHALL still list the viewer's objekts. In the "+N" sheet, whose counts leave rules out, the tile SHALL read "N you have".

#### Scenario: One rule takes them all
- **WHEN** a want list holds one rule that wants 2,711 objekts, and its strip reads "9 you have", all through that rule
- **THEN** the tile reads "2,711 objekts" with its front card ringed, choosing it lists the 9, and "9 you have" shows once on the post

#### Scenario: Two rules share them
- **WHEN** a strip reads "9 you have", 7 through one rule and 2 through another
- **THEN** the tiles read "7 you have" and "2 you have"

### Requirement: Total of a list with rules
On a strip that shows its count chip and reads "of N", N SHALL count each collection once, whether it was added by hand, a rule wants it, or both.

#### Scenario: A rule and one objekt
- **WHEN** a want list holds one objekt added by hand and a rule that wants 2,711 others, and For you reads "9 you have" on it
- **THEN** the strip reads "of 2,712", not "of 1"

#### Scenario: A rule that covers the objekt
- **WHEN** the rule also wants the objekt added by hand, and 2,711 in all
- **THEN** the strip reads "of 2,711"

#### Scenario: No rules
- **WHEN** a have list holds 77 collections, one of which the viewer wants
- **THEN** its strip still reads "of 77"
