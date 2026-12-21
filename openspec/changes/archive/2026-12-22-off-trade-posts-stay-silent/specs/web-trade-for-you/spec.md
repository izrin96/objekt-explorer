# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
