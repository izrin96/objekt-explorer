# web-trade-for-you Specification

## Purpose
The account-wide trade match view on `apps/web` at `/trade/for-you`: who the user could trade with across all their have, sale and want lists, ranked by how mutual the trade is, using current ownership.

## Requirements

### Requirement: Account-wide matches
Trade SHALL match the signed-in user, one person at a time, against the other accounts whose listed have, sale or want lists (discoverable and not idle; see `web-trade-browse` Order and idle posts) overlap the user's have, sale and want lists. This drives the header sentences and list counts on Browse and For you, Any, Mutual and Mutual N (see `web-trade-browse`). An idle list SHALL not count toward its owner. A have list, and a sale list open to swaps, count against a want list open to swaps, and every sale list counts against a want list open to buying: a want list open to swaps only never matches a sale list set to Sell only, and one set to buying only never matches a have list (see `web-lists`). The user's own lists count whether or not they are discoverable, except a post's own list while its side is off Trade (see A post's lists off Trade leave its owner's matches). A list in more than one post SHALL count toward its owner through each of its listed posts the user has not hidden, with what any of those posts' Open to allows. The user's own list SHALL count with what any of its posts on Trade allows, or with its own Open to while it is on none. Matching SHALL use the user's have and sale lists, never everything their wallet holds: owning an objekt does not mean it is up for trade. A have or sale list SHALL take part only while it is bound to one of its owner's Cosmo profiles, since Trade checks that profile's holdings. Want lists always take part. The user's own account SHALL never be matched. Every list that takes part counts toward the one-way counts, but Can swap counts only inside one linked pair of the user's and one of the person's (see `web-trade-browse` Matches to the signed-in viewer). Want-list alerts SHALL use the same rules for which of another account's lists take part (see `web-notifications` Want-list alerts).

#### Scenario: Matches across lists
- **WHEN** a user has two have lists and one want list, and a person's discoverable lists overlap two of them
- **THEN** the person's row counts the matched objekts from both of the user's lists in one header sentence

#### Scenario: Held but not on a have list
- **WHEN** the user holds SeoYeon 204Z but it is on none of their have lists, and a person wants it
- **THEN** SeoYeon 204Z does not count toward that person

#### Scenario: Unbound have list
- **WHEN** the user's only have list is not bound to a Cosmo profile, and a person wants a collection on it
- **THEN** that collection does not count toward the person, and Compare with does not offer the list

#### Scenario: Buying-only want list on a row
- **WHEN** the user's only want list is set to Buying only, and a person's have list and sale list each hold a different collection on it
- **THEN** the person's row counts only the sale list's collection as one they have that the user wants

#### Scenario: No lists
- **WHEN** a signed-in user with no want list and no bound have list opens `/trade`
- **THEN** there is no Matches control and no line about lists (see `web-trade-browse` Matches to the signed-in viewer); the For you tab shows, and opening it says that nothing can match yet, with New want list

#### Scenario: Opened from Browse
- **WHEN** the user follows a link to `/trade?person=<id>`, which leads to that person's page
- **THEN** that person's row shows with every post, counted against all of the user's lists

#### Scenario: Idle list
- **WHEN** a person's only have list overlapping the user's wants is idle
- **THEN** it does not count toward that person, and the person is not listed on For you through it

#### Scenario: Signed out
- **WHEN** a visitor without a session opens `/trade/@<handle>`
- **THEN** that person's row shows with no counts

#### Scenario: Trade opens Browse
- **WHEN** a signed-in user opens `/trade`
- **THEN** the browser stays at `/trade` and shows the Browse feed

#### Scenario: Alerts follow the same lists
- **WHEN** a person's have list holding a collection on the user's want list is left out of For you because the user hid that person
- **THEN** a new entry on that have list creates no want-list alert for the user

#### Scenario: Sell or swap counts both ways
- **WHEN** the user's want list is open to swaps only and linked to their bound have list, and a person's sale list, open to swaps, holds 2 collections on it while the person's want list, linked to that sale list, asks for 1 on the user's bound have list
- **THEN** the person's row reads "You can swap 1", and the person is listed under Can swap

#### Scenario: Can swap stays inside one post
- **WHEN** a person's have list holds a collection on the user's want list "doubles hunt", linked to have list "jiwoo spares", and the person wants a collection on the user's have list "yooyeon spares", linked to a different want list
- **THEN** the person's row counts both directions, and the person is listed under One way, not Can swap

#### Scenario: A list in two posts
- **WHEN** rin.trades's want list "Looking for" is the want side of two Swap posts, one set to Swaps only and one to Swaps or buying, and the user's bound sale list, set to Sell only, holds a collection on it
- **THEN** rin.trades's row counts that collection as one the user has that rin.trades wants

### Requirement: Current ownership
An entry on a have or sale list SHALL count toward a match only while its owner can trade it:
- an entry for a specific objekt counts only while one of the owner's linked Cosmo addresses holds that objekt and it is transferable;
- an entry for a collection counts only while one of those addresses holds a transferable copy.

This applies to both the other person's entries and the user's own. Counts, Mutual, its order and Mutual N SHALL use the counts after this check. Entries left out this way SHALL not be shown (see `web-trade-browse` Only what is still owned).

#### Scenario: Sold objekt
- **WHEN** a person's have list still lists Mayu 203Z but none of their linked addresses holds a copy
- **THEN** Mayu 203Z does not count toward that person and is not shown in their row

#### Scenario: Not transferable
- **WHEN** the only copy a person holds is not transferable
- **THEN** it does not count and is not shown

#### Scenario: Ranked on what is still owned
- **WHEN** person A's lists overlap the user's 5 ⇄ 5 but only 1 ⇄ 5 is still owned, and person B's overlap 3 ⇄ 3, all owned
- **THEN** under Mutual, B's row is listed above A's, and A's row reads "You can swap 1"

### Requirement: Hide a partner
The user SHALL be able to hide a person:
- from the ⋯ menu of that person's row.

A hidden person's row SHALL leave Browse and For you at once, and a toast SHALL offer Undo. A hidden person SHALL not count toward Mutual, Mutual N, the list-header counts or want-list alerts.

When the user has hidden anyone or any post, Browse's footer note SHALL say that posts they hid, and posts from people they hid, aren't shown, and offer Hidden. Hidden SHALL open a dialog listing Hidden people, each with Unhide, and Hidden posts (see Hide a post). Account's Hidden on Trade page (`/account/hidden`) SHALL list Hidden people and Hidden posts too, each under its own heading.

#### Scenario: Hide and unhide
- **WHEN** the user activates Hide on rin.trades's row, and later unhides rin.trades from the footer note's Hidden dialog
- **THEN** rin.trades's row leaves the feed at once, and returns after unhiding

#### Scenario: Undo
- **WHEN** the user hides rin.trades from their row and activates Undo on the toast
- **THEN** rin.trades is not hidden, and their row is listed again

### Requirement: Hide a post
A signed-in user SHALL be able to hide one of another person's posts through Hide post in that post's ⋯ menu on Browse and For you, without hiding the person. The post SHALL leave the feed at once, and a toast SHALL offer Undo. Their own posts SHALL offer no Hide post. A hide SHALL follow the post through pairing, unpairing, editing and Take off Trade:

- when two posts become one, it SHALL hide the post they form;
- when the owner edits the post, it SHALL stay with the edited post, whichever of its lists the edit swaps or drops, and a list the edit takes out SHALL not be hidden when it is posted again on its own;
- when the post's want list is paired with another list, it SHALL stay with the post of the have or sale list, and the want list's new post SHALL not be hidden;
- when the post's have or sale list moves into another post, it SHALL go with that list;
- when the post's have or sale list is deleted while its want list is on Trade, it SHALL stay with the want list's post.

A hide SHALL last until the user unhides it, the post ends, or it comes back (see A hidden post comes back). A post ends when every list in it is deleted, or when its have or sale list is deleted while its want list is off Trade. A list posted again after its hidden post ended SHALL not be hidden.

#### Scenario: Hide one post
- **WHEN** rin.trades has two posts on Browse and the user activates Hide post on the first
- **THEN** that post leaves rin.trades's row at once, the second post stays and becomes the row's lead post, and a toast offers Undo

#### Scenario: Undo a post hide
- **WHEN** the user hides a post and activates Undo on the toast
- **THEN** the post is listed again in its place

#### Scenario: Own post
- **WHEN** the user opens the ⋯ menu on one of their own posts
- **THEN** it offers no Hide post

#### Scenario: Hidden Buy post is paired
- **WHEN** the user hid rin.trades's Buy post "Looking for", and rin.trades then pairs "Looking for" with their have list "Binary dupes"
- **THEN** the post "Binary dupes · Looking for" is hidden on Browse and For you

#### Scenario: Hidden pair is unpaired
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", and rin.trades edits it to take "Looking for" out, then posts "Looking for" as a Buy post of its own
- **THEN** the post "Binary dupes" stays hidden, and the Buy post "Looking for" is listed on Browse

#### Scenario: Hidden Buy post is paired, then unpaired
- **WHEN** the user hid rin.trades's Buy post "Looking for", rin.trades paired it with "Binary dupes", and later edits that post to take "Looking for" out and posts "Looking for" as a Buy post again
- **THEN** the post "Binary dupes" stays hidden, "Looking for" is listed on Browse, and `/account/hidden` names "Binary dupes"

#### Scenario: Hidden post joins another post
- **WHEN** the user hid rin.trades's post "Binary dupes", rin.trades takes it off Trade, and then edits their Buy post "Looking for" on Browse into a Swap post with "Binary dupes"
- **THEN** the post "Binary dupes · Looking for" is hidden on Browse and For you, and `/account/hidden` lists it once

#### Scenario: Have list of a hidden post moves to another post
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", and rin.trades's later edits leave "Looking for" a post of its own on Trade and "Binary dupes" paired with their want list "Wishlist"
- **THEN** the post "Binary dupes · Wishlist" is hidden, and "Looking for" is listed on Browse

#### Scenario: Edit post swaps the have list of a hidden post
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", and rin.trades edits that post to swap "Binary dupes" for their have list "Extras"
- **THEN** the post "Extras · Looking for" stays hidden on Browse and For you, and `/account/hidden` lists it once

#### Scenario: Edit post drops the have list of a hidden post
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", and rin.trades edits that post into a Buy post of "Looking for" alone
- **THEN** the Buy post "Looking for" stays hidden on Browse and For you, and "Binary dupes" is not hidden when rin.trades posts it again on its own

#### Scenario: The want list is paired elsewhere
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", and rin.trades creates have list "Extras" paired with "Looking for"
- **THEN** the post "Binary dupes" stays hidden, and the post "Extras · Looking for" is listed on Browse once on Trade

#### Scenario: A list taken out by an edit is posted again
- **WHEN** rin.trades swapped "Binary dupes" out of a post the user hid, and later posts "Binary dupes" on its own
- **THEN** the post "Binary dupes" is listed on Browse with Hide post in its menu

#### Scenario: One half of a hidden pair leaves Trade
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", and later only "Looking for" is on Trade, still paired with "Binary dupes"
- **THEN** "Looking for" stays hidden on Browse and For you

#### Scenario: The hidden list is deleted
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", "Looking for" is on Trade, and rin.trades deletes "Binary dupes"
- **THEN** the Buy post "Looking for" stays hidden on Browse and For you, and `/account/hidden` names it "Looking for"

#### Scenario: The have list is deleted with the want list off Trade
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", "Looking for" is off Trade, rin.trades deletes "Binary dupes", and later posts "Looking for" as a Buy post
- **THEN** the hide ends, it leaves `/account/hidden`, and "Looking for" is listed on Browse

#### Scenario: The other list is deleted
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", and rin.trades deletes "Looking for"
- **THEN** "Binary dupes" stays hidden

### Requirement: Hidden posts leave matching
A post the user hid SHALL take no part in the user's Trade. Its lists SHALL not count toward the header sentences, list counts, Any, Mutual or Mutual N, and SHALL not be shown on Browse or For you. Browse and For you SHALL leave out exactly the posts whose lists matching leaves out. When every post of a person is hidden, the person's row SHALL leave both feeds. Hiding a post SHALL not hide its owner's other posts, unless the owner pairs one with it, and unhiding the owner SHALL not unhide the post. A list that is also in a post the user did not hide SHALL keep counting, and SHALL keep showing, through that post.

#### Scenario: Only the hidden post stops counting
- **WHEN** rin.trades's two posts each match the user's want list, and the user hides one
- **THEN** rin.trades's row counts only the other post's matches, and Mutual and Mutual N count rin.trades by that post alone

#### Scenario: Last post hidden
- **WHEN** the user hides rin.trades's only post
- **THEN** rin.trades's row leaves Browse and For you

#### Scenario: Person hidden and unhidden
- **WHEN** the user hides a post of rin.trades, then hides rin.trades and later unhides them
- **THEN** rin.trades's row returns without the hidden post

#### Scenario: Feed and matching agree after a pair
- **WHEN** the user hid rin.trades's Buy post "Looking for", and rin.trades then pairs it with "Binary dupes", whose entries match the user's want list
- **THEN** the post "Binary dupes · Looking for" is not shown on Browse or For you, and neither list counts toward the user's counts, Any, Mutual or Mutual N

#### Scenario: Feed and matching agree with one half on Trade
- **WHEN** the user hid rin.trades's post "Binary dupes · Looking for", and only "Looking for" is on Trade again, still paired with "Binary dupes"
- **THEN** "Looking for" is neither shown on Browse nor counted in matching, and its ⋯ menu on rin.trades's person page offers Unhide post

#### Scenario: A list also in a post the user did not hide
- **WHEN** rin.trades's have list "Binary dupes" is in two posts, its entries match the user's want list, and the user hides the first post
- **THEN** the second post still shows on Browse and For you, and "Binary dupes" still counts toward rin.trades's row through it

### Requirement: Hidden posts list
The Hidden dialog and Account's Hidden on Trade page SHALL list the posts the user hid, newest hide first, once each however many of a post's lists the user hid. Each SHALL name the lists paired in the post now, on Trade or off, and its owner as a partner card names them (see Partner identity), link to the post page, and offer Unhide. Unhide SHALL bring the post back to Browse and For you. With no hidden post, the list SHALL say so and say that Hide post is in a post's ⋯ menu.

#### Scenario: Unhide from Account
- **WHEN** the user opens `/account/hidden` and activates Unhide on a hidden post of rin.trades
- **THEN** the post leaves the list, and is listed again on rin.trades's row on Browse

#### Scenario: No hidden posts
- **WHEN** the user has hidden no post and opens `/account/hidden`
- **THEN** the Hidden posts section says no post is hidden and that Hide post is in a post's ⋯ menu

#### Scenario: A hidden post that was paired since
- **WHEN** the user hid rin.trades's Buy post "Looking for", rin.trades then paired it with "Binary dupes", and the user opens `/account/hidden`
- **THEN** the entry is named "Binary dupes · Looking for" by the profile "Binary dupes" is bound to, its link opens that post's page, and Unhide lists the post again on Browse

#### Scenario: Two hides on one post
- **WHEN** the user hid rin.trades's Buy post "Looking for" and their post "Binary dupes", and rin.trades then pairs the two
- **THEN** `/account/hidden` lists "Binary dupes · Looking for" once, and its Unhide lists the post again on Browse

#### Scenario: A hidden post off Trade
- **WHEN** rin.trades takes every list of a post the user hid off Trade
- **THEN** the entry stays in the list, and Unhide removes it

### Requirement: Partner identity
A partner card SHALL be headed by the Cosmo nickname of the address their best-matching list is bound to. When that address has no nickname it SHALL be headed by the shortened address, and only when no matched list is bound to an address SHALL it use the account's default profile, else the account's display name (see `web-cosmo-link` Default profile). Want-list alerts SHALL name a partner the same way. When the partner's matched lists are bound to more than one address, the card SHALL name the others as well. The card SHALL show the account's avatar. Its name SHALL link to the partner's profile, followed by Discord and Twitter badges when the partner has chosen to show socials.

#### Scenario: Bound nickname
- **WHEN** a partner's matched list is bound to the Cosmo address with nickname "rinrin"
- **THEN** the card is headed "rinrin"

#### Scenario: Bound address without a nickname
- **WHEN** a partner's best-matching list is bound to an address whose Cosmo profile has no nickname
- **THEN** the card is headed by that address shortened, as in `0x9ca6…8b0d`, and links to its profile

#### Scenario: No bound address
- **WHEN** a partner's matched lists are bound to no address, and their default profile is "rin.alt"
- **THEN** the card is headed "rin.alt"

#### Scenario: No profile at all
- **WHEN** a partner has no linked Cosmo profile
- **THEN** the card is headed by the account's display name

#### Scenario: No bound address and a private default
- **WHEN** a partner's matched lists are bound to no address, and their default profile was private before this change
- **THEN** the card is headed by that default profile

### Requirement: Freshness
Matching SHALL reflect the user's own list changes on the next load. Other accounts' changes SHALL appear:
- within 5 minutes in Mutual, its order, Mutual N, and the order of For you's Mutual and One way sections under Any (see `web-trade-browse` Matches and Compare with);
- on the next load in the header sentences and list counts.

A row SHALL say how fresh it is with the time of its newest post (see `web-trade-browse` Trade card). It SHALL not show when the matches were worked out.

The time SHALL be relative, rendered by the browser, in the sans face. It SHALL carry its full date and time as its machine-readable value.

#### Scenario: Own edit
- **WHEN** the user adds a collection to their want list and returns to Browse
- **THEN** posts holding that collection are counted and ringed

#### Scenario: One way order catches up
- **WHEN** sodalove adds 6 collections the user wants to their have list, and the user reloads For you 5 minutes later
- **THEN** sodalove's row has moved up in One way by their new count

#### Scenario: Partner updated
- **WHEN** rin.trades last changed one of their listed lists 2 hours ago, later than any bump
- **THEN** rin.trades's row reads "updated 2h ago" after its list count

### Requirement: Message a partner
Message on a person's row, on Browse or For you, SHALL follow `web-trade-browse` Message a post's owner: it opens the conversation with a post card for the row's lead post, carrying the match when the person matches the viewer. A person who doesn't take messages SHALL show "Not taking messages" in place of Message and Make offer.

#### Scenario: From For you
- **WHEN** the user activates Message on nakyoung.cards's row on For you, whose lead post is their have list with the most matches
- **THEN** the conversation with nakyoung.cards opens, with a post card for that have list carrying the match

### Requirement: Blocks and trade blocks
Matching SHALL leave out people the user blocked, people who blocked the user, and people under an active trade block. Their posts SHALL not be listed on Browse, and they SHALL not count toward Mutual N. The ⋯ menu of each person's row SHALL offer Block and Report (see `web-trade-browse` Trade card).

#### Scenario: Blocked partner
- **WHEN** the user has blocked kaede.k
- **THEN** kaede.k's posts are not listed, kaede.k is not counted in Mutual N, and kaede.k's person page shows that they have nothing on Trade right now

### Requirement: Make offer to a partner
Make offer on a person's row, on Browse or For you, SHALL follow `web-trade-browse` Make offer on a post: it opens the offer builder addressed to the person and the row's lead post, with the row's matches already added by the rule the row's chip follows (see `web-trade-offers` Matches added when the builder opens), You get's matches outside a Can swap pair taken from one of the person's posts (see `web-trade-offers` Row matches from one post).

#### Scenario: Prefilled overlap
- **WHEN** a user activates Make offer on rin.trades's row on For you, which reads "They have 5 you want · You have 3 they want" with no Can swap mark: rin.trades has 3 the user wants on have list "doubles" and 2 on sale list "spares", open to swaps, and the user has 3 on rin.trades's want list "wants"
- **THEN** the builder opens addressed to rin.trades and "doubles", with the 3 from "doubles" under You get, nothing under You give, Offer on reading "doubles", and the line "Added from doubles: 3 you get": after taking You get from one post, the 3 under You give do not beat it

#### Scenario: Can swap under Compare with
- **WHEN** For you shows Can swap with Compare with set to the user's have list "doubles", and the user activates Make offer on kaede.k's row
- **THEN** You give holds only the matches from "doubles" inside the pair the row's Can swap counts

### Requirement: Partner reputation
Each person's row SHALL show the person's reputation line (see `web-verified-trades`) beside their name.

#### Scenario: Row
- **WHEN** the user sees kaede.k's row, and kaede.k has 8 completed trades
- **THEN** the row shows "8 verified" with kaede.k's positive share

### Requirement: Old For you address
`/trade/for-you` is the For you tab (see `web-trade-browse` Matches and Compare with). It SHALL also accept the parameters of For you links from before the merge into Browse, mapping them in place:
- `match=mutual` stays `match=mutual`;
- `match=they_have` or `match=they_want` becomes `match=any`;
- `list` is kept as `list`;
- `partner`, like `person`, leads to that person's page (see `web-trade-person-pages` Old person links).

Unknown or unparsable values SHALL be dropped. The For you rules then apply: a signed-out visitor is sent to sign in, a signed-in viewer without a list that takes part in Trade is sent to `/trade`, and a `list` the viewer can't use reads as All my lists.

#### Scenario: Notification link
- **WHEN** a signed-in user with want list "binary hunt" opens `/trade/for-you?list=binary-hunt` from an older notification
- **THEN** For you opens on Any, and Compare with names "binary hunt"

#### Scenario: One-way view
- **WHEN** a signed-in user opens `/trade/for-you?match=they_want&list=spares`
- **THEN** the browser is at `/trade/for-you?match=any&list=spares`

#### Scenario: Partner link
- **WHEN** a signed-in user opens `/trade/for-you?match=mutual&partner=<rin.trades's id>`
- **THEN** the browser is at `/trade/@rin.trades`

#### Scenario: Signed out
- **WHEN** a visitor without a session opens `/trade/for-you?list=spares`
- **THEN** the browser is at `/login`, which returns them to `/trade/for-you?list=spares` after signing in

### Requirement: Matched through your rules
When a partner's objekts match the viewer's want lists only through the viewer's rules, the list's count ("N you want") SHALL name them in its "Matched with your lists" popover: under each want list, one line per rule it matched through, "via rule", the rule's label and how many collections. Nothing SHALL be listed under the strips. The header sentence SHALL add how many of the swap needs the viewer's rules: the swap takes the collections wanted by hand first, so only what they leave short counts, and nothing is added when they cover the swap. Objekts matched by an objekt the viewer added by hand SHALL NOT be counted under a rule.

#### Scenario: Two through rules
- **WHEN** rin.trades has Lynn CC366 and Kaede CC118, which the viewer's want list "binary hunt" wants only through its rules CC366, any member, and Cream02 FCO 3rd
- **THEN** rin.trades's row reads "You can swap 2 · both through your rules", and the count's popover lists "binary hunt" with "via rule CC366 · any member 1" and "via rule Cream02 · FCO · 3rd 1"

#### Scenario: Collections by hand cover the swap
- **WHEN** rin.trades has 3 collections the viewer wants, 2 added by hand and 1 only through a rule, and the two can swap 1
- **THEN** the row reads "You can swap 1" with nothing about rules

#### Scenario: Wanted by hand too
- **WHEN** the viewer's list also holds Lynn CC366 as an objekt
- **THEN** Lynn CC366 is not counted under the CC366 rule

#### Scenario: Many through rules
- **WHEN** a partner's sale list holds 35 objekts the viewer wants only through one rule
- **THEN** nothing shows under the strips, and the popover reads that rule with 35

### Requirement: A hidden post comes back
A hidden post SHALL be unhidden, within the time a want-list alert takes, when its owner adds an entry by hand after the hide that matches a list of the user who hid it, other than a post's own list while its side is off Trade, in either direction, by the rules a want-list alert pairs lists with. The match SHALL be real when it is read: the offering side can trade a copy, whether or not the wanting side already holds one. The user's alert settings SHALL not change this. The Hidden dialog and Account's Hidden page SHALL say so.

#### Scenario: A new objekt the user wants
- **WHEN** the user hid rin.trades's post, and rin.trades then adds SeoYeon 204Z, which is on the user's want list and which rin.trades holds, to that post's have list
- **THEN** the post is no longer hidden, and is listed again on Browse and For you

#### Scenario: A new want the user has
- **WHEN** the user hid rin.trades's post, and rin.trades then adds Nien 205Z, which is on the user's bound have list and held by the user, to that post's want list
- **THEN** the post is no longer hidden

#### Scenario: Entries from before the hide
- **WHEN** the user hides a post that already holds SeoYeon 204Z, which is on their want list
- **THEN** the post stays hidden

#### Scenario: Nothing that matches
- **WHEN** the owner of a hidden post adds an objekt that is on none of the user's lists
- **THEN** the post stays hidden

#### Scenario: An entry a rule adds
- **WHEN** a rule on the hidden post's want list starts to want a collection the user offers, with nothing added by the owner
- **THEN** the post stays hidden

#### Scenario: Alerts switched off
- **WHEN** the user has want-list alerts off, and the owner of a post they hid adds an objekt on their want list
- **THEN** the post is no longer hidden, and no alert is created

#### Scenario: Already held
- **WHEN** the owner of a hidden post adds an objekt on the user's want list of which the user already holds a copy
- **THEN** the post is no longer hidden, as for an objekt the user does not hold yet

#### Scenario: Not owned yet
- **WHEN** the owner of a hidden post adds an objekt on the user's want list that the owner does not hold, and receives it 3 hours later
- **THEN** the post is unhidden once the owner holds it, within 24 hours of the entry

#### Scenario: An entry on the list the user did not hide
- **WHEN** the user hid rin.trades's Buy post "Looking for", rin.trades then paired it with "Binary dupes", and later adds SeoYeon 204Z, which is on the user's want list and which rin.trades holds, to "Binary dupes"
- **THEN** the post "Binary dupes · Looking for" is no longer hidden, and is listed again on Browse and For you

#### Scenario: A hidden post does not come back through it
- **WHEN** the user hid rin.trades's post, and rin.trades adds Nien 205Z, which rin.trades holds and which is only on the Wants of the user's off-Trade `#P-017`, to that post's have list
- **THEN** the post stays hidden and no alert is created

### Requirement: A post's lists off Trade leave its owner's matches

A post's own list (see `web-lists` A post's own lists) SHALL count toward the user's own matches only while its side is on Trade. While it is off, it SHALL count nowhere the user's lists are matched: rows and counts, Compare with, Can swap, Mutual N, rings, Show my matches, the offer builder's matches and Only what I want, and a hidden post coming back. It SHALL then also give the other side of its post no link for Can swap.

#### Scenario: For you after taking a post off Trade

- **WHEN** the user's want lists are `#P-017`'s Wants, holding SeoYeon 204Z, and "bulk buys", holding Nien 205Z; the user takes `#P-017` off Trade; and rin.trades has both on a have list on Trade
- **THEN** rin.trades's row counts Nien 205Z and not SeoYeon 204Z, and rings only Nien 205Z

#### Scenario: Only a post not yet posted

- **WHEN** the user's only lists are the sides of a post not yet posted, and they open For you
- **THEN** For you says that nothing can match yet, as for a user with no list that takes part

#### Scenario: A followed list beside an own side

- **WHEN** the user takes off Trade `#P-009`, whose Has follows have list "spares" and whose Wants is its own, and opens Compare with
- **THEN** it offers "spares" alone, comparing one way, and no option for `#P-009`'s Wants; under Can swap, "spares" is refused as one way, so For you compares all of the user's lists that take part

#### Scenario: A followed list on All my lists

- **WHEN** `#P-009` is off Trade, and rin.trades holds SeoYeon 204Z, which is only on `#P-009`'s Wants, and wants Nien 205Z, which is on "spares"
- **THEN** on All my lists rin.trades's row counts only Nien 205Z, and rin.trades is under One way, not Can swap

#### Scenario: Only what I want in the offer builder

- **WHEN** SeoYeon 204Z is only on `#P-017`'s Wants, `#P-017` is off Trade, and the user opens the offer builder with rin.trades, who has SeoYeon 204Z on a have list on Trade, and turns on Only what I want
- **THEN** SeoYeon 204Z is not shown, and the builder marks it nowhere as one the user wants

#### Scenario: Back on Trade

- **WHEN** the user posts `#P-017` again and reloads For you
- **THEN** rin.trades's row counts SeoYeon 204Z again, and Compare with offers `#P-017`

#### Scenario: An old link to a list off Trade

- **WHEN** the user opens `/trade/for-you?match=any&list=<slug of #P-017's Wants>` while `#P-017` is off Trade
- **THEN** For you compares all of the user's lists that take part, and Compare with reads All my lists
