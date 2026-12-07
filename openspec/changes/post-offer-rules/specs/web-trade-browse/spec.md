## MODIFIED Requirements

### Requirement: Make offer on a post
Each row that shows Message SHALL also offer Make offer. It opens the offer builder for the person, addressed to the row's lead post's own list: the have list of a pair, or the post's only list. You get SHALL ask from one of the person's have and sale lists on Trade, the post chosen under Offer on, which opens on the post the row's matches came from, else the row's lead post when it is a have or sale list, else the person's first such list (see `web-trade-offers` Choosing the post and Where Offer on opens); when they have none, You get asks for nothing.

The builder SHALL open with the viewer's matches with the person already added, chosen from those the row counts under the current Compare with list by the rule the row's chip follows (see `web-trade-offers` Matches added when the builder opens), and with none when the row has no match. Add SHALL open the full picker.

A person with no linked Cosmo profile has no Trade handle and so no offer page (see `web-trade-person-pages` Trade handle), and an offer to them could never be accepted. For them, Make offer SHALL show disabled, staying focusable, and say that offers need a linked Cosmo profile, which they have not linked yet; activating it SHALL say the same. It SHALL never be left out without a reason while Message shows.

#### Scenario: From a WTT post
- **WHEN** a user activates Make offer on rin.trades's row, whose lead post is the have list "doubles" with the most matches, and rin.trades also has the sale list "spares" on Trade
- **THEN** the builder opens addressed to rin.trades, Offer on reads "doubles" and offers "spares", and You get's picker lists the entries of "doubles" only

#### Scenario: WTB post
- **WHEN** a user activates Make offer on a row whose only post is a WTB post wanting HaSeul 302Z open to swaps, and holds a sendable copy of it on a have list
- **THEN** the builder opens with that copy under You give and the line "Added 1 you give from your match", You give's picker lists the copy as picked, and You get's picker asks from the one of the person's have and sale lists chosen under Offer on, or has no Add button when they have none

#### Scenario: Row with no match
- **WHEN** a user activates Make offer on a row with no header sentence, since nothing matches
- **THEN** the builder opens with nothing under You give or You get

#### Scenario: Person with no Cosmo profile
- **WHEN** a signed-in user sees the row of hana, whose account links no Cosmo profile and whose only post is a want list
- **THEN** the row shows Message and a disabled Make offer, and focusing or activating Make offer says that offers need a linked Cosmo profile, which hana hasn't linked yet

## ADDED Requirements

### Requirement: Open to other offers on a post
A post's Want SHALL hold the item "Open to other offers", which its owner keeps or removes, for every post kind, with or without a want list. With it the post is open: an offer on it MAY give any objekt. Without it the post is closed: gives SHALL be collections on its want list, and with no want list it takes only a top-up (see `web-trade-offers` Recipients who take only what they want). A save that does not send the item, as from an older tab, SHALL keep the stored state.

#### Scenario: Older tab
- **WHEN** a composer tab opened before the item existed saves an edit of a closed post
- **THEN** the post stays closed

### Requirement: Open to other offers in the composer
The composer's preview SHALL show the item on the post's Want, with Remove, whether or not Wants holds anything yet; once it is removed, a line saying the post takes only what's on Want (with no want list, or Wants empty: no objekts in offers, only a top-up) and a button Add "Open to other offers". A post kind with no Wants side, Sell without "Also open to swaps", SHALL show a Want holding only the item. It is not a switch, and the settings column SHALL hold nothing about it.

#### Scenario: New post
- **WHEN** the viewer opens New post and picks Swap
- **THEN** Wants holds "Open to other offers"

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

### Requirement: Saving the item from the composer
The item SHALL be saved with Post or Save, never at once, and sent only when the viewer changed it, so a save that leaves it alone keeps the stored state. New post, and Continue of a post not yet posted, SHALL start with the item; Edit post and Post again SHALL show the post's own state. A post not yet posted SHALL not keep a removed item. Removing or adding it counts as a change when leaving the composer.

#### Scenario: Left before posting
- **WHEN** the viewer adds objekts to Has on New post, removes "Open to other offers" and leaves, confirming, then chooses Continue in Your posts
- **THEN** the composer opens with Has holding the objekts and Wants holding "Open to other offers"

#### Scenario: Post again
- **WHEN** the viewer takes a closed post made in the composer off Trade and chooses Post again
- **THEN** Wants shows the line that the post takes only what's on Want, and posting without touching it keeps the post closed

#### Scenario: Swap to Buy
- **WHEN** the viewer switches a closed Swap post to Buy, removes Has and saves without touching the item
- **THEN** the Buy post keeps its label and is still closed

#### Scenario: Leaving after a change
- **WHEN** the viewer removes "Open to other offers" on Edit post and goes back without saving
- **THEN** the composer asks first, and leaving keeps the post open

### Requirement: Offer rule shown on a post
Every post SHALL say on its Want, to every viewer, signed out and its owner included, wherever the post block shows (Trade rows and the person and post pages; a chat post card is not the post block and shows nothing about it), which gives it takes: an open post shows the item "Open to other offers"; a closed post shows "Takes only what's on Want", or, with no want list, "Takes no objekts in offers, only a top-up". A post with no want list SHALL show its Want for this alone.

#### Scenario: Visitor sees the item
- **WHEN** a signed-out viewer opens rin.trades's post page for "doubles", which is open, with the want list "hunting"
- **THEN** the post's Want shows "Open to other offers" beside "hunting"

#### Scenario: Open with no want list
- **WHEN** rin.trades's "extras", posted alone, is open
- **THEN** the post shows a Want holding only "Open to other offers"

#### Scenario: Closed
- **WHEN** a signed-out viewer opens rin.trades's post page for "doubles", which is closed, with the want list "hunting"
- **THEN** the post reads "Takes only what's on Want" beside "hunting", and no "Open to other offers"

#### Scenario: Closed with no want list
- **WHEN** rin.trades's "extras", posted alone, is closed
- **THEN** the post reads "Takes no objekts in offers, only a top-up"

### Requirement: Offer rule in Your posts
Your posts SHALL give a closed post, on Trade or taken off it, its line ("Takes only what's on Want", or with no want list "Takes no objekts in offers, only a top-up") beside its other details, and SHALL say nothing for an open post or one not yet posted.

#### Scenario: Your posts
- **WHEN** rin.trades opens Your posts with `#P-004` closed and `#P-005` open on Trade, and `#P-002`, closed, taken off Trade
- **THEN** the rows of `#P-004` and `#P-002` read "Takes only what's on Want", and the row of `#P-005` says nothing about it

### Requirement: Offer rule carried over
When posts took the item, every post of a user who had "Only offers with what I want" on SHALL be closed, and every other post open, so no post takes or refuses a give it did not before.

#### Scenario: Setting carried to every post
- **WHEN** a user had Only offers with what I want on and has the posts "doubles" and "looking for"
- **THEN** after the change both posts are closed, and Edit post shows no "Open to other offers" on either

#### Scenario: Setting off carried
- **WHEN** a user had Only offers with what I want off
- **THEN** after the change every post of theirs is open

### Requirement: Offer rule through post writes
A post SHALL keep its state through Edit post, whatever lists it swaps or drops, and through Take off Trade and Post again. A split post, as by unpairing, SHALL leave both posts in its state. Posts merged by a save that does not send the item, as from a composer tab loaded before posts were made without lists, SHALL be closed if either was closed. Any other new post, such as one first posted from the composer without touching the item, or one from the list form, SHALL start open.

#### Scenario: Unpaired
- **WHEN** the owner unpairs "doubles" from "hunting" while that post is closed
- **THEN** the post led by "doubles" and the Buy post "hunting" are both closed

#### Scenario: Merged
- **WHEN** a composer tab loaded before posts were made without lists pairs "doubles", which is open, with the Buy post "hunting", which is closed
- **THEN** the merged post led by "doubles" is closed

#### Scenario: New list on Trade
- **WHEN** the owner creates a have list with Show on Trade from the list form
- **THEN** its post is open

#### Scenario: A post first posted
- **WHEN** a user who had Only offers with what I want on posts a new post from the composer without touching "Open to other offers"
- **THEN** the post is open, and their older posts stay closed
