# Spec Delta

## ADDED Requirements

### Requirement: Helper text in the composer
A setting of the composer SHALL have helper text only where the text says what the setting's label does not: a limit, an effect, or why the control is disabled. A disabled setting SHALL show the reason (Post and Save are not settings), and a field that could not be read SHALL show the error with Retry. Screen readers SHALL read each such text with its control.

#### Scenario: Swap post on a phone
- **WHEN** at 390 px a viewer with one Cosmo profile picks Swap on New post and adds objekts to Has and Wants
- **THEN** four helper texts show: under the post type, the post name, "Remove objekts I get in a trade" and "also pay"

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

### Requirement: No preview before a post type
Until a post type is picked, the composer SHALL show no preview.

#### Scenario: New post
- **WHEN** the viewer opens New post
- **THEN** there is no preview, only the post type choice, Cancel and Post

### Requirement: Edit post says what saves right away
On Edit post, the preview SHALL say that objekts, rules and side settings save right away and that the rest waits for Save. On New post and Post again it SHALL say nothing about saving, since the post isn't on Trade yet.

#### Scenario: Edit post
- **WHEN** the viewer opens Edit post on Swap post `#P-007`
- **THEN** the preview says objekts, rules and side settings save right away and the rest waits for Save

#### Scenario: New post
- **WHEN** the viewer picks Swap on New post
- **THEN** the preview's heading is followed by the post's tags, with no text about saving

#### Scenario: Post again
- **WHEN** the viewer chooses Post again on `#P-007`, taken off Trade
- **THEN** the preview has no text about saving

### Requirement: A followed side says changes go both ways
Under the name of a followed list, the preview SHALL say that changes go both ways: a change to the list shows on the side, and an objekt or rule added, changed or removed on the side changes the list. A side of the post's own SHALL not say it. Follow a list SHALL say before the viewer picks one that changes go both ways: list to post, and post to list.

#### Scenario: Has follows a list
- **WHEN** Has follows "spares" and the viewer adds Lynn SCO #12 through Has's Add objekts
- **THEN** the side had said changes go both ways, and "spares" holds Lynn SCO #12 on its list page

#### Scenario: Before following
- **WHEN** the viewer activates Follow a list… on Has
- **THEN** the dialog reads "Changes go both ways: list to post, and post to list."

#### Scenario: An own side
- **WHEN** Has holds objekts of its own
- **THEN** no such text shows on Has

### Requirement: What the Add objekts sheet says it offers
On a have or sale side, Add objekts SHALL say which Cosmo profile's objekts it offers. On a want side it SHALL say nothing of the kind. For a list bound to no Cosmo profile it SHALL say once, in place of the grid, that there is nothing to add from.

#### Scenario: Have side
- **WHEN** the viewer opens Add objekts on Has, bound to "rin"
- **THEN** the sheet says it shows what "rin" holds, for screen readers alone below the `md` width

#### Scenario: Want side
- **WHEN** the viewer opens Add objekts on Wants
- **THEN** the title is followed by the filters, and screen readers read the title with no description

#### Scenario: Bound to no profile
- **WHEN** Add objekts opens on a have list bound to no Cosmo profile, at 1280 px
- **THEN** the sheet says so once, where the grid would be

### Requirement: Edit list beside the description note
The note naming the list a description comes from SHALL have an Edit list button, opening the form that Edit list on the followed side opens, with the same effect (see Edit list in the composer). Closing the form SHALL return focus to the button that opened it. Only one form SHALL be open at a time.

#### Scenario: Change the description
- **WHEN** Has follows "spares" on a Swap post, and the viewer activates Edit list beside the note, changes the description and saves
- **THEN** "spares" has the new description at once, the form closes, and the kind, options and sides are as before

#### Scenario: Cancel
- **WHEN** the viewer opens the form from the note and cancels it
- **THEN** focus is on the note's Edit list, not on the one beside the name of "spares"

#### Scenario: Renamed
- **WHEN** the viewer saves the name "spares 2" in that form
- **THEN** the note and Has both read "spares 2"

### Requirement: Why a side's objekts won't show is said once
Under a have or sale side, the preview SHALL count each objekt Trade leaves out in one line, with the warning icon, by reason: not transferable (with Remove), no longer owned, or, where that isn't certain, either. A line covering the whole side SHALL say none will show. When all are left out and no one reason covers them, one line for either reason SHALL say none will show, replacing the other lines; Remove then keeps its plain count.

#### Scenario: Reason not certain
- **WHEN** the Cosmo profile of the list on Has is no longer linked, and 3 of its objekts are left out though they can be transferred
- **THEN** a line reads "3 won't show on Trade: not on your linked profiles, or can't be transferred."

#### Scenario: Can't be transferred
- **WHEN** Has holds 12 objekts and 3 of them, all still the viewer's, can't be transferred
- **THEN** one line reads "3 not transferable, so they won't show on Trade.", with Remove

#### Scenario: Both kinds
- **WHEN** Has holds 12 objekts and leaves out 2 that can't be transferred and 3 the viewer has sent away
- **THEN** one line reads "3 no longer yours, so they won't show on Trade." and another "2 not transferable, so they won't show on Trade.", with Remove on the second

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
- **THEN** one line reads "None will show on Trade: 5 no longer yours."

### Requirement: A missing Cosmo profile is said once
Without a linked Cosmo profile, the preview SHALL say on a have or sale side to link one first, that text being the link to where profiles are linked: under the disabled buttons of a side not started, and under the heading of a started one. Each side SHALL say it once, and the composer SHALL not say it elsewhere.

#### Scenario: Swap
- **WHEN** a viewer with no linked Cosmo profile picks Swap
- **THEN** "Link a Cosmo profile first." shows once, under Has, as a link

#### Scenario: Sell on a phone
- **WHEN** at 320 px that viewer picks Sell
- **THEN** it shows once, under Sale, and nothing is headed Sale beside the kind

#### Scenario: A started side after unlinking
- **WHEN** a viewer who has since unlinked every Cosmo profile opens Edit post on a post with a Has side
- **THEN** Has says "Link a Cosmo profile first." once, as a link

## MODIFIED Requirements

### Requirement: Post composer
New post SHALL open the post composer, a page of its own (see Composer page), where the viewer picks what the post is for: Swap (WTT), Sell (WTS) or Buy (WTB), as one choice. Then they fill its sides, picking no list:
- Swap: a Has side, a Wants side, or both, and "I'd also pay for what I'm looking for", available only once Wants holds something;
- Sell: a Selling side, and "Also open to swaps"; with it ticked, optionally a Wants side for what the viewer would swap for, and "I'd also pay", available only once Wants holds something;
- Buy: a Wants side.

Each side is filled through Add objekts, Copy from a list… and, on Wants, Add rule (see Sides without lists). Post SHALL stay disabled until a side of the kind holds something or has been started. Before posting, the composer SHALL show the tags the post will carry.

#### Scenario: Swap with both lists
- **WHEN** the viewer picks Swap, adds Lynn SCO #12 to Has and the rule CC366 to Wants, leaves "also pay" off and posts
- **THEN** one WTT post holds both sides, both are on Trade, Wants is open to swaps only, and the post is named by the viewer's next label

#### Scenario: Swap that would also pay
- **WHEN** the viewer picks Swap, adds the rule CC366 to Wants and ticks "also pay"
- **THEN** the composer shows WTT and WTB, "also pay" says the post also shows as WTB so sellers find it, and posting saves Wants open to swaps or buying

#### Scenario: Also pay needs a want list
- **WHEN** the viewer picks Swap and adds objekts only to Has
- **THEN** "also pay" is disabled and says to fill Wants first

#### Scenario: Buy post
- **WHEN** the viewer picks Buy, adds two collections to Wants and posts
- **THEN** the post is on Trade, its Wants set to Buying only, and it is tagged WTB

#### Scenario: Sell post
- **WHEN** the viewer picks Sell, enters currency USD, adds two objekts to Selling and posts
- **THEN** the post is on Trade and on Market, tagged WTS

#### Scenario: Nothing picked
- **WHEN** the viewer picks Swap and adds nothing
- **THEN** Post is disabled

#### Scenario: Signed out
- **WHEN** a signed-out visitor activates New post
- **THEN** the browser is at `/login?redirect=/trade`

#### Scenario: Sell, open to swaps
- **WHEN** the viewer picks Sell, adds objekts to Selling, ticks "Also open to swaps" and posts
- **THEN** the composer showed WTS and WTT before posting, and the post is on Trade and on Market, open to swaps

#### Scenario: Sell with a want list
- **WHEN** the viewer also adds the rule CC366 to Wants and posts
- **THEN** one post holds both sides, and Wants is open to swaps only

#### Scenario: A want list needs swaps
- **WHEN** the viewer picks Sell with "Also open to swaps" off
- **THEN** no Wants side shows, and "Also open to swaps" shows unticked

#### Scenario: Back to Sell only
- **WHEN** the viewer edits that post, unticks "Also open to swaps", confirms and saves
- **THEN** the Wants side and its rule are deleted, and the post is Sell only

#### Scenario: Sell with a want list that would also pay
- **WHEN** the viewer picks Sell, adds objekts to Selling, ticks "Also open to swaps", adds the rule CC366 to Wants and ticks "also pay"
- **THEN** the composer shows WTS, WTT and WTB, and posting saves Wants open to swaps or buying

#### Scenario: Also pay on Sell needs a want list
- **WHEN** the viewer picks Sell, ticks "Also open to swaps" and adds nothing to Wants
- **THEN** "also pay" is disabled and says to fill Wants first

#### Scenario: Removing the want list clears also pay
- **WHEN** the viewer had ticked "also pay" on Sell, then unticks "Also open to swaps"
- **THEN** "also pay" is off, and the composer shows the tags without WTB

#### Scenario: Kind and lists on one page
- **WHEN** the viewer activates New post
- **THEN** the composer page shows the Swap, Sell and Buy choice and, once one is picked, its sides, with no second step

### Requirement: Post preview
The composer SHALL show the post as Trade will show it: its tags, Has (Selling for a sale side) and Wants, each with an Add objekts tile and up to 22 objekt thumbnails followed by "+N", and the Wants side's rules. A side held by one of the viewer's lists SHALL show that list's name; a side the composer made shows its role alone. "+N" SHALL open every objekt of that side in the All objekts sheet (see All objekts sheet in the composer). The preview SHALL follow every change as it happens.

#### Scenario: Preview follows picks
- **WHEN** the viewer picks Swap, adds 30 objekts to Has and the rule CC366 to Wants
- **THEN** the preview shows WTT, Has with 22 thumbnails and "+8", and Wants with the CC366 rule

#### Scenario: All objekts
- **WHEN** the viewer activates "+8"
- **THEN** a sheet rising from the bottom, as tall as Add objekts', shows all 30 objekts of Has

### Requirement: Description in the composer
The composer SHALL offer an optional description while the post's lead side (Selling, else Has, else Wants) is its own, saved with Post or Save, never at once, and shown under the post's sides on Trade. While the lead side follows a list, the composer SHALL say in the field's place which list the description comes from, with Edit list beside it (see Edit list beside the description note).

#### Scenario: Post with a description
- **WHEN** the viewer writes "cc366 only, no damaged copies" and posts
- **THEN** the post shows that text under its sides on Trade

#### Scenario: Edit keeps it
- **WHEN** the viewer opens Edit post on that post
- **THEN** the description field holds the text, and saving without touching it keeps it

#### Scenario: A new lead keeps it
- **WHEN** the viewer switches a Swap post with a description to Buy and saves without touching the description
- **THEN** the post still shows the description

#### Scenario: Post again shows it
- **WHEN** the viewer chooses Post again on a post taken off Trade
- **THEN** the description field holds the post's description

#### Scenario: Leave without posting
- **WHEN** the viewer changes the description of a posted post and leaves without saving
- **THEN** the post keeps its old description

#### Scenario: The lead side follows a list
- **WHEN** Has follows "spares" on a new Swap post and Wants is its own
- **THEN** no description field shows, and a note says the description comes from "spares", with Edit list beside it

### Requirement: All objekts sheet in the composer
The composer's All objekts sheet SHALL rise from the bottom at Add objekts' size: 88% of the viewport's height, and below `sm` all but its top 3rem. Its title SHALL read "All of {list}". Its description SHALL give the list's count. Add objekts' filter bar SHALL filter the list's objekts. Each card SHALL show its name and serial, in the list's order, and on a side that swaps the chip of its own ratio.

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

### Requirement: Remove what can't be transferred, in the preview
Under a have or sale side holding objekts that can't be transferred, the preview SHALL offer Remove, whose accessible name is "Remove 3 that can't be transferred" with their count. It SHALL open the remove confirmation for exactly those entries and remove only them; entries left out only because the profile no longer owns them SHALL stay. Closing the confirmation without removing SHALL return focus to Remove.

#### Scenario: A post's own have side
- **WHEN** the Has of the viewer's post `#P-007`, a post-only list, holds 12 objekts of which 3 can't be transferred, and the viewer activates Remove beside "3 not transferable, so they won't show on Trade." and confirms
- **THEN** those 3 leave the side, the other 9 stay, and the note under the side no longer counts them

#### Scenario: Cancel
- **WHEN** the viewer cancels the confirmation, by Cancel or Escape
- **THEN** focus is on Remove

#### Scenario: Only objekts no longer owned
- **WHEN** a side's left-out objekts are all ones the viewer's linked profiles no longer own, and every other one can be transferred
- **THEN** one line says how many are no longer the viewer's, and there is no remove button

### Requirement: Side settings in the composer
Each side SHALL show its settings beside the kind, under its name in the preview: Has and Selling their Cosmo profile (a choice only with several, default first, fixed once started) and Hide serials; Selling also its currency, needed before the side starts; Wants "Remove objekts I get in a trade", on at first. A side's setting SHALL save at once once the side is started. With no linked Cosmo profile, Has and Selling SHALL show none, nor a heading unless it follows a list.

#### Scenario: Two profiles
- **WHEN** the viewer with Cosmo profiles "rin" and "lynn" picks Swap, chooses "lynn" for Has and opens Add objekts
- **THEN** the sheet offers what "lynn" holds, and once something is added the profile shows as "lynn" with no choice

#### Scenario: Also open to swaps is the post's
- **WHEN** the viewer ticks "Also open to swaps" on Edit post and leaves without saving
- **THEN** the post stays Sell only

#### Scenario: Currency first
- **WHEN** the viewer picks Sell and has entered no currency
- **THEN** Add objekts and Copy from a list… on Selling are disabled, saying to enter a currency first

#### Scenario: Hide serials on a filled side
- **WHEN** Has holds objekts and the viewer ticks Hide serials
- **THEN** the setting is saved at once, and the post shows Has's copies as counts once posted

#### Scenario: No Cosmo profile
- **WHEN** a viewer with no linked Cosmo profile picks Sell
- **THEN** nothing is headed Sale beside the kind, and the preview's Sale side has Add objekts disabled with "Link a Cosmo profile first.", a link to linking one, said nowhere else

### Requirement: What Trade leaves out, in the preview
Under a picked have or sale side, the preview SHALL say how many of its objekts Trade will leave out because the viewer's linked profiles no longer own them or they can't be transferred (see Only what is still owned), or that none of them will show, in the lines of Why a side's objekts won't show is said once. It SHALL say nothing on a want side, or when every objekt will show. Post SHALL stay available.

#### Scenario: Some sold
- **WHEN** have list "spares" holds 30 objekts and the viewer has since sent 4 of them away
- **THEN** under "spares" the preview reads "4 no longer yours, so they won't show on Trade."
