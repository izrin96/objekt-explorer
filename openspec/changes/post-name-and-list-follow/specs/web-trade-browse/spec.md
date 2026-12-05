# Spec Delta

## MODIFIED Requirements

### Requirement: Your posts and Post a list
A signed-in viewer's posts SHALL be summarised above the feed in one row: the title Your posts, how many of them are listed, how many are idle, when the next bump is allowed while it is not, the one Bump control (see Bump), disabled until then, a Copy link control, a New post control that opens the post composer, and a control that shows or hides the posts. The row SHALL show on Browse; For you and a signed-out visitor SHALL keep a New post control above the feed in its place. Shown, each entry SHALL be one post and show:
- its tags, its kind (Swap, Sell or Buy), its name when it has one, and its label (see Post label and Names on Trade posts);
- each side with its role: Offering for a have side, Looking for for a want side, Selling for a sale side; a side held by one of the viewer's lists, as a post that follows a list holds it, also names that list, linking to its list page;
- the option it carries: "Would also pay" on a Swap post that would, "Also on Market" on a Sell post;
- whether the post is listed or idle, and when it was last changed;
- a menu with Edit post, View post, Copy link, Take off Trade and Delete post (see Delete post).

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
- **WHEN** the viewer's Swap post `#P-003` follows their lists "spares" and "binary hunt" and would also pay
- **THEN** its entry shows WTT and WTB, Swap, `#P-003`, Offering spares, Looking for binary hunt, and "Would also pay"

#### Scenario: A post made without lists
- **WHEN** the viewer's Swap post `#P-007` was made in the composer and would not also pay
- **THEN** its entry shows WTT, Swap, `#P-007`, Offering and Looking for, with no list link, and its menu holds Delete post

#### Scenario: A named post entry
- **WHEN** the viewer's Swap post `#P-022`, made in the composer, is named "Spare SeoYeons"
- **THEN** its entry shows WTT, Swap, "Spare SeoYeons" and then `#P-022` muted

#### Scenario: A named post that follows lists
- **WHEN** the viewer named their Swap post `#P-003`, which follows "spares" and "binary hunt", "Old binary"
- **THEN** its entry shows Swap, "Old binary", `#P-003`, Offering spares and Looking for binary hunt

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

### Requirement: Composer list rules
A side SHALL hold what the composer adds to it (see Sides without lists) or follow one of the viewer's lists (see Follow a list in the composer); no other list is picked. A list SHALL be in at most one post on Trade at a time, and a post's sides SHALL hold two different lists. Posting SHALL count as a bump of each side it puts on Trade (see Bump).

#### Scenario: List in another post
- **WHEN** want list "store hunt" is in the viewer's Buy post `#P-002` on Trade and they start a Swap post
- **THEN** Follow a list… on Wants lists "store hunt" disabled with "On Trade in your post `#P-002`", and Copy from a list… on Wants offers it as a source, leaving it in its Buy post

#### Scenario: Unbound have list
- **WHEN** the viewer copies their have list "loose", filed under no Cosmo profile, into Has
- **THEN** Has takes only the copies its profile holds of what "loose" lists, and "loose" stays off Trade

#### Scenario: Posting bumps
- **WHEN** the viewer, who last bumped 3 days ago, posts a new Buy post
- **THEN** Your posts shows the post bumped just now

### Requirement: Unpair in the composer
Saving a post, new or edited, in a kind that would not keep the pair of a list it follows SHALL ask the viewer to unpair the two before saving: they can unpair and keep the list in the post, or go back to a kind that keeps the pair. A side holding its own objekts is never paired with another post's list.

#### Scenario: Paired list for a Buy post
- **WHEN** the viewer's Swap post holds only want list "binary hunt", which is paired with have list "spares", off Trade, and they switch it to Buy
- **THEN** the composer says the two are paired for swaps and a Buy post doesn't swap, and Save stays disabled until they unpair them or switch back

#### Scenario: Unpair and use it
- **WHEN** the viewer chooses Unpair and use it, then saves
- **THEN** "spares" is no longer linked to "binary hunt", and "binary hunt" is on Trade set to Buying only

#### Scenario: Paired list for a Swap post
- **WHEN** the viewer edits their Swap post holding "spares" and "binary hunt" and saves it as a Swap post
- **THEN** no prompt shows, and the two stay paired in the post

#### Scenario: Following a paired list on a new post
- **WHEN** the viewer picks Buy on New post and follows want list "binary hunt", paired with "spares" off Trade
- **THEN** the composer asks to unpair them before Post, as on Edit post

### Requirement: Edit and take off a post
Edit post SHALL open the composer on any post's kind, name and sides, each side switchable between its own objekts and a list (see Switching a side). Saving SHALL apply the choice. A side the edit removes SHALL leave the post: a followed list leaves Trade, stays the viewer's and is unlinked from the half that stays; an own side is deleted with its objekts and rules. Take off Trade SHALL take every side off Trade, matching and Market, keeping the post and its label for Post again. Deleting one list of a pair SHALL leave a one-list Swap post.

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

#### Scenario: Name an older post
- **WHEN** the viewer opens Edit post on their Swap post `#P-003`, made before posts could be made without lists, types "Old binary" and saves
- **THEN** the post reads "Old binary" beside `#P-003`, its lists, their names and its bump unchanged

### Requirement: Composer page
The composer SHALL be the page `/trade/new`: Edit post opens it with `edit` naming the post, titled Edit post; Continue and Post again open it on that post's kind and sides. Posting SHALL return where the viewer came from, or Browse. A signed-out visitor SHALL sign in and come back. An `edit` naming no post of the viewer's SHALL open a new post saying so. A link naming one of the viewer's lists SHALL open a new post with that side following it. A side deleted meanwhile SHALL empty, with a notice.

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
- **WHEN** the viewer opens a link from before posts were made without lists that picks their have list "spares" for a Swap post
- **THEN** New post opens on Swap with Has following "spares", and nothing is saved until Post

#### Scenario: Picked list deleted
- **WHEN** the viewer has started Has on New post, deletes that post from Your posts in another tab and comes back
- **THEN** Has is empty, and a notice says a side was deleted

#### Scenario: Followed list deleted
- **WHEN** Has follows "spares" on New post and the viewer deletes "spares" on `/list` in another tab, then comes back
- **THEN** Has is empty, and a notice says a side was deleted

### Requirement: Leaving the composer
Beside Post, the composer SHALL offer Cancel, returning where the viewer came from, or Browse. Leaving with a kind, option, name, description or side changed SHALL first ask "Leave without posting?" (Edit post: "Leave without saving?"): the kind, options, name, description and followed lists are lost, while objekts, rules and side settings are saved; a post not yet posted waits in Your posts, or, with no side of its own, nothing is saved. Keep editing stays. Post, Save, Take off Trade and Delete post leave without asking.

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

#### Scenario: Leave with only followed sides
- **WHEN** the viewer picks Buy on New post, follows "store hunt" on Wants and activates Cancel
- **THEN** the dialog says nothing of the post is saved and the lists stay as they are, and after Discard Your posts lists nothing new

#### Scenario: Leave with a typed name
- **WHEN** the viewer opens Edit post, types a name and activates Cancel
- **THEN** a dialog asks "Leave without saving?", and Discard leaves the post's name as it was

### Requirement: Edit list in the composer
A side following one of the viewer's lists, on any post, SHALL offer Edit list beside the list's name, opening the list's edit form with no Trade line (see `web-lists` Trade line in the list form). Saving SHALL apply to the list at once, keep the composer's choices and survive leaving; a rename shows in the preview. A refused save SHALL say why and keep the input. Closing the form SHALL return focus to Edit list. A side of the post's own SHALL offer no Edit list: its settings sit beside the kind.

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
- **THEN** "spares" is unchanged, the choices are as before, and focus is back on Edit list

#### Scenario: A side the composer made
- **WHEN** the viewer has started Has on New post
- **THEN** Has shows its role and count, and no Edit list

#### Scenario: A followed side on New post
- **WHEN** the viewer follows "spares" on Has on New post
- **THEN** Has shows "spares" with Edit list, in place of its profile and Hide serials

### Requirement: Sides without lists
A side SHALL hold objekts and rules of its own, in a list made for that post alone that no list page or list menu shows (see `web-lists` A post's own lists), unless it follows a list. Its first Add objekts, Copy from a list… or Add rule SHALL make it; until then the side offers those and Follow a list…, and holds nothing. A kind or "Also open to swaps" change that drops a side holding objekts or rules SHALL ask first; on a post not yet posted they are deleted at once.

#### Scenario: First add makes the side
- **WHEN** the viewer picks Swap on New post and adds Lynn SCO #12 to Has
- **THEN** Has holds Lynn SCO #12, and no new list shows on `/list` or in the My lists menu

#### Scenario: Kind change drops a filled side
- **WHEN** the viewer has added three objekts to Has and switches to Buy
- **THEN** the composer asks to remove Has and its 3 objekts; Remove deletes them and shows Buy, and Cancel keeps Swap

#### Scenario: Kind change with an empty side
- **WHEN** the viewer picks Swap, adds nothing and switches to Sell
- **THEN** the composer shows Sell without asking

#### Scenario: Kind change drops a followed side
- **WHEN** Has follows "spares" and the viewer switches to Buy
- **THEN** the composer shows Buy without asking, and "spares" is unchanged

### Requirement: Description in the composer
The composer SHALL offer an optional description while the post's lead side (Selling, else Has, else Wants) is its own, saved with Post or Save, never at once, and shown under the post's sides on Trade. While the lead side follows a list, the composer SHALL say the post shows that list's description, changed through Edit list.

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
- **THEN** no description field shows, and a note says the post shows the description of "spares", with Edit list to change it

### Requirement: Labels on Trade posts
Every post on Trade SHALL show, after its tags, its name when it has one, then its label in monospace, muted (see Names on Trade posts). A side held by one of its owner's lists SHALL keep that list's name beside its role, linking to the list page. A side of the post's own SHALL show its role alone and link to no list page; its All of a list sheet and the menu's Show all item SHALL name the role, and the sheet the post's name and label.

#### Scenario: An existing post
- **WHEN** a visitor sees rin.trades's Swap post `#P-003` holding have list "spares" and want list "wants"
- **THEN** it reads WTT, `#P-003`, then HAVE · spares and WANT · wants, each name linking to its list page

#### Scenario: A post made without lists
- **WHEN** a visitor sees rin.trades's Swap post `#P-007`, made in the composer
- **THEN** it reads WTT, `#P-007`, then HAVE and WANT with their counts, and no strip label links to a list page

#### Scenario: Show all on a post made without lists
- **WHEN** the visitor opens that post's ⋯ menu and chooses Show all for Have
- **THEN** the item reads "Show all: Have", and the sheet is titled with Have and `#P-007`

#### Scenario: A named post
- **WHEN** a visitor sees rin.trades's Swap post `#P-022`, made in the composer and named "Spare SeoYeons"
- **THEN** it reads WTT, "Spare SeoYeons", then `#P-022` muted, and Show all for Have opens a sheet titled Have · Spare SeoYeons `#P-022`

#### Scenario: A named post that follows a list
- **WHEN** a visitor sees rin.trades's Swap post `#P-003`, named "Old binary", whose Has follows "spares" and whose Wants is its own
- **THEN** it reads WTT, "Old binary", `#P-003`, then HAVE · spares linking to its list page, and WANT with its count

### Requirement: Not on Trade in Your posts
Your posts SHALL list under Not on Trade each post not yet posted, as Not posted yet with how much each of its own sides holds, and each post with every side off Trade, by its name and label, whatever its sides hold. A followed side SHALL read Follows and the list's name. Each SHALL offer Continue, or Post again, which opens the composer on its kind and sides, and Delete post. Nothing SHALL delete them on its own.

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

#### Scenario: A post that follows lists, taken off
- **WHEN** the viewer takes Swap post `#P-003`, which follows "spares" and "binary hunt", off Trade
- **THEN** Not on Trade lists `#P-003` with Follows spares and Follows binary hunt, Post again and Delete post

#### Scenario: Post again on a post that follows a list
- **WHEN** the viewer chooses Post again on that post and posts
- **THEN** the composer opened on Swap with both sides following their lists, and `#P-003` is back on Trade

### Requirement: Delete post
Edit post, and Your posts' menu and Not on Trade items, SHALL offer Delete post on every post, posted or not. It SHALL ask first, saying what goes and what stays, then delete the post: it leaves Trade, Market, matching and Your posts, its label is not used again, its own sides' objekts and rules are deleted, and each list it follows stays the viewer's, off Trade and no longer paired by the post.

#### Scenario: Delete from Edit post
- **WHEN** the viewer opens Edit post on `#P-007`, chooses Delete post and confirms
- **THEN** `#P-007` leaves Trade and Your posts, and the viewer is back where they came from

#### Scenario: Delete a post not yet posted
- **WHEN** the viewer chooses Delete post on a post under Not on Trade and confirms
- **THEN** it leaves Your posts, and its objekts and rules are gone

#### Scenario: An existing post
- **WHEN** the viewer deletes their Swap post `#P-003`, which follows "spares" and "binary hunt"
- **THEN** `#P-003` leaves Trade and Your posts, and "spares" and "binary hunt" stay on `/list` with their objekts, no longer paired

#### Scenario: A post with a followed side and its own
- **WHEN** the viewer deletes Swap post `#P-009`, whose Has follows "spares" and whose Wants is its own with a rule
- **THEN** the dialog says the post's own objekts and rules are deleted and "spares" stays; after it, Wants and its rule are gone and "spares" is off Trade on `/list`

#### Scenario: The label after a delete
- **WHEN** the viewer deletes `#P-003`, then follows "spares" in a new post and posts
- **THEN** the new post takes the viewer's next label, not `#P-003`

## ADDED Requirements

### Requirement: Post name
The composer SHALL offer an optional name for every post, new or edited, posts made before posts could be made without lists included, saved with Post or Save, never at once. A name SHALL be one line of at most 60 characters; spaces at its ends are dropped, and an empty field saves no name. Clearing the field and saving SHALL remove the name. Names need not be unique, and every viewer sees them.

#### Scenario: Name a new post
- **WHEN** the viewer types "Spare SeoYeons" as the name of a new Swap post and posts
- **THEN** the post reads "Spare SeoYeons" beside its label on Trade and in Your posts

#### Scenario: Too long
- **WHEN** the viewer types a 61st character into the name
- **THEN** the field holds 60 characters and says names hold up to 60

#### Scenario: One line
- **WHEN** the viewer pastes "Spare\nSeoYeons" into the name
- **THEN** the field holds "Spare SeoYeons"

#### Scenario: Clear a name
- **WHEN** the viewer empties the name on Edit post of "Spare SeoYeons" `#P-022` and saves
- **THEN** the post reads `#P-022` alone

#### Scenario: Post again keeps it
- **WHEN** the viewer chooses Post again on "Spare SeoYeons" `#P-022`, taken off Trade
- **THEN** the name field holds "Spare SeoYeons", and posting keeps it

#### Scenario: Two posts with one name
- **WHEN** the viewer names two posts "Spares"
- **THEN** both save, and they read "Spares" `#P-004` and "Spares" `#P-009`

### Requirement: Names on Trade posts
Wherever a post's label shows, the post's name SHALL show before it when the post has one: post blocks on Browse, For you and the person and post pages, Your posts and its Not on Trade items, the post's ⋯ menu's accessible name, the sheet of a side of the post's own, the composer's reasons naming another post, and chat post cards (see `web-chat`). A post without a name SHALL show its label alone, as before. Where a post is named through its lead list's name, the label SHALL stay.

#### Scenario: Menu name
- **WHEN** a screen reader user reaches the ⋯ menu of "Spare SeoYeons" `#P-022`
- **THEN** it is announced as more actions for the post "Spare SeoYeons" `#P-022`

#### Scenario: Unnamed post
- **WHEN** a visitor sees rin.trades's unnamed post `#P-007`
- **THEN** it reads its tags and `#P-007`, as before

#### Scenario: Offer on keeps the label
- **WHEN** kaede.k makes an offer on "Spare SeoYeons" `#P-022`, made in the composer
- **THEN** the builder's Offer on reads `#P-022`

### Requirement: Follow a list in the composer
Each side SHALL offer Follow a list… while the viewer has a list of that side's type (have for Has, sale for Selling, want for Wants). It SHALL list those lists; one that cannot go on Trade, or is on Trade in another post with itself or its pair, SHALL stay listed, disabled with its reason. A followed side SHALL be the list: it shows the list's name and what it holds, and what the viewer adds to or removes from the list shows on the post at once.

#### Scenario: Follow a have list
- **WHEN** the viewer picks Swap on New post, chooses Follow a list… on Has and picks have list "spares", bound to a Cosmo profile
- **THEN** Has reads Follows spares with its objekts, and after Post the post's Has side is "spares"

#### Scenario: The list changes later
- **WHEN** the viewer adds SeoYeon 204Z to "spares" on its list page after posting
- **THEN** the post's Has side shows SeoYeon 204Z on the next load, with no edit of the post

#### Scenario: Adding from the composer
- **WHEN** Has follows "spares" and the viewer adds Lynn SCO #12 through Has's Add objekts
- **THEN** "spares" holds Lynn SCO #12 on its list page too

#### Scenario: Unbound list
- **WHEN** the viewer opens Follow a list… on Has and owns have list "loose", filed under no Cosmo profile
- **THEN** "loose" is listed disabled, saying a have list needs a Cosmo profile to go on Trade

#### Scenario: Only lists of the side's type
- **WHEN** the viewer opens Follow a list… on Wants
- **THEN** only their want lists are listed, and none of the lists their posts made for themselves

#### Scenario: No list to follow
- **WHEN** the viewer owns no want list
- **THEN** Wants offers no Follow a list…

#### Scenario: Follow in place of an own side
- **WHEN** Has holds 3 objekts of its own on New post and the viewer follows "spares" on Has
- **THEN** the composer asks to remove Has and its 3 objekts first; Remove deletes them and Has follows "spares", and Cancel keeps Has as it was

#### Scenario: Two composer tabs follow one list
- **WHEN** the viewer follows "spares" on Has in two New post tabs and adds a rule to Wants in each
- **THEN** each tab's Wants holds only its own rule

### Requirement: Switching a side
A followed side SHALL offer Stop following, which asks first: Keep a copy makes the side the post's own, holding a copy of what the list holds then, rules included for a want list; Start empty leaves the side empty. The list SHALL stay as it is either way, and on Edit post it SHALL leave the post at Save. Following another list SHALL replace the followed one.

#### Scenario: Keep a copy
- **WHEN** Has follows "spares", holding 12 copies, and the viewer chooses Stop following, then Keep a copy
- **THEN** Has holds the 12 copies as its own, and "spares" is unchanged

#### Scenario: Start empty
- **WHEN** the viewer chooses Stop following, then Start empty
- **THEN** Has is empty, offering Add objekts, Copy from a list… and Follow a list…

#### Scenario: Stop following on Edit post
- **WHEN** the viewer edits Swap post `#P-003`, stops following "spares" on Has with Keep a copy, and saves
- **THEN** `#P-003`'s Has is its own copy, and "spares" is off Trade on `/list`

#### Scenario: Follow another list
- **WHEN** the viewer edits Swap post `#P-003`, whose Has follows "spares", follows "spares 2" on Has and saves
- **THEN** Has is "spares 2", and "spares" is off Trade and no longer paired

### Requirement: A followed list's earlier post
When a list the viewer follows was in a post now off Trade, Follow a list… SHALL say so, naming that post, and posting SHALL bring that post back: its label, its name and whatever it held on its other side unless the composer replaces it. A deleted post SHALL never come back.

#### Scenario: Brought back
- **WHEN** the viewer took Buy post "Store run" `#P-004`, following "store hunt", off Trade, then follows "store hunt" on Wants in a new Buy post
- **THEN** the dialog says "store hunt" was the post "Store run" `#P-004` and posting brings it back, and after Post `#P-004` "Store run" is on Trade
