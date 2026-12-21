# Spec Delta

## MODIFIED Requirements

### Requirement: Show on Trade
A have, want or sale list SHALL be on Trade or not, off by default; it is what other specs call discoverable. A list goes on Trade only as a side of a post, through the post composer (see `web-trade-browse`): followed by a side (Follow a list in the composer), or copied into one (Copy from a list into a side). No list form offers a switch for it. With a list on Trade:
- a have or want list SHALL be on the `/trade` feed (see `web-trade-browse`) and take part in matching (For you, want alerts and the offer picker);
- a sale list SHALL additionally be on Market and in each objekt's Market tab.

Off Trade the list SHALL be in none of these for anyone else. Its owner's own matches and alerts still read it: every want list, and a have or sale list while it is bound to a Cosmo profile (see `web-trade-for-you` Account-wide matches and `web-notifications`), except a post's own list while its side is off Trade (see A post's own lists).
- A have or sale list not filed under a Cosmo profile cannot be on Trade; its Trade line SHALL say why.
- Putting a list on Trade SHALL count as a bump of that list, unless its owner bumped in the last 24 hours, in which case it takes that bump's time (see `web-trade-browse` Bump).
- Saving a list from its form SHALL change neither its link, nor a want or sale list's Open to while the list is on Trade, nor whether the list is on Trade; those are the post's, set through the post composer. A want list off Trade, and a bound sale list off Trade, take their Open to from the form (see Open to in the list form and Sale list Open to in the list form). A save that still carries a sale list's Trade state, from a tab opened before this rule, SHALL keep the list's current state.

#### Scenario: Turn on from the form
- **WHEN** the owner edits want list "bulk buys", which is in no post
- **THEN** the form offers no switch to put it on Trade, and its Trade line reads "Not on Trade" with Post this list

#### Scenario: Discoverable off takes it off Trade
- **WHEN** the owner takes the post holding want list "binary hunt" off Trade
- **THEN** the list leaves `/trade` and For you no longer matches it

#### Scenario: Unbound have list
- **WHEN** the owner opens a have list that is not filed under a Cosmo profile
- **THEN** its Trade line says it can't go on Trade and why

#### Scenario: Sale list
- **WHEN** sale list "binary sale", bound to a Cosmo profile, is in the owner's Sell post on Trade
- **THEN** its objekts are on Market, the post is on `/trade` as a WTS post, and For you matches it as a have list

#### Scenario: Unbound sale list
- **WHEN** the owner opens a sale list that is not filed under a Cosmo profile
- **THEN** its Trade line says it can't go on Trade and why, with no Post this list

#### Scenario: Editing one half of a pair
- **WHEN** want list "binary hunt" is on Trade and linked to have list "spares", which is off Trade, and the owner edits only the description of "binary hunt"
- **THEN** "spares" stays off Trade, the two stay linked, and "binary hunt" keeps its Open to

#### Scenario: Saving a sale list keeps its post
- **WHEN** sale list "binary sale" is in a Sell post with want list "binary hunt", and the owner edits only its name
- **THEN** both lists stay on Trade, still one post, and "binary sale" stays on Market and Sell or swap

#### Scenario: Save from an old tab
- **WHEN** a tab opened before this rule saves sale list "binary sale", which is on Trade, with its switch off
- **THEN** "binary sale" stays on Trade and on Market

#### Scenario: Followed by a post
- **WHEN** the owner's new Swap post follows have list "spares" on Has and is posted
- **THEN** "spares" is on Trade, and an objekt added to "spares" on its list page shows on the post

### Requirement: A post's own lists
A list the post composer makes for a post's side SHALL never show where lists are managed: `/list`, the My lists menu, Add to list, Discord format, chat's attach picker, the Compare page's targets, Copy from a list… sources and a profile's Lists tab. It SHALL have no address under a profile, even when bound to one. Where the viewer trades, it SHALL show by its post's label: the offer builder's give side and Market's marks of the viewer's lists, and Compare with on For you while its side is on Trade.

Such a list SHALL take part in its owner's own matches and alerts only while its side is on Trade, since its owner has nowhere to see or empty it otherwise: the list of a post not yet posted, or of a post taken off Trade, SHALL be in none of them (see `web-trade-for-you` A post's lists off Trade leave its owner's matches and `web-notifications` Alerts leave out a post's lists off Trade). Every other list keeps Show on Trade's rule, a list a post follows included.

#### Scenario: Not among the viewer's lists
- **WHEN** the viewer has posted `#P-007` from the composer and opens `/list`
- **THEN** no list of `#P-007` is listed, and the My lists menu and Add to list offer none

#### Scenario: Compare with
- **WHEN** the viewer opens Compare with on For you while `#P-007` is on Trade
- **THEN** it offers `#P-007`'s want side by the label `#P-007`

#### Scenario: Profile's Lists tab
- **WHEN** a visitor opens the Lists tab of the profile `#P-007`'s Has side is bound to
- **THEN** no list of `#P-007` is listed

#### Scenario: Compare with after taking the post off Trade
- **WHEN** the viewer takes `#P-007` off Trade and opens Compare with on For you
- **THEN** it offers no side of `#P-007`, and offers it again once `#P-007` is back on Trade

#### Scenario: A post not yet posted
- **WHEN** the viewer added SeoYeon 204Z to Wants on New post and left without posting
- **THEN** Compare with offers no side of it, and no match or alert of the viewer's reads it

#### Scenario: An off-Trade list on Lists still matches
- **WHEN** the viewer's want list "bulk buys", on `/list` and in no post, holds SeoYeon 204Z
- **THEN** For you, Compare with and want-list alerts still read "bulk buys", as Show on Trade says
