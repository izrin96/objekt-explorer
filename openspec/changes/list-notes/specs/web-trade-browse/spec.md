# Spec Delta

## ADDED Requirements

### Requirement: Actions of the composer's objekt menu
Each action of an objekt's menu in the composer SHALL open the list page's own dialog, Remove asking first. Add to list… SHALL offer the lists the list page's does, a bound list's objekts also going to that profile's other bound lists. A save SHALL apply to the list at once and keep the composer's picks, also when the viewer leaves without posting. A refused save SHALL say why and keep the dialog open.

#### Scenario: Saved, then left
- **WHEN** the viewer sets a note from the menu, then leaves the composer without posting
- **THEN** the list has the note

#### Scenario: Refused
- **WHEN** the objekt was removed from the list in another tab, and the viewer saves a note for it
- **THEN** the dialog stays open, and the message says to refresh and try again

### Requirement: Notes in the composer
Set note SHALL be offered on a have or want side, in a thumbnail's menu and for the ticked objekts of All objekts, and open the list page's own dialog (see Set note in `web-lists`). On these sides the All objekts sheet SHALL show a note button under each card that has a note, outside the control that ticks it. The preview's thumbnails SHALL show no note.

#### Scenario: A post's own list
- **WHEN** the viewer's post `#P-007` has a Has of its own, which has no page, and the viewer sets the note of Lynn SCO #12 from its menu in the composer
- **THEN** the note is saved at once, the picks are as before, and focus is on that thumbnail

#### Scenario: Copied from a list
- **WHEN** the viewer copies "spares", where Lynn SCO #12 is noted "small dent", into Has
- **THEN** All objekts shows the note under #12, and Set note on it can change or remove it

#### Scenario: Reading a note while ticking
- **WHEN** the viewer opens the note under a card in All objekts
- **THEN** the card is not ticked

#### Scenario: A sale side
- **WHEN** the viewer opens the menu of an objekt on a sale side
- **THEN** it offers Set price, which holds the note, and no Set note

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
  - its tags, which say what it takes (see Help);
  - a WTT post with both lists: the HAVE strip and the WANT strip side by side, sharing the width equally, with a ⇄ mark between them;
  - a post with one side (WTS, WTB, or half a pair): that one strip across the width;
  - a side with no related objekt or no entries: the muted line Filters describes, under the other strip, with no ⇄ mark;
  - its lists' descriptions, empty sides' included, in one muted block set off by a rule at its start edge, under all its sides: each clipped to eight lines, keeping the owner's line breaks. A text both lists of a pair share SHALL show once. When two different descriptions show, each SHALL lead with its side's role label in its list type's colour. Under all the sides, never under one strip, so a description never pushes one strip's thumbnails below the other's.
  - a ⋯ menu (see Post menu) holding View post, which opens that post's page, and Copy link, which copies it (see `web-trade-person-pages`), both disabled, saying why, for a person with no linked Cosmo profile. View post SHALL be left out on that post's own page.
- **All lists**: the row SHALL show every post it holds.

**Strip**: a monospace role label in its list type's colour, then " · " and the list's name, truncated to one line, then the list's own count when above zero ("14 you want", "2 you have"), on an outlined chip (see Trade colours); under a narrowing filter the label reads as Filters says. The label SHALL link to the list page, carrying the list's name in its title; the list's description sits under the post's sides (see Posts). The count SHALL sit beside the link, not in it, and activating it SHALL open a popover, "Matched with your lists", naming each of the viewer's lists that count was taken against, with its type and a link to it: on a want list the viewer's have and sale lists, on a have or sale list the viewer's want lists, as Compare with narrows them. Under a want list, it SHALL also name each rule the match went through, "via rule" with the rule's label and how many collections, on Browse as on For you (see Matched through your rules). Under it, one line of thumbnails 2.5rem wide with no caption, ringed objekts first. A strip SHALL never wrap: it shows as many thumbnails as fit its width, and when some don't fit, the last place holds a "+N" tile counting the copies not shown. On a narrowed strip the "+N" tile SHALL count stacks not shown instead (see Filters).

**All of a list.** Activating a strip's "+N" tile SHALL open a sheet of that one list, never of the person's other posts, sliding in from the end side at every width: the viewport less 3rem below `sm`, up to 48rem from `sm` up. Its title is the list's name and its description the list's type. When the list has a description, the sheet SHALL show it in full above the objekts, scrolling with them. It SHALL list the list's objekts in columns that follow its width, one per 112 px and at least three, as the objekt pickers lay theirs out, copies of a collection stacked into one card with their count, those that match the viewer ringed as the strip rings them and first, then newest; a rule's objekts stay on its tile. When any match, two tabs SHALL lead it, "N you want" (on a want list "N you have") and "All N", counting collections, with the matching tab open first (but see Opening a sheet); otherwise it shows the list alone. Every collection of the list SHALL be reachable by scrolling, however many it holds: the objekts load in pages as the viewer nears the end of those shown, and nothing is left for the list page to show. On a sale side, each card SHALL show its price under its art, as the list page shows it: one price when every priced copy of its stack agrees, the lowest and highest ("RM 10–RM 15") when they differ, "QYOP" when no copy is priced and one is QYOP, and otherwise "No price", muted. A have or want side's cards SHALL show no price. On any side, a card whose copies carry notes SHALL offer them behind a note button under its art, beside the price where there is one, each distinct note once, newest first. The rings follow For you's Compare with, the owner's own list rings nothing, and a signed-out visitor sees no rings or tabs. Every rule of a want side SHALL lead the sheet as a RULE tile counting the whole list, whatever the feed's filters, since its objekt counts leave rules out. When the feed's filters or matching narrowed the strip, the sheet SHALL still show the whole list. The objekts SHALL load only when the sheet opens. Activating an objekt SHALL close the sheet and open the objekt view. The footer SHALL offer Open list, which goes to the list page, and Close. On a post not the viewer's own, it SHALL first offer Message about this post and Make offer on this post, for the same post and under the same rules as its ⋯ menu (see Message a post's owner and Where Make offer on one post shows), each closing the sheet before it opens anything. The footer SHALL wrap rather than scroll sideways.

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
- **WHEN** the viewer opens the "+N" of a have list where only JiWoo SCO has a note, "small dent"
- **THEN** its cards show no price, and only JiWoo SCO has a note button, reading "small dent"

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

#### Scenario: Note on a want
- **WHEN** a want list wants Kim Lip 201A 3 times with the note "any condition", and the viewer opens its "+N"
- **THEN** its one card shows 3 and a note button, which opens "any condition" once

### Requirement: Objekt menu in the composer
Each objekt thumbnail of a picked side of the preview SHALL open a menu of the list page's entry actions for that objekt: Add to list… on every side, Set price on a sale list with a currency, Set ratio on a side that swaps, Set count on Wants (see `web-lists` Set count), Set note on a have or want side, and Remove from list on every side. Each opens and saves as Actions of the composer's objekt menu says.

#### Scenario: Remove while posting
- **WHEN** the viewer picks Swap with have list "spares" holding Lynn SCO #12 and Lynn SCO #30, opens the menu of Lynn SCO #12, chooses Remove from list and confirms
- **THEN** Lynn SCO #12 leaves "spares" and the Has side, Swap and both lists are as before, and focus is on Lynn SCO #30

#### Scenario: Price a sale objekt
- **WHEN** the viewer picks Sell with sale list "binary sale" in MYR, opens the menu of Lynn SCO #12, chooses Set price, enters 5 and saves
- **THEN** Lynn SCO #12 on "binary sale" is priced MYR 5, the picks are as before, and Set price on it opens with 5

#### Scenario: What each side offers
- **WHEN** the viewer opens the menu of an objekt on a sale list, on a Swap post's have list, and on a Buy post's want list
- **THEN** the sale objekt offers Add to list…, Set price and Remove from list, the have objekt Add to list…, Set ratio, Set note and Remove from list, and the Buy want objekt Add to list…, Set count, Set note and Remove from list

#### Scenario: From the "+N" sheet
- **WHEN** "spares" holds 30 objekts, the viewer opens "+8", and taps Lynn SCO #30 in the sheet
- **THEN** no menu opens, and Lynn SCO #30 is ticked (see Select several objekts in the composer)

#### Scenario: Post already on Trade
- **WHEN** the viewer edits their Sell post of "binary sale" and removes Lynn SCO #12 from it in the composer, then leaves without saving the post
- **THEN** Lynn SCO #12 is gone from "binary sale" and from the live post at once, as with Add objekts

#### Scenario: Want several copies
- **WHEN** the viewer opens the menu of Kim Lip 201A on Wants, chooses Set count, enters 3 and saves
- **THEN** its thumbnail shows 3, the picks are as before, and focus is on that thumbnail

### Requirement: Select several objekts in the composer
Each picked side with at least one objekt SHALL offer Select by its list's name, opening the same All objekts sheet as "+N", whatever the side holds. In that sheet a tap on a card SHALL tick or untick it; no card opens a menu, and there is no select mode to enter or leave. Ticks SHALL stay within one sheet, so they never hold objekts of two lists, and SHALL clear when it closes. An objekt that leaves the list SHALL leave the ticks; other saves SHALL keep them.

#### Scenario: Select on a short list
- **WHEN** have list "spares" holds 5 objekts, so its side has no "+N", and the viewer chooses Select by "spares"
- **THEN** the All objekts sheet of "spares" opens with its 5 objekts, none ticked

#### Scenario: Remove several at once
- **WHEN** the viewer picks Swap with have list "spares" holding 5 objekts, chooses Select by "spares", ticks 3 of them, chooses Remove 3 and confirms
- **THEN** those 3 leave "spares", the sheet shows the other 2 with none ticked, and the picks are as before

#### Scenario: Price several sale objekts
- **WHEN** the viewer picks Sell with sale list "binary sale" in MYR, ticks 4 objekts in its sheet and sets their price to 5
- **THEN** all 4 are priced MYR 5 on "binary sale" and stay ticked

#### Scenario: What the bar offers
- **WHEN** the viewer ticks objekts on a Buy post's want list
- **THEN** the sheet offers Set count, Set note, Add to another list and Remove, and no Set price or Set ratio

#### Scenario: Closing clears the ticks
- **WHEN** the viewer ticks 2 objekts, closes the sheet and opens "+8" again
- **THEN** nothing is ticked

### Requirement: Focus after an objekt action
After a remove from a preview thumbnail's menu, focus SHALL move to the next thumbnail, else the side's Add objekts tile. Saving a price, ratio, want count or note, or cancelling a dialog, opened from that menu SHALL return focus to the thumbnail. In the All objekts sheet, closing an action's dialog SHALL return focus to the control that opened it: the column's button, the phone row's Remove, or the Change menu's button. After a remove there, focus SHALL go to the sheet's title.

#### Scenario: Remove the last objekt
- **WHEN** "spares" holds only Lynn SCO #30 and the viewer removes it from its menu
- **THEN** the Has side shows only the Add objekts tile, and focus is on it

#### Scenario: The next objekt moves up a row
- **WHEN** the preview shows 6 thumbnails a row and the viewer removes the last thumbnail of the first row from its menu
- **THEN** focus is on the thumbnail that moved up into that row

#### Scenario: Cancel
- **WHEN** the viewer chooses Remove from list on Lynn SCO #12 and cancels
- **THEN** "spares" is unchanged and focus is on the thumbnail of Lynn SCO #12

#### Scenario: Remove in the sheet
- **WHEN** the viewer ticks 2 objekts in the All objekts sheet, chooses Remove 2 and confirms
- **THEN** both leave "spares", and focus is on the sheet's title

#### Scenario: Price from the phone row
- **WHEN** at 390 px the viewer ticks 2 objekts of "binary sale", chooses Set price from Change and saves
- **THEN** focus is on the Change button

### Requirement: Ticked column in All objekts
From the `md` width, a 16rem column beside the grid SHALL hold Add objekts' Ticked tray, with Tick all beside Clear. Under the tray it SHALL offer Set ratio on a side that swaps, Set count on Wants, Set price on a sale list with a currency, Set note on a have or want side, Add to another list, and Remove with the count, in that order. Each SHALL be disabled while nothing is ticked, act on every ticked objekt, and open the list page's own dialog, saving at once and keeping the composer's picks.

#### Scenario: Column on a sale side
- **WHEN** the viewer opens All objekts of sale list "binary sale" in MYR at 1280 px and ticks 3 objekts
- **THEN** the column shows "Ticked 3" with the three, then Set price, Add to another list and "Remove 3", and no Set ratio or Set note

#### Scenario: Nothing ticked
- **WHEN** the viewer opens All objekts and ticks nothing
- **THEN** Clear and every action in the column are disabled, and the tray says "Tap cards to tick them."

#### Scenario: Untick from the tray
- **WHEN** the viewer has ticked three objekts and removes one from the tray
- **THEN** the tray and Remove show two, that objekt is unticked in the grid, and focus is on the next ticked objekt's untick control

### Requirement: All objekts on a phone
Below the `md` width, one row under the grid SHALL hold the ticked count, which opens the tray in a popover; a Change menu holding Set ratio, Set count, Set price, Set note and Add to another list as the side offers them; and Remove with the count, as the column's reads. Change and Remove SHALL be disabled while nothing is ticked. The row's controls SHALL keep their places as the count changes. The sheet's description SHALL be for screen readers only, as Add objekts' is.

#### Scenario: Phone
- **WHEN** at 390 px the viewer opens All objekts of have list "spares" and ticks 2 objekts
- **THEN** the row under the grid shows 2, Change and "Remove 2", and Change offers Set ratio, Set note and Add to another list
