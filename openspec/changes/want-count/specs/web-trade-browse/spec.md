# Spec Delta

## ADDED Requirements

### Requirement: Wants tiles in the composer
On a Wants side, the preview and the All objekts sheet SHALL show one tile for each collection added by hand, with its want count when above 1, clear of the ratio chip. The preview's "+N" SHALL count the collections not shown. Ticking a tile in All objekts SHALL tick every copy it stands for, and the ticked numbers SHALL count copies, as Add objekts' do. The tile's accessible name SHALL say how many are wanted.

#### Scenario: One tile in the preview
- **WHEN** Wants holds Kim Lip 201A wanted 3 times and 24 other collections once
- **THEN** the preview shows 22 tiles, Kim Lip 201A's with 3 if it is among them, and "+3"

#### Scenario: Ticking in All objekts
- **WHEN** the viewer ticks Kim Lip 201A, wanted 3 times, in All objekts and chooses Remove
- **THEN** the button read "Remove 3", and after confirming Kim Lip 201A leaves the list

#### Scenario: Has is unchanged
- **WHEN** Has holds three copies of Lynn SCO
- **THEN** the preview shows three tiles, each its own copy

### Requirement: Want count on a post
A post's Wants SHALL show a collection added by hand as one tile with its want count when above 1, on every page that shows the post. The count SHALL NOT change what matches: a collection wanted several times SHALL be one match in "They have N you want", "You have N they want", Can swap and Mutual, in the order of the feed and For you, in near matches and in alerts.

#### Scenario: Shown on the post
- **WHEN** a post's want list wants Kim Lip 201A 3 times
- **THEN** its Wants shows one Kim Lip 201A tile with 3

#### Scenario: Still one match
- **WHEN** the viewer holds three copies of Kim Lip 201A on their have list, and the post wants it 3 times
- **THEN** the match counts one collection

#### Scenario: Count raised on Trade
- **WHEN** the owner raises Kim Lip 201A from 1 to 3 on a list on Trade
- **THEN** the post shows 3, and nobody already alerted about that match is alerted again

## MODIFIED Requirements

### Requirement: Objekt menu in the composer
Each objekt thumbnail of a picked side of the preview SHALL open a menu of the list page's entry actions for that objekt: Add to list… on every side, Set price on a sale list with a currency, Set ratio on a side that swaps, Set count on Wants (see `web-lists` Set count), and Remove from list on every side. Each SHALL open the list page's own dialog, Remove asking first; Add to list… offers the lists the list page's does, a bound list's objekts also going to that profile's other bound lists. A save SHALL apply to the list at once and keep the composer's picks, also when the viewer leaves without posting. A refused save SHALL say why and keep the dialog open.

#### Scenario: Remove while posting
- **WHEN** the viewer picks Swap with have list "spares" holding Lynn SCO #12 and Lynn SCO #30, opens the menu of Lynn SCO #12, chooses Remove from list and confirms
- **THEN** Lynn SCO #12 leaves "spares" and the Has side, Swap and both lists are as before, and focus is on Lynn SCO #30

#### Scenario: Price a sale objekt
- **WHEN** the viewer picks Sell with sale list "binary sale" in MYR, opens the menu of Lynn SCO #12, chooses Set price, enters 5 and saves
- **THEN** Lynn SCO #12 on "binary sale" is priced MYR 5, the picks are as before, and Set price on it opens with 5

#### Scenario: What each side offers
- **WHEN** the viewer opens the menu of an objekt on a sale list, on a Swap post's have list, and on a Buy post's want list
- **THEN** the sale objekt offers Add to list…, Set price and Remove from list, the have objekt Add to list…, Set ratio and Remove from list, and the Buy want objekt Add to list…, Set count and Remove from list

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
- **THEN** the sheet offers Set count, Add to another list and Remove, and no Set price or Set ratio

#### Scenario: Closing clears the ticks
- **WHEN** the viewer ticks 2 objekts, closes the sheet and opens "+8" again
- **THEN** nothing is ticked

### Requirement: Focus after an objekt action
After a remove from a preview thumbnail's menu, focus SHALL move to the next thumbnail, else the side's Add objekts tile. Saving a price, ratio or want count, or cancelling a dialog, opened from that menu SHALL return focus to the thumbnail. In the All objekts sheet, closing an action's dialog SHALL return focus to the control that opened it: the column's button, the phone row's Remove, or the Change menu's button. After a remove there, focus SHALL go to the sheet's title.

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
From the `md` width, a 16rem column beside the grid SHALL hold Add objekts' Ticked tray, with Tick all beside Clear. Under the tray it SHALL offer Set ratio on a side that swaps, Set count on Wants, Set price on a sale list with a currency, Add to another list, and Remove with the count, in that order. Each SHALL be disabled while nothing is ticked, act on every ticked objekt, and open the list page's own dialog, applying to the list at once and keeping the composer's picks.

#### Scenario: Column on a sale side
- **WHEN** the viewer opens All objekts of sale list "binary sale" in MYR at 1280 px and ticks 3 objekts
- **THEN** the column shows "Ticked 3" with the three, then Set price, Add to another list and "Remove 3", and no Set ratio

#### Scenario: Nothing ticked
- **WHEN** the viewer opens All objekts and ticks nothing
- **THEN** Clear and every action in the column are disabled, and the tray says "Tap cards to tick them."

#### Scenario: Untick from the tray
- **WHEN** the viewer has ticked three objekts and removes one from the tray
- **THEN** the tray and Remove show two, that objekt is unticked in the grid, and focus is on the next ticked objekt's untick control

### Requirement: All objekts on a phone
Below the `md` width, one row under the grid SHALL hold the ticked count, which opens the tray in a popover; a Change menu holding Set ratio, Set count, Set price and Add to another list as the side offers them; and Remove with the count, as the column's reads. Change and Remove SHALL be disabled while nothing is ticked. The row's controls SHALL keep their places as the count changes. The sheet's description SHALL be for screen readers only, as Add objekts' is.

#### Scenario: Phone
- **WHEN** at 390 px the viewer opens All objekts of have list "spares" and ticks 2 objekts
- **THEN** the row under the grid shows 2, Change and "Remove 2", and Change offers Set ratio and Add to another list

### Requirement: Copy from a list into a side
Copy from a list… on a side SHALL open a dialog offering the viewer's own lists of every type, each with its type, lists in a post included. Picking one SHALL say how many objekts or collections Copy will add and how many it leaves out, before Copy. Copy SHALL add them to the side, skipping what the side already holds and keeping its settings. On Wants, a collection that a source not bound to a profile holds several times SHALL come along with that want count, up to 20 (see `web-lists` Want count), and a collection already there SHALL keep its own. Prices SHALL carry only from a sale list to Selling, ratios only between lists of one type, and rules only from a want list to Wants.

#### Scenario: Fill Has from a have list
- **WHEN** the viewer opens Copy from a list… on Has, picks have list "spares" holding 12 copies bound to the same profile, and copies
- **THEN** Has holds the 12 copies, "spares" is unchanged, and the dialog had said 12 would be added

#### Scenario: Copying twice
- **WHEN** the viewer copies want list "binary hunt", which holds a rule, into Wants twice
- **THEN** Wants holds the rule once, and the dialog never offered Wants' own list as the source

#### Scenario: What the side already holds
- **WHEN** Wants holds Lynn SCO and the viewer copies want list "binary hunt", which holds Lynn SCO and SeoYeon 204Z
- **THEN** the dialog says 1 will be added, and Wants holds Lynn SCO with the count it had and SeoYeon 204Z once

#### Scenario: Rules come along
- **WHEN** the viewer copies want list "binary hunt", which holds the rule CC366, into Wants
- **THEN** Wants holds the CC366 rule and its collections

#### Scenario: Past the rule limit
- **WHEN** Wants holds 15 rules and the source holds 6
- **THEN** Copy is refused with the rule limit's message, and Wants is unchanged

#### Scenario: Not held by the side's profile
- **WHEN** the viewer copies have list "lynn spares", bound to "lynn", into a Has side on "rin"
- **THEN** the dialog counts what "rin" holds of it as added and the rest as left out, and Copy adds only what "rin" holds

#### Scenario: No lists
- **WHEN** a viewer who owns no list opens a side
- **THEN** it offers no Copy from a list…

#### Scenario: Want counts come along
- **WHEN** want list "binary hunt" wants Kim Lip 201A 3 times and the viewer copies it into a Wants side without Kim Lip 201A
- **THEN** Wants wants Kim Lip 201A 3 times
