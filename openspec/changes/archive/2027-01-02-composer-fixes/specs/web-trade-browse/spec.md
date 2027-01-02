## ADDED Requirements

### Requirement: Side menu in the composer
On a side that holds something, or follows a list, Edit list, Stop following, Follow a list… and Copy from a list… SHALL be in one menu by the side's name, each with its words; an action the side does not offer SHALL be left out, and with none there SHALL be no menu. Add objekts, Add rule and Select SHALL stay outside it. Cancelling a dialog opened from the menu SHALL return focus to the menu's button.

#### Scenario: A followed list on a phone
- **WHEN** at 390 px Has follows "spares", which holds 62 objekts
- **THEN** by its name stand Select and one menu button, and the menu reads Edit list, Stop following, Follow a list… and Copy from a list…

#### Scenario: A side of the post's own
- **WHEN** Has holds 3 objekts of its own, and the viewer has a have list
- **THEN** the menu reads Follow a list… and Copy from a list…

#### Scenario: Cancel from the menu
- **WHEN** the viewer chooses Stop following in the menu and cancels
- **THEN** Has still follows "spares", and focus is on the menu's button

#### Scenario: Nothing for the menu
- **WHEN** Has holds 3 objekts of its own, and the viewer has no list
- **THEN** there is no menu button

### Requirement: A side that holds nothing
A side that holds no objekt and no rule SHALL offer Add objekts, Copy from a list…, Add rule on Wants, and Follow a list… as buttons with their words, whether or not the composer has started it. Once it holds something, its thumbnails and its menu SHALL take their place.

#### Scenario: Add objekts opened and closed
- **WHEN** the viewer picks Swap, opens Add objekts on Has, ticks nothing and closes the sheet
- **THEN** Has offers the same buttons, with the same words, as before

#### Scenario: Emptied
- **WHEN** the viewer removes the last objekt of Has
- **THEN** the buttons with their words are back

#### Scenario: A followed list that is empty
- **WHEN** Has follows "spares", which holds nothing
- **THEN** Has shows the buttons with their words, and Edit list and Stop following in its menu

### Requirement: Ticks in Add objekts are kept
What is ticked in a side's Add objekts, with the price and note typed there, SHALL be kept until it is added, cleared or the composer is left, however the sheet is closed. Each side SHALL keep its own. An objekt the side has come to hold since SHALL not be ticked when the sheet opens again.

#### Scenario: Closed by mistake
- **WHEN** at 390 px the viewer ticks 12 objekts in Has's Add objekts, touches the strip above the sheet, and opens it again
- **THEN** the 12 are ticked, and Add reads "Add 12"

#### Scenario: Added
- **WHEN** the viewer adds those 12 and opens Add objekts again
- **THEN** nothing is ticked

#### Scenario: Two sides
- **WHEN** the viewer ticks 3 objekts in Has's Add objekts, closes it and opens Wants' Add objekts
- **THEN** nothing is ticked there, and Has still has its 3

#### Scenario: Price typed
- **WHEN** the viewer ticks 2 objekts on Selling, types the price 5, closes the sheet and opens it again
- **THEN** the 2 are ticked and the price reads 5

#### Scenario: Leaving the composer
- **WHEN** the viewer closes Add objekts with 3 ticked, leaves the composer and comes back to the draft
- **THEN** nothing is ticked

### Requirement: Objekts for sale with no price
Under a Selling side, the preview SHALL say how many of its objekts outside a set have no price, with Set price. QYOP SHALL count as a price. Set price SHALL open the All objekts sheet with those objekts ticked. With none, nothing SHALL show. It SHALL not stop Post.

#### Scenario: Some have none
- **WHEN** Selling holds 5 objekts in MYR, 2 of them with no price and 1 marked QYOP
- **THEN** a line reads "2 have no price.", and Set price opens the All objekts sheet with those 2 ticked

#### Scenario: All priced
- **WHEN** the viewer sets a price on those 2 and closes the sheet
- **THEN** the line is gone, and focus is on a control of Selling

#### Scenario: Left without a price
- **WHEN** the viewer leaves the 2 with no price and activates Post
- **THEN** the post is saved as before

### Requirement: Remove what is no longer owned, in the preview
Beside the line that counts the objekts no longer the viewer's, the preview SHALL offer Remove, whose accessible name says the count. It SHALL open the remove confirmation for exactly those entries, saying that they leave the list and can be added again if they come back, and remove only them. Where the reason is not certain, there SHALL be no such Remove. Closing the confirmation without removing SHALL return focus to Remove.

#### Scenario: Sent away
- **WHEN** Has holds 62 objekts, the viewer has sent 17 of them away, activates Remove beside "17 no longer yours, so they won't show on Trade." and confirms
- **THEN** those 17 leave the side, the other 45 stay, and the line is gone

#### Scenario: On a followed list
- **WHEN** Has follows "spares" and the viewer does the same
- **THEN** the 17 leave "spares" too, as any removal on a followed side does

#### Scenario: Not certain
- **WHEN** the Cosmo profile of the list on Has is no longer linked
- **THEN** the line has no Remove

#### Scenario: Cancel
- **WHEN** the viewer cancels the confirmation
- **THEN** nothing is removed, and focus is on Remove

### Requirement: Add rule in the composer says what a rule is
Opened from the composer, the rule form SHALL say that a rule wants every objekt that fits it, new ones too, and that Add objekts is for single ones. It SHALL not send the viewer to another page.

#### Scenario: From Wants
- **WHEN** the viewer activates Add rule on Wants
- **THEN** the form's text names Add objekts for single objekts, and names no other page

#### Scenario: From a list page
- **WHEN** the owner of "binary hunt" activates Add rule on its list page
- **THEN** the form says what it says today

## MODIFIED Requirements

### Requirement: Post preview
The composer SHALL show the post as Trade will show it: its tags, Has (Selling for a sale side) and Wants, each side that holds something with an Add objekts tile and up to 22 objekt thumbnails followed by "+N", and the Wants side's rules. A side held by one of the viewer's lists SHALL show that list's name; a side the composer made shows its role alone. The number of objekts SHALL follow the name, and SHALL not show when it is 0. "+N" SHALL open every objekt of that side in the All objekts sheet (see All objekts sheet in the composer). The preview SHALL follow every change as it happens.

#### Scenario: Preview follows picks
- **WHEN** the viewer picks Swap, adds 30 objekts to Has and the rule CC366 to Wants
- **THEN** the preview shows WTT, Has with 22 thumbnails and "+8", and Wants with the CC366 rule

#### Scenario: All objekts
- **WHEN** the viewer activates "+8"
- **THEN** a sheet rising from the bottom, as tall as Add objekts', shows all 30 objekts of Has

#### Scenario: Only a rule
- **WHEN** Wants holds the rule Any JinSoul and no objekt added by hand
- **THEN** its heading reads "Want" with no number, and the rule shows under it with how many objekts it covers

### Requirement: Edit list in the composer
A side following one of the viewer's lists, on any post, SHALL offer Edit list in the side's menu (see Side menu in the composer), opening the list's edit form with no Trade line (see `web-lists` Trade line in the list form). Saving SHALL apply to the list at once, keep the composer's choices and survive leaving; a rename shows in the preview. A refused save SHALL say why and keep the input. Closing the form SHALL return focus to the menu's button. A side of the post's own SHALL offer no Edit list: its settings sit beside the kind.

#### Scenario: Rename while posting
- **WHEN** the viewer edits their Swap post holding "spares" and "binary hunt", activates Edit list on Has and saves the name "spares 2"
- **THEN** the form closes, Has reads "spares 2", and the kind and options are as before

#### Scenario: No Trade line
- **WHEN** the viewer activates Edit list on want list "binary hunt", which is in their Swap post
- **THEN** the form shows no Trade line and offers neither Edit post nor Post this list

#### Scenario: Leave without posting
- **WHEN** the viewer changes the description of "binary hunt" through Edit list, then leaves without saving
- **THEN** "binary hunt" keeps the new description, and its Trade state is as before

#### Scenario: Cancel
- **WHEN** the viewer opens Edit list on "spares" and cancels the form
- **THEN** "spares" is unchanged, the choices are as before, and focus is on the side's menu button

#### Scenario: A side the composer made
- **WHEN** the viewer has started Has on New post
- **THEN** Has shows its role and count, and no Edit list

#### Scenario: A followed side on New post
- **WHEN** the viewer follows "spares" on Has on New post
- **THEN** Has shows "spares" with Edit list in its menu, in place of its profile and Hide serials

### Requirement: Edit list beside the description note
The note naming the list a description comes from SHALL have an Edit list button, opening the form that Edit list on the followed side opens, with the same effect (see Edit list in the composer). Closing the form SHALL return focus to the button that opened it. Only one form SHALL be open at a time.

#### Scenario: Change the description
- **WHEN** Has follows "spares" on a Swap post, and the viewer activates Edit list beside the note, changes the description and saves
- **THEN** "spares" has the new description at once, the form closes, and the kind, options and sides are as before

#### Scenario: Cancel
- **WHEN** the viewer opens the form from the note and cancels it
- **THEN** focus is on the note's Edit list, not on the menu button of Has

#### Scenario: Renamed
- **WHEN** the viewer saves the name "spares 2" in that form
- **THEN** the note and Has both read "spares 2"

### Requirement: Add objekts in the composer
Every side of the preview SHALL offer Add objekts, as the first of its thumbnails or, on a side that holds nothing, as a button with its name (see A side that holds nothing), opening a page-wide sheet from the bottom where the viewer ticks several objekts or collections. Adding SHALL save them to the side at once, skipping what is already on it, then close the sheet, keep the composer's choices and show them on the side; leaving keeps them. A refused add SHALL say why and keep the sheet open with its ticks.

#### Scenario: Add while posting
- **WHEN** the viewer picks Swap, activates Has's Add objekts tile, ticks Lynn SCO #12 and Lynn SCO #30 and adds them
- **THEN** the sheet closes, the kind is as before, and Has shows the tile followed by both objekts

#### Scenario: Already on the list
- **WHEN** the viewer ticks Lynn SCO and SeoYeon 204Z in Add objekts on Wants, adds Lynn SCO to that side in another tab, and then activates Add
- **THEN** Wants holds Lynn SCO once and SeoYeon 204Z once

#### Scenario: Leave without posting
- **WHEN** the viewer adds objekts to Has on New post, then leaves without posting
- **THEN** the post waits in Your posts as Not posted yet with them, and nothing is on Trade

#### Scenario: Nothing ticked
- **WHEN** the viewer opens Add objekts and ticks nothing
- **THEN** Add is disabled

### Requirement: Side settings in the composer
Each side SHALL show its settings beside the kind, under its name in the preview: Has and Selling their Cosmo profile (a choice only with several, default first, fixed once started) and Hide serials; Selling also its currency, needed before the side starts and filled in from the start with the one of the viewer's newest sale list, else the one chosen in Settings; Wants "Remove objekts I get in a trade", on at first. A side's setting SHALL save at once once the side is started. With no linked Cosmo profile, Has and Selling SHALL show none, nor a heading unless it follows a list.

#### Scenario: Two profiles
- **WHEN** the viewer with Cosmo profiles "rin" and "lynn" picks Swap, chooses "lynn" for Has and opens Add objekts
- **THEN** the sheet offers what "lynn" holds, and once something is added the profile shows as "lynn" with no choice

#### Scenario: Also open to swaps is the post's
- **WHEN** the viewer ticks "Also open to swaps" on Edit post and leaves without saving
- **THEN** the post stays Sell only

#### Scenario: Currency filled in
- **WHEN** a viewer whose newest sale list is in MYR picks Sell
- **THEN** the currency reads MYR as a typed value, and Add objekts on Selling is enabled

#### Scenario: No sale list yet
- **WHEN** a viewer with no sale list, who chose EUR in Settings, picks Sell
- **THEN** the currency reads EUR, and they can type another

#### Scenario: Currency first
- **WHEN** the viewer picks Sell and empties the currency
- **THEN** Add objekts and Copy from a list… on Selling are disabled, saying to enter a currency first

#### Scenario: Hide serials on a filled side
- **WHEN** Has holds objekts and the viewer ticks Hide serials
- **THEN** the setting is saved at once, and the post shows Has's copies as counts once posted

#### Scenario: No Cosmo profile
- **WHEN** a viewer with no linked Cosmo profile picks Sell
- **THEN** nothing is headed Sale beside the kind, and the preview's Sale side has Add objekts disabled with "Link a Cosmo profile first.", a link to linking one, said nowhere else

### Requirement: Copy from a list into a side
Copy from a list… on a side SHALL open a dialog offering the viewer's own lists of every type, each with its type, lists in a post included. Picking one SHALL say how many objekts or collections and how many rules Copy will add, how many it leaves out and how many are already there, before Copy; each count that is 0 SHALL be left out, and when nothing would be added it SHALL say so. The message after Copy SHALL count the same way. Copy SHALL add them to the side, skipping what the side already holds and keeping its settings. On Wants, a collection that a source not bound to a profile holds several times SHALL come along with that want count, up to 20 (see `web-lists` Want count), and a collection already there SHALL keep its own. Prices SHALL carry only from a sale list to Selling, ratios only between lists of one type, and rules only from a want list to Wants.

#### Scenario: Fill Has from a have list
- **WHEN** the viewer opens Copy from a list… on Has, picks have list "spares" holding 12 copies bound to the same profile, and copies
- **THEN** Has holds the 12 copies, "spares" is unchanged, and the dialog had said 12 would be added

#### Scenario: Copying twice
- **WHEN** the viewer copies want list "binary hunt", which holds a rule, into Wants twice
- **THEN** Wants holds the rule once, the second time the dialog said nothing would be added, and it never offered Wants' own list as the source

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

#### Scenario: A list of rules only
- **WHEN** the viewer picks want list "jinsoul", which holds one rule covering 317 objekts and nothing added by hand, for an empty Wants
- **THEN** the dialog reads "Adds 1 rule", with no other count, and after Copy Wants holds the rule

### Requirement: Remove what can't be transferred, in the preview
Under a have or sale side holding objekts that can't be transferred, the preview SHALL offer Remove, whose accessible name is "Remove 3 that can't be transferred" with their count. It SHALL open the remove confirmation for exactly those entries and remove only them; entries left out only because the profile no longer owns them SHALL stay; they have their own Remove (see Remove what is no longer owned, in the preview). Closing the confirmation without removing SHALL return focus to Remove.

#### Scenario: A post's own have side
- **WHEN** the Has of the viewer's post `#P-007`, a post-only list, holds 12 objekts of which 3 can't be transferred, and the viewer activates Remove beside "3 not transferable, so they won't show on Trade." and confirms
- **THEN** those 3 leave the side, the other 9 stay, and the note under the side no longer counts them

#### Scenario: Cancel
- **WHEN** the viewer cancels the confirmation, by Cancel or Escape
- **THEN** focus is on Remove

#### Scenario: Only objekts no longer owned
- **WHEN** a side's left-out objekts are all ones the viewer's linked profiles no longer own, and every other one can be transferred
- **THEN** one line says how many are no longer the viewer's, with the Remove for those alone

### Requirement: Why a side's objekts won't show is said once
Under a have or sale side, the preview SHALL count each objekt Trade leaves out in one line, with the warning icon, by reason: not transferable (with Remove), no longer owned (with Remove), or, where that isn't certain, either. A line covering the whole side SHALL say none will show. When all are left out and no one reason covers them, one line for either reason SHALL say none will show, replacing the other lines; Remove then keeps its plain count.

#### Scenario: Reason not certain
- **WHEN** the Cosmo profile of the list on Has is no longer linked, and 3 of its objekts are left out though they can be transferred
- **THEN** a line reads "3 won't show on Trade: not on your linked profiles, or can't be transferred."

#### Scenario: Can't be transferred
- **WHEN** Has holds 12 objekts and 3 of them, all still the viewer's, can't be transferred
- **THEN** one line reads "3 not transferable, so they won't show on Trade.", with Remove

#### Scenario: Both kinds
- **WHEN** Has holds 12 objekts and leaves out 2 that can't be transferred and 3 the viewer has sent away
- **THEN** one line reads "3 no longer yours, so they won't show on Trade." and another "2 not transferable, so they won't show on Trade.", each with its own Remove

#### Scenario: One of each
- **WHEN** Has holds 12 objekts and leaves out 1 of each kind
- **THEN** the lines read "1 no longer yours, so it won't show on Trade." and "1 not transferable, so it won't show on Trade."

#### Scenario: None can be transferred
- **WHEN** every one of Has's 5 objekts can't be transferred
- **THEN** one line reads "None will show on Trade: 5 not transferable.", with Remove

#### Scenario: Mixed reasons over the whole side
- **WHEN** Has holds 5 objekts, the viewer has sent away 3 and the other 2 can't be transferred
- **THEN** a line reads "None will show on Trade: not on your linked profiles, or can't be transferred.", no line counts those sent away, and "2 not transferable" shows with Remove

#### Scenario: All sent away
- **WHEN** the viewer has sent away all 5 of Has's objekts
- **THEN** one line reads "None will show on Trade: 5 no longer yours.", with Remove

### Requirement: Open to other offers in the composer
The composer's preview SHALL show the item on the post's Want, with Remove except as Open to other offers stays while a swap post wants nothing says; once it is removed, a line saying the post takes only what's on Want (with no want list, or Wants empty: no objekts in offers, only a top-up) and a button Add "Open to other offers". A post kind with no Wants side, Sell without "Also open to swaps", SHALL show a Want holding only the item. While the item shows with Remove, a line SHALL say what it does: that people can also offer objekts that aren't on Want, or, where the post has no Wants side or Wants is empty, that people can offer objekts, not only money. On a Buy post the poster pays, so with Wants empty or not the line SHALL say that people can also offer objekts that aren't on Want, and the removed item's line that the post takes only what's on Want; while Wants is still loading it SHALL be read as holding something. It is not a switch, and the settings column SHALL hold nothing about it.

#### Scenario: New post
- **WHEN** the viewer opens New post and picks Swap
- **THEN** Wants holds "Open to other offers" with no Remove, and a line says to add objekts to Wants to take only those, or to make a Sell post to take only money

#### Scenario: Removed
- **WHEN** the viewer adds objekts to Has and a rule to Wants on New post, removes "Open to other offers" and posts
- **THEN** offers on that post can give only collections the Wants side holds, and the viewer's other posts keep their own state

#### Scenario: Edit keeps it
- **WHEN** the viewer opens Edit post on that post
- **THEN** Wants shows the line that the post takes only what's on Want and Add "Open to other offers", and saving without touching it keeps the post closed

#### Scenario: Added back
- **WHEN** the viewer chooses Add "Open to other offers" on that post and saves
- **THEN** the post is open, and offers on it may give any objekt

#### Scenario: Sell without a Want
- **WHEN** the viewer picks Sell without "Also open to swaps" and removes "Open to other offers"
- **THEN** the preview's Want says the post will take no objekts in offers, only a top-up, and Post stays enabled

#### Scenario: What it does
- **WHEN** the viewer picks Swap and adds an objekt to Wants
- **THEN** under "Open to other offers" a line says people can also offer objekts that aren't on Want, and a screen reader reads it with the item

#### Scenario: What it does on a Sell post
- **WHEN** the viewer picks Sell without "Also open to swaps"
- **THEN** the line under the item says people can offer objekts, not only money

#### Scenario: A Buy post
- **WHEN** the viewer picks Buy and Wants is still empty
- **THEN** the line under the item says people can also offer objekts that aren't on Want, and after Remove the preview says the post will take only what's on Want

### Requirement: Open to other offers stays while a swap post wants nothing
While the post takes swaps (a Swap post, or Sell with "Also open to swaps") and Wants holds no objekt and no rule, an open post's item SHALL show with no Remove, and a line SHALL say to add objekts to Wants to take only those, or, to take only money, to make a Sell post, which on a Sell post reads to turn off "Also open to swaps". A removal not yet saved SHALL not apply while the post is in that state, so the item shows again; it SHALL apply again if Wants is filled in the same visit. While Wants is still loading, Remove SHALL be disabled, and a post with a removal not yet saved SHALL not be sent. A post stored closed SHALL stay closed in that state, with its line and Add, until its owner adds the item back.

#### Scenario: Wants filled
- **WHEN** the viewer, on a new Swap post with Wants empty, adds an objekt or a rule to Wants
- **THEN** the item gains Remove, and the line goes

#### Scenario: Wants emptied after a removal
- **WHEN** the viewer removes "Open to other offers" on New post, then removes the last objekt from Wants, which has no rule
- **THEN** the item shows again with no Remove, and posting leaves the post open

#### Scenario: Swaps turned on after a removal
- **WHEN** the viewer picks Sell, removes "Open to other offers", and then turns on "Also open to swaps" with Wants empty
- **THEN** the item shows again with no Remove

#### Scenario: Stored closed with no Wants
- **WHEN** the owner of "extras", a have list posted alone and closed, opens Edit post, changes only the name and saves
- **THEN** Wants shows that the post takes money only and Add "Open to other offers", and the post is still closed

#### Scenario: Sell, also open to swaps
- **WHEN** the viewer picks Sell, turns on "Also open to swaps" and leaves Wants empty
- **THEN** the line says to add objekts to Wants to take only those, and to turn off "Also open to swaps" to take only money, and does not say to make a Sell post

### Requirement: Helper text in the composer
A setting of the composer SHALL have helper text only where the text says what the setting's label does not: a limit, an effect, or why the control is disabled. A disabled setting SHALL show the reason (Post and Save are not settings), and a field that could not be read SHALL show the error with Retry. Screen readers SHALL read each such text with its control.

#### Scenario: Swap post on a phone
- **WHEN** at 390 px a viewer with one Cosmo profile picks Swap on New post and adds objekts to Has and Wants
- **THEN** four helper texts show beside the kind: under the post type, the post name, "Remove objekts I get in a trade" and "also pay"

#### Scenario: The label says it
- **WHEN** the viewer picks Sell with "Also open to swaps" off
- **THEN** Hide serials, the currency, "Also open to swaps" and the description have no text under them, and the description's label says it is optional

#### Scenario: A reason stays
- **WHEN** a screen reader user reaches "also pay" while Wants is not started
- **THEN** it is read as unavailable, with the text that Wants needs something first

#### Scenario: Arrowing between post types
- **WHEN** a screen reader user arrows from Swap to Sell
- **THEN** Sell is read with its text

#### Scenario: Description not read
- **WHEN** the viewer opens Edit post and the post's description fails to load
- **THEN** the field is disabled, with the error and Retry under it, read out with the field

### Requirement: Focus after an objekt action
After a remove from a preview thumbnail's menu, focus SHALL move to the next thumbnail, else the side's Add objekts. Saving a price, ratio or want count, or cancelling a dialog, opened from that menu SHALL return focus to the thumbnail. In the All objekts sheet, closing an action's dialog SHALL return focus to the control that opened it: the column's button, the phone row's Remove, or the Change menu's button. After a remove there, focus SHALL go to the sheet's title.

#### Scenario: Remove the last objekt
- **WHEN** "spares" holds only Lynn SCO #30 and the viewer removes it from its menu
- **THEN** the Has side shows its buttons with their names, and focus is on Add objekts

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

### Requirement: Add objekts from All objekts
The All objekts sheet SHALL offer Add objekts in its header, which SHALL replace the sheet with that list's Add objekts sheet, at the same size and without closing, and move focus to its title. Adding, Cancel or closing it SHALL close the sheet and return focus to the control that opened All objekts. Closing All objekts SHALL return focus to that control, or to the side's Add objekts when that control is no longer on the page.

#### Scenario: Add from the sheet
- **WHEN** the viewer opens "+8" on "spares", activates Add objekts, ticks Lynn SCO #40 and adds it
- **THEN** the Add objekts sheet replaced All objekts without closing, "spares" holds 31 objekts, the sheet closes, and focus is on the "+9" tile

#### Scenario: The opener is gone
- **WHEN** "spares" holds 23 objekts, the viewer opens "+1", ticks 2, removes them and closes the sheet
- **THEN** the "+N" tile is gone, and focus is on the Has side's Add objekts tile

### Requirement: Select several objekts in the composer
Each picked side with at least one objekt SHALL offer Select by its list's name, its word on the button, opening the same All objekts sheet as "+N", whatever the side holds. In that sheet a tap on a card SHALL tick or untick it; no card opens a menu, and there is no select mode to enter or leave. Ticks SHALL stay within one sheet, so they never hold objekts of two lists, and SHALL clear when it closes. Only Set price under a count of objekts with no price SHALL open the sheet with some ticked (see Objekts for sale with no price). An objekt that leaves the list SHALL leave the ticks; other saves SHALL keep them.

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
