# Spec Delta

## MODIFIED Requirements

### Requirement: A post's own lists
A list the post composer makes for a post's side SHALL never show where lists are managed: `/list`, the My lists menu, Add to list, Discord format, chat's attach picker, the Compare page's targets, Copy from a list… sources and a profile's Lists tab. It SHALL have no address under a profile, even when bound to one. Where the viewer trades, it SHALL show by its post's label: the offer builder's give side and Market's marks of the viewer's lists, and Compare with on For you while its side is on Trade.

Such a list SHALL take part in its owner's own matches and alerts only while its side is on Trade, since its owner has nowhere to see or empty it otherwise: the list of a post not yet posted, or of a post taken off Trade, SHALL be in none of them (see `web-trade-for-you` A post's lists off Trade leave its owner's matches and `web-notifications` Alerts leave out a post's lists off Trade). For such a list this overrides Show on Trade's sentence "Its owner's own matches and alerts still read it". Every other list keeps Show on Trade's rule, a list a post follows included.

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
