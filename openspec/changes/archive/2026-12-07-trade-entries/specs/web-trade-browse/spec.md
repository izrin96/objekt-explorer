# Spec Delta

## MODIFIED Requirements

### Requirement: Your posts and Post a list
A signed-in viewer's posts SHALL be summarised above the feed in one row: the title Your posts, how many of them are listed, how many are idle, when the next bump is allowed while it is not, the one Bump control (see Bump), disabled until then, a Copy link control, a New post control that opens the post composer, and a control that shows or hides the posts. The row SHALL show on Browse; For you and a signed-out visitor SHALL keep a New post control above the feed in its place. Shown, each entry SHALL be one post and show:
- its tags, its kind (Swap, Sell or Buy) and its label (see Post label);
- each side with its role: Offering for a have side, Looking for for a want side, Selling for a sale side; a side held by one of the viewer's lists also names that list, linking to its list page;
- the option it carries: "Would also pay" on a Swap post that would, "Also on Market" on a Sell post;
- whether the post is listed or idle, and when it was last changed;
- a menu with Edit post, View post, Copy link and Take off Trade, and Delete post on a post made without lists (see Delete post).

The row's Copy link SHALL copy the viewer's person page (see `web-trade-person-pages`), `/trade/@<their handle>`, and each entry's menu SHALL also hold Copy link, copying that post's page, `/trade/@<their handle>/<anchor slug>`; each confirms with "Link copied" and the copied address. The row's Copy link SHALL be disabled while none of the posts is listed, the viewer is under a trade block, or the viewer has no linked Cosmo profile and so no handle, staying focusable and saying which reason applies. An entry's View post SHALL open that post's page in the same tab. An entry's View post and Copy link SHALL each be disabled in the same way while that post is idle, or for the same block or missing profile.

With no choice saved in this browser, the posts SHALL start shown when any of them is idle, and hidden otherwise. Showing or hiding them SHALL be remembered in this browser, and that choice SHALL win over the default. A viewer with no posts SHALL see the row say they have no posts on Trade, with New post. A signed-out visitor activating New post SHALL be sent to `/login?redirect=/trade`.

#### Scenario: New post on For you
- **WHEN** a signed-in viewer opens `/trade/for-you`
- **THEN** no Your posts row shows, and a New post control above the feed opens the composer

#### Scenario: Summary of six posts
- **WHEN** the viewer has six posts, one idle, and last bumped 2 days ago
- **THEN** the row reads Your posts with 5 listed and 1 idle, and its Bump control is enabled

#### Scenario: Bumped within the day
- **WHEN** the viewer has three posts and bumped an hour ago
- **THEN** the row reads Your posts with 3 listed and the next bump in 23 hours, and its Bump control is disabled

#### Scenario: Starts hidden when nothing is idle
- **WHEN** none of the viewer's posts is idle and they have never shown or hidden them
- **THEN** only the summary row is above the feed

#### Scenario: Starts shown when a post is idle
- **WHEN** one of the viewer's posts is idle and they have never shown or hidden them
- **THEN** the posts are listed under the summary row

#### Scenario: The choice is remembered
- **WHEN** the viewer hides the posts and later opens `/trade` again in the same browser, with a post now idle
- **THEN** the posts stay hidden, and the summary row still counts the idle post

#### Scenario: Post from the dialog
- **WHEN** the viewer, whose last post is `#P-004`, activates New post, picks Buy, adds two collections to Wants and posts
- **THEN** the post is on Trade and in matching, and appears under Your posts as `#P-005`, bumped just now

#### Scenario: Unbound have list
- **WHEN** a viewer with no linked Cosmo profile opens New post and picks Swap
- **THEN** the Has side's Add objekts and Copy from a list… are disabled with the reason shown, and the Wants side can be filled

#### Scenario: A Swap post entry
- **WHEN** the viewer's Swap post `#P-003` holds their lists "spares" and "binary hunt" and would also pay
- **THEN** its entry shows WTT and WTB, Swap, `#P-003`, Offering spares, Looking for binary hunt, and "Would also pay"

#### Scenario: A post made without lists
- **WHEN** the viewer's Swap post `#P-007` was made in the composer and would not also pay
- **THEN** its entry shows WTT, Swap, `#P-007`, Offering and Looking for, with no list link, and its menu holds Delete post

#### Scenario: Take down from the dialog
- **WHEN** the viewer chooses Take off Trade on a Sell post
- **THEN** its sale side leaves `/trade`, Market and For you

#### Scenario: Copy the link to all posts
- **WHEN** the viewer activates Copy link on the Your posts row with 3 listed posts
- **THEN** `/trade/@<their handle>` is copied, and opening it shows their row with the 3 posts

#### Scenario: Copy one post's link
- **WHEN** the viewer chooses Copy link in the menu of their listed Swap post anchored on "spares"
- **THEN** `/trade/@<their handle>/<spares slug>` is copied

#### Scenario: Copy link without a profile
- **WHEN** a viewer whose account links no Cosmo profile has a listed want post
- **THEN** the row's Copy link is disabled and says to link a Cosmo profile first

#### Scenario: Copy link under a trade block
- **WHEN** a viewer under a trade block opens Your posts
- **THEN** the row's Copy link is disabled and says a trade block hides their posts from Trade

#### Scenario: Copy link with every post idle
- **WHEN** every one of the viewer's posts is idle
- **THEN** the row's Copy link is disabled and says to bump first

#### Scenario: No posts
- **WHEN** a signed-in viewer has no posts
- **THEN** the row says they have no posts on Trade and offers New post

#### Scenario: View one post
- **WHEN** the viewer chooses View post in the menu of their listed Swap post anchored on "spares"
- **THEN** `/trade/@<their handle>/<spares slug>` opens, showing that post outlined

#### Scenario: View post on an idle post
- **WHEN** the viewer opens the menu of an idle post
- **THEN** View post and Copy link are disabled, each saying to bump first

### Requirement: Post composer
New post SHALL open the post composer, a page of its own (see Composer page), where the viewer picks what the post is for: Swap (WTT), Sell (WTS) or Buy (WTB), as one choice. Then they fill its sides, picking no list:
- Swap: a Has side, a Wants side, or both, and "I'd also pay for what I'm looking for", available only once Wants holds something;
- Sell: a Selling side, and "Also open to swaps"; with it ticked, optionally a Wants side for what the viewer would swap for, and "I'd also pay", available only once Wants holds something;
- Buy: a Wants side.

Each side is filled through Add objekts, Copy from a list… and, on Wants, Add rule (see Sides without lists). Post SHALL stay disabled until a side of the kind holds something or has been started. Before posting, the composer SHALL show the tags the post will carry and who it matches.

#### Scenario: Swap with both lists
- **WHEN** the viewer picks Swap, adds Lynn SCO #12 to Has and the rule CC366 to Wants, leaves "also pay" off and posts
- **THEN** one WTT post holds both sides, both are on Trade, Wants is open to swaps only, and the post is named by the viewer's next label

#### Scenario: Swap that would also pay
- **WHEN** the viewer picks Swap, adds the rule CC366 to Wants and ticks "also pay"
- **THEN** the composer shows WTT and WTB, says sellers with what they look for match them too, and posting saves Wants open to swaps or buying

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
- **THEN** no Wants side shows, and the composer says to tick "Also open to swaps" first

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

### Requirement: Composer list rules
The composer SHALL offer no list to pick or create: a new post's sides hold what the composer adds to them (see Sides without lists), and an existing post keeps the lists it holds (see Edit and take off a post). A list SHALL still be in one post at a time. Posting SHALL count as a bump of each side it puts on Trade (see Bump).

#### Scenario: List in another post
- **WHEN** want list "store hunt" is in the viewer's Buy post and they start a Swap post
- **THEN** nothing in the composer picks "store hunt", and Copy from a list… on Wants offers it as a source, leaving it in its Buy post

#### Scenario: Unbound have list
- **WHEN** the viewer copies their have list "loose", filed under no Cosmo profile, into Has
- **THEN** Has takes only the copies its profile holds of what "loose" lists, and "loose" stays off Trade

#### Scenario: Posting bumps
- **WHEN** the viewer, who last bumped 3 days ago, posts a new Buy post
- **THEN** Your posts shows the post bumped just now

### Requirement: Unpair in the composer
Editing an existing post into a kind that would not keep its lists' pair SHALL ask the viewer to unpair them before saving: they can unpair and keep the list in the post, or go back to a kind that keeps the pair. A new post's sides are never paired with another post's list.

#### Scenario: Paired list for a Buy post
- **WHEN** the viewer's Swap post holds only want list "binary hunt", which is paired with have list "spares", off Trade, and they switch it to Buy
- **THEN** the composer says the two are paired for swaps and a Buy post doesn't swap, and Save stays disabled until they unpair them or switch back

#### Scenario: Unpair and use it
- **WHEN** the viewer chooses Unpair and use it, then saves
- **THEN** "spares" is no longer linked to "binary hunt", and "binary hunt" is on Trade set to Buying only

#### Scenario: Paired list for a Swap post
- **WHEN** the viewer edits their Swap post holding "spares" and "binary hunt" and saves it as a Swap post
- **THEN** no prompt shows, and the two stay paired in the post

### Requirement: Edit and take off a post
Edit post SHALL open the composer on the post's kind and sides. A post made without lists keeps its own sides; an existing post keeps the lists it holds, named, with no way to swap one for another list. Saving SHALL apply the new choice. A side the edit removes SHALL leave the post: one of the viewer's lists leaves Trade, a have list taken out of a Swap post is unlinked from its want list, and a side the composer made is deleted with its objekts and rules. Take off Trade SHALL take every side of the post off Trade and off matching, and off Market for a sale side, keeping the post, so posting it again brings the same post back under the same label. Deleting one list of an existing pair SHALL leave a one-list Swap post.

#### Scenario: Take a Swap post off Trade
- **WHEN** the viewer takes their Swap post holding "spares" and "binary hunt" off Trade
- **THEN** both lists leave `/trade` and For you, and they stay paired

#### Scenario: Post it again
- **WHEN** the viewer takes Swap post `#P-007`, made in the composer, off Trade, then chooses Post again on it under Not on Trade in Your posts and posts
- **THEN** the composer opened on Swap with both sides as they were, and `#P-007` is back on Trade

#### Scenario: Drop the have list in Edit post
- **WHEN** the viewer edits the Swap post holding "spares" and "binary hunt", switches it to Buy and saves
- **THEN** "spares" leaves Trade and is no longer linked, and the post holds only "binary hunt"

#### Scenario: Remove a side of a new post
- **WHEN** the viewer edits Swap post `#P-007`, switches it to Buy, confirms removing Has and saves
- **THEN** the Has side's objekts are deleted, and `#P-007` is a Buy post

#### Scenario: Delete half a pair
- **WHEN** the viewer deletes have list "spares", which is in a Swap post with "binary hunt"
- **THEN** the post stays on Trade as a Swap post holding only "binary hunt"

### Requirement: Composer page
The composer SHALL be the page `/trade/new`. Edit post SHALL open it with `edit` naming the post, titled Edit post and starting on the post's kind and sides; Continue and Post again in Your posts SHALL open it on that post's kind and sides. Posting SHALL return the viewer to the page they came from, or Browse (see Leaving the composer). A signed-out visitor SHALL be sent to sign in and come back. A link whose `edit` names no post of the viewer's SHALL open a new post and say that the post is no longer on Trade or no longer theirs. A link naming one of the viewer's lists, as Post it made, SHALL open a new post on its kind with that side empty. A side deleted while the page is open SHALL empty, with a notice that it was deleted.

#### Scenario: From the list page
- **WHEN** the viewer activates Edit post on the Trade line of want list "binary hunt", in their Swap post with "spares"
- **THEN** `/trade/new` opens on Edit post for that post, and after Save the viewer is back on "binary hunt"

#### Scenario: Edit post
- **WHEN** the viewer activates Edit post on their Buy post `#P-002`
- **THEN** the page reads Edit post, starts on Buy with its Wants side, and saving updates that post

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/trade/new`
- **THEN** the browser is at `/login?redirect=/trade/new`

#### Scenario: Old edit link
- **WHEN** the viewer opens Edit post from a link to a post they have since taken apart
- **THEN** the page reads New post and says that post is no longer on Trade or no longer theirs

#### Scenario: Old Post it link
- **WHEN** the viewer opens a link from before this change that picks their have list "spares" for a Swap post
- **THEN** New post opens on Swap with Has empty, and "spares" is unchanged

#### Scenario: Picked list deleted
- **WHEN** the viewer has started Has on New post, deletes that post from Your posts in another tab and comes back
- **THEN** Has is empty, and a notice says a side was deleted

### Requirement: Leaving the composer
Beside Post, the composer SHALL offer Cancel, which returns to the page the viewer came from, or Browse. Leaving with a kind, option, description or side that differs from what the page opened on, by Cancel, a link or the browser, SHALL first ask "Leave without posting?" (on Edit post, "Leave without saving?"), saying the kind, options and description will be lost while objekts, rules and side settings are already saved; for a post not yet posted it SHALL say the post waits in Your posts. Keep editing stays. Post, Save, Take off Trade and Delete post leave without asking.

After Save on Edit post, or Take off Trade, a return to the edited post's own page SHALL go instead to the page of the post's new anchor list, or to Browse when the post is off Trade, since the old page would say the post is gone.

#### Scenario: Cancel with changed picks
- **WHEN** the viewer opened `/trade/new` from Browse, picks Swap, adds two objekts to Has and activates Cancel
- **THEN** a dialog asks "Leave without posting?" and says the post waits in Your posts, and Discard returns to Browse, where Your posts lists it as Not posted yet

#### Scenario: Cancel with nothing changed
- **WHEN** the viewer opens Edit post and activates Cancel without changing anything
- **THEN** the page they came from opens without a dialog

#### Scenario: New anchor
- **WHEN** the viewer opened Edit post from `/trade/@rin/spares` on the Swap post holding "spares" and "binary hunt", switches it to Buy and saves
- **THEN** the browser is at `/trade/@rin/<binary hunt slug>`

### Requirement: Post preview
The composer SHALL show the post as Trade will show it: its tags, Has (Selling for a sale side) and Wants, each with an Add objekts tile and up to 22 objekt thumbnails followed by "+N", the Wants side's rules, and who it matches. A side held by one of the viewer's lists SHALL show that list's name; a side the composer made shows its role alone. "+N" SHALL open every objekt of that side in the All objekts sheet (see All objekts sheet in the composer). The preview SHALL follow every change as it happens.

#### Scenario: Preview follows picks
- **WHEN** the viewer picks Swap, adds 30 objekts to Has and the rule CC366 to Wants
- **THEN** the preview shows WTT, Has with 22 thumbnails and "+8", and Wants with the CC366 rule

#### Scenario: All objekts
- **WHEN** the viewer activates "+8"
- **THEN** a sheet rising from the bottom, as tall as Add objekts', shows all 30 objekts of Has

### Requirement: Rules in the composer
The Wants side of the preview SHALL list its rules and offer Add rule, which SHALL open the list page's rule form in a side sheet. Adding a rule SHALL save it to the side at once, close the sheet and keep the composer's choices; leaving the composer SHALL keep the rule. Each listed rule SHALL carry a menu of the list page's rule actions: See objekts, which opens what the rule covers in a side sheet as the list page's grid shows it, held ones faded and loading a page at a time; Edit rule, which opens the list page's rule form for that rule in a side sheet; Turn into objekts; and Delete rule. Turn into objekts and Delete rule ask first as the list page does. Each change SHALL save at once and keep the choices. Closing a sheet SHALL return focus to the rule's menu button.

#### Scenario: Add a rule while posting
- **WHEN** the viewer picks Swap, activates Add rule on Wants and adds the rule CC366, any member
- **THEN** the sheet closes, the kind and sides are as before, and Wants lists the CC366 rule

#### Scenario: Leave without posting
- **WHEN** the viewer adds a rule to Wants on New post, then leaves without posting
- **THEN** the post waits in Your posts as Not posted yet with the rule, and nothing is on Trade

#### Scenario: Delete a rule while posting
- **WHEN** the viewer chooses Delete rule in the CC366 rule's menu and confirms
- **THEN** the rule leaves Wants, and the kind and sides are as before

#### Scenario: Edit a rule while posting
- **WHEN** the viewer chooses Edit rule in the CC366 rule's menu, adds SeoYeon as a priority member and saves
- **THEN** the sheet closes, and the rule on Wants carries SeoYeon

#### Scenario: Turn a rule into objekts while posting
- **WHEN** the viewer chooses Turn into objekts in the CC366 rule's menu and confirms
- **THEN** the rule leaves Wants, and its collections show there as objekts

#### Scenario: See a rule's objekts
- **WHEN** the viewer chooses See objekts in the CC366 rule's menu
- **THEN** a side sheet titled with the rule lists the collections it covers, the ones the viewer holds faded

#### Scenario: Rule limit
- **WHEN** Wants already holds 20 rules and the viewer adds another
- **THEN** it is refused with the same message as on the list page, and the composer keeps its choices

### Requirement: Edit list in the composer
On Edit post of an existing post, a side held by one of the viewer's lists SHALL offer Edit list beside the list's name, opening the list page's edit form for that list, with no Trade line (see `web-lists` Trade line in the list form). Saving SHALL apply to the list at once and keep the composer's choices; a rename SHALL show in the preview, and leaving the composer SHALL keep the edit. A refused save SHALL say why and keep the form's input. Closing the form SHALL return focus to Edit list. A side the composer made SHALL offer no Edit list: its settings sit beside the kind (see Side settings in the composer).

#### Scenario: Rename while posting
- **WHEN** the viewer edits their Swap post holding "spares" and "binary hunt", activates Edit list on Has and saves the name "spares 2"
- **THEN** the form closes, Has reads "spares 2", and the kind and options are as before

#### Scenario: No Trade line
- **WHEN** the viewer activates Edit list on want list "binary hunt", which is in their Swap post
- **THEN** the form shows no Trade line and offers neither Edit post nor Post it

#### Scenario: Leave without posting
- **WHEN** the viewer changes the description of "binary hunt" through Edit list, then leaves without saving
- **THEN** "binary hunt" keeps the new description, and its Trade state is as before

#### Scenario: Cancel
- **WHEN** the viewer opens Edit list on "spares" and cancels the form
- **THEN** "spares" is unchanged, the choices are as before, and focus is back on Edit list

#### Scenario: A side the composer made
- **WHEN** the viewer has started Has on New post
- **THEN** Has shows its role and count, and no Edit list

### Requirement: Add objekts in the composer
Every side of the preview SHALL start its thumbnails with an Add objekts tile, a side that holds nothing yet included, opening a page-wide sheet from the bottom where the viewer ticks several objekts or collections. Adding SHALL save them to the side at once, skipping what is already on it, then close the sheet, keep the composer's choices and show them on the side; leaving keeps them. A refused add SHALL say why and keep the sheet open with its ticks.

#### Scenario: Add while posting
- **WHEN** the viewer picks Swap, activates Has's Add objekts tile, ticks Lynn SCO #12 and Lynn SCO #30 and adds them
- **THEN** the sheet closes, the kind is as before, and Has shows the tile followed by both objekts

#### Scenario: Already on the list
- **WHEN** Wants holds the collection Lynn SCO and the viewer adds Lynn SCO and SeoYeon 204Z from Add objekts
- **THEN** Wants holds Lynn SCO once and SeoYeon 204Z once

#### Scenario: Leave without posting
- **WHEN** the viewer adds objekts to Has on New post, then leaves without posting
- **THEN** the post waits in Your posts as Not posted yet with them, and nothing is on Trade

#### Scenario: Nothing ticked
- **WHEN** the viewer opens Add objekts and ticks nothing
- **THEN** Add is disabled

### Requirement: Add objekts on Edit post
When a side is already on Trade, which only a side of the post being edited can be, Add objekts SHALL say so and that what it adds shows there straight away. A side started during the edit SHALL get no such note.

#### Scenario: List already on Trade
- **WHEN** the viewer edits their Swap post `#P-004` and opens Add objekts on Has
- **THEN** the sheet says Has is on Trade and added objekts show there straight away

#### Scenario: List picked during the edit
- **WHEN** the viewer edits their Buy post `#P-002`, switches it to Swap and opens Add objekts on the empty Has
- **THEN** the sheet has no on-Trade note

## REMOVED Requirements

### Requirement: Lists as dropdowns
**Reason**: The composer picks no list: a new post's sides hold what the composer adds, and an existing post keeps its lists (Composer list rules).
**Migration**: Fill a side through Add objekts, Copy from a list… or Add rule (Sides without lists).

### Requirement: New list in the composer
**Reason**: A side needs no list of the viewer's; the composer makes the side's own list on its first edit (Sides without lists).
**Migration**: Start the side from the composer; a list for the list page is made on `/list`.

### Requirement: New list form
**Reason**: The composer opens no list form; a side's profile, currency and other settings sit beside the kind (Side settings in the composer).
**Migration**: Set them in the composer's side settings.

### Requirement: Copy a list in the composer
**Reason**: A copy no longer becomes a list of its own; Copy from a list… adds a list's objekts to the side (Copy from a list into a side).
**Migration**: Use Copy from a list… on the side; Copy as new list stays on `/list` (`web-lists`).

### Requirement: Composer copy form
**Reason**: Replaced by the Copy from a list dialog, which adds to the side and asks for no name, type or binding (Copy from a list into a side).
**Migration**: Use Copy from a list… on the side.

### Requirement: Copy a list without a Cosmo profile
**Reason**: Covered by Side settings in the composer: without a linked Cosmo profile a Has or Selling side cannot start, by Add objekts or by Copy from a list….
**Migration**: None; the Wants side stays available.

## ADDED Requirements

### Requirement: Sides without lists
A new post's side SHALL hold objekts and rules of its own, in a list made for that post alone, which no list page or list menu shows (see `web-lists` A post's own lists). The side's first Add objekts, Copy from a list… or Add rule SHALL make it; until then the side shows those three and holds nothing. A kind or "Also open to swaps" change that drops a side holding objekts or rules SHALL ask first; on a post not yet posted the side's objekts and rules are deleted at once.

#### Scenario: First add makes the side
- **WHEN** the viewer picks Swap on New post and adds Lynn SCO #12 to Has
- **THEN** Has holds Lynn SCO #12, and no new list shows on `/list` or in the My lists menu

#### Scenario: Kind change drops a filled side
- **WHEN** the viewer has added three objekts to Has and switches to Buy
- **THEN** the composer asks to remove Has and its 3 objekts; Remove deletes them and shows Buy, and Cancel keeps Swap

#### Scenario: Kind change with an empty side
- **WHEN** the viewer picks Swap, adds nothing and switches to Sell
- **THEN** the composer shows Sell without asking

### Requirement: Side settings in the composer
Each side SHALL show its settings beside the kind: Has and Selling their Cosmo profile (a choice only with several, the default first, fixed once the side is started) and Hide serials; Selling its currency, needed before the side starts, and "Also open to swaps"; Wants "Remove objekts I get in a trade", on at first. A change on a started side SHALL save at once. Without a linked Cosmo profile, Has and Selling SHALL say why they can't be filled.

#### Scenario: Two profiles
- **WHEN** the viewer with Cosmo profiles "rin" and "lynn" picks Swap, chooses "lynn" for Has and opens Add objekts
- **THEN** the sheet offers what "lynn" holds, and once something is added the profile shows as "lynn" with no choice

#### Scenario: Currency first
- **WHEN** the viewer picks Sell and has entered no currency
- **THEN** Add objekts and Copy from a list… on Selling are disabled, saying to enter a currency first

#### Scenario: Hide serials on a filled side
- **WHEN** Has holds objekts and the viewer ticks Hide serials
- **THEN** the setting is saved at once, and the post shows Has's copies as counts once posted

#### Scenario: No Cosmo profile
- **WHEN** a viewer with no linked Cosmo profile picks Sell
- **THEN** Selling says a linked Cosmo profile is needed, links to linking one, and offers no Add objekts

### Requirement: Description in the composer
The composer SHALL offer an optional description for a post made without lists, saved with Post or Save, never at once, and shown under the post's sides on Trade. An existing post's descriptions SHALL stay its lists' own, edited through Edit list.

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

### Requirement: Copy from a list into a side
Copy from a list… on a side SHALL open a dialog offering the viewer's own lists of every type, each with its type, lists in a post included. Picking one SHALL say how many objekts or collections Copy will add and how many it leaves out, before Copy. Copy SHALL add them to the side once each, keeping what the side holds and its settings. Prices SHALL carry only from a sale list to Selling, ratios only between lists of one type, and rules only from a want list to Wants.

#### Scenario: Fill Has from a have list
- **WHEN** the viewer opens Copy from a list… on Has, picks have list "spares" holding 12 copies bound to the same profile, and copies
- **THEN** Has holds the 12 copies, "spares" is unchanged, and the dialog had said 12 would be added

#### Scenario: Copying twice
- **WHEN** the viewer copies want list "binary hunt", which holds a rule, into Wants twice
- **THEN** Wants holds the rule once, and the dialog never offered Wants' own list as the source

#### Scenario: What the side already holds
- **WHEN** Wants holds Lynn SCO and the viewer copies want list "binary hunt", which holds Lynn SCO and SeoYeon 204Z
- **THEN** the dialog says 1 will be added, and Wants holds each once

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

### Requirement: Post label
Each post SHALL carry its owner's running number, shown as its label: `#P-` and at least three digits (`#P-001`, `#P-042`, `#P-1000`). A number SHALL never be used again by its owner, even after its post is deleted. A post made without lists SHALL be named by its label wherever a post is named: Offer on, notifications, reports and share previews.

#### Scenario: Next number
- **WHEN** the viewer's posts so far are numbered up to 4 and they post a new Swap post
- **THEN** it is `#P-005`

#### Scenario: Deleted number
- **WHEN** the viewer deletes `#P-005` and posts again
- **THEN** the new post is `#P-006`

#### Scenario: Named by its label
- **WHEN** a user makes an offer on rin.trades's post `#P-007`, made without lists
- **THEN** the builder's Offer on reads `#P-007`

### Requirement: Labels on Trade posts
Every post on Trade SHALL show its label once, after its tags, in monospace. A side held by one of its owner's lists SHALL keep that list's name beside its role, linking to the list page, as before. A side of a post made without lists SHALL show its role alone and link to no list page; its All of a list sheet and the menu's Show all item SHALL name the role and the label.

#### Scenario: An existing post
- **WHEN** a visitor sees rin.trades's Swap post `#P-003` holding have list "spares" and want list "wants"
- **THEN** it reads WTT, `#P-003`, then HAVE · spares and WANT · wants, each name linking to its list page

#### Scenario: A post made without lists
- **WHEN** a visitor sees rin.trades's Swap post `#P-007`, made in the composer
- **THEN** it reads WTT, `#P-007`, then HAVE and WANT with their counts, and no strip label links to a list page

#### Scenario: Show all on a post made without lists
- **WHEN** the visitor opens that post's ⋯ menu and chooses Show all for Have
- **THEN** the item reads "Show all: Have", and the sheet is titled with Have and `#P-007`

### Requirement: Not on Trade in Your posts
Your posts SHALL list, under Not on Trade, each post made without lists that is not posted yet, as Not posted yet with how much each side holds, and each one taken off Trade, by its label. Each SHALL offer Continue, or Post again for one taken off, which opens the composer on its kind and sides, and Delete post. Nothing SHALL delete them on its own. An existing post taken off Trade SHALL not be listed.

#### Scenario: A post not yet posted
- **WHEN** the viewer added 3 objekts to Has on New post and left without posting
- **THEN** Your posts lists, under Not on Trade, "Not posted yet" with Has 3, Continue and Delete post

#### Scenario: Continue
- **WHEN** the viewer chooses Continue on it
- **THEN** the composer opens on Swap with Has holding the 3 objekts

#### Scenario: Taken off Trade
- **WHEN** the viewer takes `#P-007`, made in the composer, off Trade
- **THEN** Your posts lists `#P-007` under Not on Trade with Post again and Delete post

#### Scenario: Only posts not yet posted
- **WHEN** the viewer has no post on Trade and one post not yet posted
- **THEN** the row says they have no posts on Trade, offers New post, and lists the one under Not on Trade

### Requirement: Delete post
Edit post of a post made without lists, and Your posts' menu for such a post, posted or not, SHALL offer Delete post, which asks first, then deletes the post with its objekts and rules: it leaves Trade, Market and matching, and its label is not used again. An existing post SHALL offer no Delete post; its lists are deleted on `/list` as before.

#### Scenario: Delete from Edit post
- **WHEN** the viewer opens Edit post on `#P-007`, chooses Delete post and confirms
- **THEN** `#P-007` leaves Trade and Your posts, and the viewer is back where they came from

#### Scenario: Delete a post not yet posted
- **WHEN** the viewer chooses Delete post on a post under Not on Trade and confirms
- **THEN** it leaves Your posts, and its objekts and rules are gone

#### Scenario: An existing post
- **WHEN** the viewer opens Edit post on their Swap post holding "spares" and "binary hunt"
- **THEN** it offers Take off Trade and no Delete post
