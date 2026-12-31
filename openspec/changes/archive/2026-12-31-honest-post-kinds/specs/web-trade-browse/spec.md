# web-trade-browse

## MODIFIED Requirements

### Requirement: Open to other offers on a post
A post's Want SHALL hold the item "Open to other offers", which its owner keeps or removes, for every post kind, with or without a want list. The composer SHALL not let it be removed from a post that takes swaps while Wants holds nothing (see Open to other offers stays while a swap post wants nothing). With it the post is open: an offer on it MAY give any objekt. Without it the post is closed: gives SHALL be collections on its want list, and with no want list it takes only a top-up (see `web-trade-offers` Recipients who take only what they want). A save that does not send the item, as from an older tab, SHALL keep the stored state.

#### Scenario: Older tab
- **WHEN** a composer tab opened before the item existed saves an edit of a closed post
- **THEN** the post stays closed

### Requirement: Open to other offers in the composer
The composer's preview SHALL show the item on the post's Want, with Remove except as Open to other offers stays while a swap post wants nothing says; once it is removed, a line saying the post takes only what's on Want (with no want list, or Wants empty: no objekts in offers, only a top-up) and a button Add "Open to other offers". A post kind with no Wants side, Sell without "Also open to swaps", SHALL show a Want holding only the item. It is not a switch, and the settings column SHALL hold nothing about it.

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

### Requirement: Saving the item from the composer
The item SHALL be saved with Post or Save, never at once, and sent only when the viewer changed it and the change still stands (see Open to other offers stays while a swap post wants nothing), so a save that leaves it alone keeps the stored state. New post, and Continue of a post not yet posted, SHALL start with the item; Edit post and Post again SHALL show the post's own state. A post not yet posted SHALL not keep a removed item. Removing or adding it counts as a change when leaving the composer.

#### Scenario: Left before posting
- **WHEN** the viewer adds objekts to Has and to Wants on New post, removes "Open to other offers" and leaves, confirming, then chooses Continue in Your posts
- **THEN** the composer opens with both sides holding their objekts and Wants holding "Open to other offers"

#### Scenario: Post again
- **WHEN** the viewer takes a closed post made in the composer off Trade and chooses Post again
- **THEN** Wants shows the line that the post takes only what's on Want, and posting without touching it keeps the post closed

#### Scenario: Swap to Buy
- **WHEN** the viewer switches a closed Swap post to Buy, removes Has and saves without touching the item
- **THEN** the Buy post keeps its label and is still closed

#### Scenario: Leaving after a change
- **WHEN** the viewer removes "Open to other offers" on Edit post and goes back without saving
- **THEN** the composer asks first, and leaving keeps the post open

## ADDED Requirements

### Requirement: Open to other offers stays while a swap post wants nothing
While the post takes swaps (a Swap post, or Sell with "Also open to swaps") and Wants holds no objekt and no rule, an open post's item SHALL show with no Remove, and a line SHALL say to add objekts to Wants to take only those, or to make a Sell post to take only money. A removal not yet saved SHALL not apply while the post is in that state, so the item shows again; it SHALL apply again if Wants is filled in the same visit. While Wants is still loading, Remove SHALL be disabled, and a post with a removal not yet saved SHALL not be sent. A post stored closed SHALL stay closed in that state, with its line and Add, until its owner adds the item back.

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
