# Spec Delta

## ADDED Requirements

### Requirement: One ratio for a post
A Swap post SHALL be able to carry one ratio, two whole numbers from 1 to 99: any so many of the owner's objekts for so many of the other's, either way. The numbers SHALL stay as typed, never reduced. Only 1 and 1 SHALL be no ratio. Every objekt and rule on both sides SHALL follow it unless it has its own ratio (see `web-lists` Trade ratio) or is in a set. It SHALL change no match, count, ring or alert, and refuse no offer.

#### Scenario: Swap in fours
- **WHEN** the owner gives a post the ratio 4 for 4
- **THEN** the post shows "4:4", named "Any 4 for 4 of yours"

#### Scenario: Not reduced
- **WHEN** the owner gives a post the ratio 6 for 2
- **THEN** the post shows "6:2", named "Any 6 for 2 of yours"

#### Scenario: One for one
- **WHEN** the owner types 1 and 1 and saves
- **THEN** the post has no ratio and shows no badge

#### Scenario: A set beside it
- **WHEN** a post at any 3 for 1 holds a set of 4 that wants 6
- **THEN** the set still reads "Set of 4 · wants 6"

### Requirement: Ratio line in the composer
On a Swap post, with Has, Wants or both, the preview SHALL offer Add ratio above its sides. It SHALL open one line, "I give [1]" and "I get [1]", with two number fields and Remove ratio. The line SHALL be saved with Post or Save, never at once. An emptied field SHALL count as 1. A Sell or Buy post SHALL offer no line, since its deal is its price or the money it pays, also when it takes swaps.

#### Scenario: Most posts
- **WHEN** the viewer opens New post
- **THEN** one quiet Add ratio shows and no number field

#### Scenario: Add a ratio
- **WHEN** the viewer activates Add ratio, types 2 and 1, and posts
- **THEN** the post shows "2:1", named "Any 2 for 1 of yours" on Trade

#### Scenario: As others see it
- **WHEN** the line reads "I give 2, I get 1"
- **THEN** the badge "2:1" shows with it, and at 1 and 1 none does

#### Scenario: Only Wants
- **WHEN** the viewer picks Swap with only Wants
- **THEN** Add ratio shows there too

#### Scenario: Remove
- **WHEN** the viewer edits that post, activates Remove ratio and saves
- **THEN** the post has no ratio, and Add ratio shows again in its composer

#### Scenario: Would also pay
- **WHEN** the viewer turns on "I'd also pay" on a Swap post at any 2 for 1
- **THEN** the line stays

#### Scenario: Switched to Sell
- **WHEN** the viewer switches a Swap post at any 2 for 1 to Sell and saves
- **THEN** the line goes, and the Sell post carries no ratio

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches the two fields
- **THEN** they are read as "I give how many" and "I get how many", and each button as one fewer or one more of it

### Requirement: A followed list fills the ratio line
While the ratio line has not been touched and the post has never said its ratio, picking a list with its own "Ratio for all" for a side SHALL fill the line with it before Post: a have list's 2 as "I give 1, I get 2", a want list's 2 as "I give 2, I get 1". When both sides' lists have one, Has SHALL fill it. The list SHALL keep its own number (see `web-lists` The ratio a list goes by).

#### Scenario: Have list with a ratio
- **WHEN** the viewer follows have list "spares", whose "Ratio for all" is 2, on Has of a new Swap post
- **THEN** the line reads "I give 1, I get 2", and Remove ratio takes it away

#### Scenario: Typed first
- **WHEN** the viewer sets the line to 3 and 1 and then follows "spares"
- **THEN** the line stays at 3 and 1

#### Scenario: Both lists
- **WHEN** the viewer follows "spares", at 2, and want list "binary hunt", at 3, on a new Swap post
- **THEN** the line reads "I give 1, I get 2"

### Requirement: Posts from before the one ratio
A Swap post made before posts had one ratio, on Trade or not, whose lists had "Ratio for all" on one side SHALL read it as the post's ratio, without its owner doing anything. One with it on both sides SHALL keep both and read as it did, a chip on every tile and no badge. Its composer SHALL show each in words on its side, and in place of Add ratio offer Set one ratio, which opens the line filled from Has. Saving anything else SHALL leave both.

#### Scenario: One side
- **WHEN** a have list "spares" with "Ratio for all" 2 was on Trade with a want list that had none
- **THEN** the post shows "1:2", named "Any 1 for 2 of yours"

#### Scenario: Want side
- **WHEN** only the want list of a Swap post had "Ratio for all" 3
- **THEN** the post shows "3:1", named "Any 3 for 1 of yours"

#### Scenario: Both sides
- **WHEN** "spares" had 1:2 and "binary hunt" 2:1 in one post
- **THEN** its Has tiles still show "1:2" and its Wants tiles "2:1", and the post shows no badge of its own

#### Scenario: The owner was first
- **WHEN** the owner of a post with one side set saves a ratio on the new line, or removes it, before old posts are converted
- **THEN** the post keeps what the owner saved, and converting old posts leaves it

#### Scenario: Before old posts are converted
- **WHEN** a reader sees a post with one side set after the new line is live and before old posts are converted
- **THEN** it reads as it did, a chip on each tile of that side

#### Scenario: Renamed only
- **WHEN** the owner of that post changes its name and saves
- **THEN** both ratios stay as they were

#### Scenario: Set one ratio
- **WHEN** the owner activates Set one ratio, types 1 and 2, and saves
- **THEN** the post shows "1:2", named "Any 1 for 2 of yours", and its tiles that follow it carry no chip

### Requirement: A Sell post's Wants with a ratio
Where the want list of a Sell post that takes swaps goes by its own "Ratio for all", its Wants in the composer SHALL show it in words with Remove, which saves at once, and SHALL offer no way to add one. On Trade its tiles SHALL read as before, a chip on each. The objekts and rules of such a Wants SHALL be able to have their own ratio.

#### Scenario: Shown and removed
- **WHEN** the owner edits a Sell post whose want list has "Ratio for all" 2
- **THEN** Wants reads "Any 2 of mine for 1 of theirs" with Remove, and after Remove no tile of it follows a ratio

#### Scenario: None to show
- **WHEN** the want list of a Sell post has none
- **THEN** the composer shows nothing about one

### Requirement: Ratio on a Trade row
A post with a ratio SHALL show it as one badge, "2:1", in the look of a tile's chip, the owner's number first. With both sides shown the badge SHALL stand with the ⇄ mark between them: under it when the sides are side by side, beside it when they are stacked. Its title and accessible name SHALL be "Any 2 for 1 of yours", the same for everyone, the owner included. With no ratio the mark SHALL stand alone. The tiles SHALL not repeat the post's ratio.

#### Scenario: Wide
- **WHEN** a post at any 2 for 1 holds a have list and a want list, at 1280 px
- **THEN** "2:1" shows under the mark between them, and a screen reader reads "Any 2 for 1 of yours"

#### Scenario: Phone
- **WHEN** the same post shows at 390 px, its sides stacked
- **THEN** "2:1" shows beside the mark, and the post is no taller than without a ratio

#### Scenario: No ratio
- **WHEN** a post with both sides has no ratio
- **THEN** the plain ⇄ mark shows, as before

#### Scenario: Two digits
- **WHEN** a post at any 99 for 99 shows at the narrowest width with its sides side by side
- **THEN** the badge reads "99:99" on one line, each strip still ends in "+N", and the page doesn't scroll sideways

#### Scenario: Both sides from before
- **WHEN** a post from before keeps a ratio on each side
- **THEN** its mark is plain and its tiles keep their chips

#### Scenario: Other views
- **WHEN** the owner opens Your posts, or a reader sees the post as a card in chat or a share image
- **THEN** none of them says the ratio

### Requirement: Ratio of a post showing one side
A post with a ratio that shows only one side, for having one or because a filter leaves the other as a muted line, has no ⇄ mark. The same badge SHALL show under that side's tiles, on its own. When that side is Want, it SHALL start the line of the offer rule instead: "2:1 Open to other offers".

#### Scenario: Only Have
- **WHEN** a post at any 2 for 1 holds only a have list
- **THEN** "2:1" shows under its tiles, and the Want line about offers stays as it was

#### Scenario: Only Want
- **WHEN** a Swap post at any 2 for 1 holds only a want list and is open
- **THEN** one line under its tiles reads "2:1 Open to other offers", and at 390 px the post is no taller than without a ratio, in every language

#### Scenario: Other side filtered out
- **WHEN** a filter leaves a post's Want as "WANT 8 · none match"
- **THEN** the badge shows under the Have tiles

### Requirement: Ratio in the full side list
The full side list SHALL say the post's ratio in words under its title, "Any 2 for 1 of yours", since it has no ⇄ mark. An objekt or rule with its own ratio SHALL be told by its chip alone, there and on the post's own page.

#### Scenario: Full side list
- **WHEN** a reader opens the full have side of a post at any 2 for 1 where Lynn 312Z has its own 10
- **THEN** the sheet reads "Any 2 for 1 of yours" above its cards, and Lynn 312Z's card shows "1:10"

#### Scenario: No ratio
- **WHEN** the post has no ratio
- **THEN** the sheet says nothing about one

### Requirement: Own ratios come early
On a strip and in the full side list, objekt tiles SHALL be ordered: matches, then near matches, then the rest. Within each of those, tiles with their own ratio SHALL come before those without, and then the newest first. On a side whose list's "Ratio for all" is repeated on its tiles, a tile's ratio SHALL not change its place.

#### Scenario: Behind "+N"
- **WHEN** the oldest of 24 objekts on a have side has its own ratio 10, and none matches the reader
- **THEN** its tile comes first in the strip, showing "1:10", and first in the full side list

#### Scenario: Matches stay first
- **WHEN** a side holds a match without its own ratio, and an objekt with one that is no match
- **THEN** the match comes first

#### Scenario: Post from before
- **WHEN** a post from before repeats its list's 2 on every tile, and one objekt has its own 4
- **THEN** the tiles keep the order they had

### Requirement: Own ratios in the preview
On a side that swaps (a have list, or a want list unless the post is Buy), the preview SHALL let the viewer give a thumbnail its own ratio through Set ratio in its menu (see Objekt menu in the composer), or tap a rule to give it its own, in words and up to 99 (see `web-lists` Ratio fields in words). Each SHALL save to the list at once. One that follows the ratio line SHALL carry no chip. A sale list and a Buy post's want list SHALL offer no ratio, and no side SHALL offer "Ratio for all".

#### Scenario: One objekt differs
- **WHEN** the line reads "I give 2, I get 1", and the viewer opens the menu of Lynn SCO, chooses Set ratio, types 10 in "For this one, I get [ ]" and saves
- **THEN** only Lynn SCO's thumbnail shows a chip, "1:10", and that ratio is saved whether or not the viewer posts

#### Scenario: Own ratio cleared
- **WHEN** the viewer empties that field and saves
- **THEN** Lynn SCO follows the line again and shows no chip

#### Scenario: A rule
- **WHEN** the viewer taps the rule CC366 and types 3 in "For one of these, I give [ ]"
- **THEN** the rule shows "3:1"

#### Scenario: Buy post
- **WHEN** the viewer picks Buy and want list "store hunt"
- **THEN** the preview offers no ratio

### Requirement: Copying a list with a ratio for all
Copy from a list… SHALL bring each objekt's and rule's own ratio between lists of one type, and SHALL leave one that followed its list's "Ratio for all" with none of its own. On a Swap post whose ratio line has not been set, that "Ratio for all" SHALL fill the line, as a followed list's does. Copying into Wants of a Sell post SHALL carry no "Ratio for all".

#### Scenario: Line is empty
- **WHEN** the viewer copies have list "spares", whose "Ratio for all" is 2 and whose Lynn SCO has its own 3, into Has of a post with no ratio line
- **THEN** Lynn SCO comes with 3, the other objekts with none, and the line reads "I give 1, I get 2"

#### Scenario: Line is set
- **WHEN** the line already reads "I give 3, I get 1"
- **THEN** it stays, and only the own ratios come along

## MODIFIED Requirements

### Requirement: Ratio on post tiles
An objekt tile or rule tile of a Trade post SHALL show its own ratio as a chip ("1:2" on a have side, "2:1" on a want side) on Browse, For you and the full side list, when the side swaps: a have list, or a want list open to swaps. A tile that follows the post's ratio SHALL carry none; one that follows its list's SHALL show that. On an objekt tile the chip SHALL lie over the card's bottom-end corner, its words the tile's hover tooltip and accessible name. It SHALL change no count or ring.

#### Scenario: Have tile
- **WHEN** jinsoul.blue's WTT post holds Lynn SCO with ratio 2 on its have list
- **THEN** that tile shows "1:2", named "Lynn SCO for 2 of yours", and the row's counts are as without it

#### Scenario: Full side list
- **WHEN** the viewer opens Show all of that post's have side and points at Lynn SCO
- **THEN** its card shows "1:2" over its bottom-end corner and the tooltip "Lynn SCO for 2 of yours"

#### Scenario: Rule tile
- **WHEN** the post's want list holds the rule "any Cream02 SCO" with ratio 2
- **THEN** that rule tile shows "2:1", named "2 of mine for one of these"

#### Scenario: Post with a ratio
- **WHEN** a post at any 3 for 1 holds Lynn SCO with its own ratio 10 and SeoYeon 204Z with none
- **THEN** Lynn SCO's tile shows "1:10", SeoYeon 204Z's shows no chip, and Lynn SCO is not 1 for 10 on top of 3 for 1

### Requirement: Ratio chips on special tiles
A want list set to Buying only SHALL show no ratio chips. A tile that folds several copies of one collection SHALL show the highest ratio among those that carry one.

#### Scenario: Buying only
- **WHEN** a WTB post's want list, set to Buying only, holds an entry with ratio 2
- **THEN** its tile shows no ratio chip

#### Scenario: Folded copies
- **WHEN** a have side holds two copies of Lynn SCO, one with ratio 2 and one with ratio 3, shown as one tile
- **THEN** the tile shows "1:3"

#### Scenario: One copy follows the post
- **WHEN** a have side of a post at any 3 for 1 holds two copies of Lynn SCO, one with its own ratio 10 and one with none, shown as one tile
- **THEN** the tile shows "1:10"

### Requirement: All objekts sheet in the composer
The composer's All objekts sheet SHALL rise from the bottom at Add objekts' size: 88% of the viewport's height, and below `sm` all but its top 3rem. Its title SHALL read "All of {list}". Its description SHALL give the list's count and say to tick cards, then change or remove them together. Add objekts' filter bar SHALL filter the list's objekts. Each card SHALL show its name and serial, in the list's order, and on a side that swaps the chip of its own ratio.

#### Scenario: Opens like Add objekts
- **WHEN** have list "spares" holds 30 objekts, Lynn SCO alone with its own ratio 2, and the viewer activates its "+8" at 1280 px
- **THEN** a sheet rises from the bottom as tall as Add objekts', titled "All of spares", saying "30 on this list", with the filter bar over a grid of all 30 objekts, each named with its serial, and "1:2" on Lynn SCO alone

#### Scenario: Filter
- **WHEN** the viewer searches "Lynn" in the sheet's filter bar
- **THEN** the grid shows only the Lynn objekts of "spares", and clearing the search shows all 30 again

#### Scenario: Nothing matches
- **WHEN** no objekt of "spares" matches the filters
- **THEN** the grid says "Nothing matches these filters"

#### Scenario: Emptied from the sheet
- **WHEN** the viewer ticks every objekt of "spares" in the sheet and removes them
- **THEN** the sheet stays open, says "Nothing on this list yet", and its Add objekts button still works

#### Scenario: Entries fail to load
- **WHEN** the list's objekts fail to load
- **THEN** the sheet shows the error with Retry in place of the grid

## REMOVED Requirements

### Requirement: Ratio for all button
**Reason**: A post has one ratio, set on one line in words. Two buttons set one deal twice with the numbers flipped.

**Migration**: See Ratio line in the composer and Posts from before the one ratio. A list in no post keeps "Ratio for all" in its Edit form (`web-lists` Ratio for the whole list).

### Requirement: Ratios in the preview
**Reason**: It offered "Ratio for all" on each side and a choice of 2 to 5.

**Migration**: See Own ratios in the preview for an objekt or rule, and Ratio line in the composer for the post.
