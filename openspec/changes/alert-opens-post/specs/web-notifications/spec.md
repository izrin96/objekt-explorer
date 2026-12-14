# Spec Delta

## ADDED Requirements

### Requirement: A list alert opens the other person's post

A want-list or reverse-direction alert whose every match came from one post of one other account SHALL open that post's page (see `web-trade-person-pages` Post page), not the For you target that Want-list alerts and Reverse-direction alerts give, while the post is on Trade and not idle and its owner is not hidden, blocking, blocked or trade-blocked. Otherwise, and for an alert made before this, it SHALL open that For you target. The label SHALL stay See matches.

#### Scenario: Someone has what you want, from one post

- **WHEN** the user's want list "binary hunt" holds SeoYeon 204Z, and rin.trades lists SeoYeon 204Z on the Has of their post `#P-017`, on Trade
- **THEN** the user's alert for "binary hunt" shows See matches, and activating it opens `/trade/@rin.trades/<#P-017's slug>` with only `#P-017` shown, outlined, and SeoYeon 204Z ringed

#### Scenario: Someone wants what you have, from one post

- **WHEN** the user's have list "spares" holds Nien 205Z, and sodalove adds Nien 205Z to the Wants of their post `#P-004`, on Trade
- **THEN** activating the user's "Someone wants what you have" alert for "spares" opens sodalove's `#P-004` page

#### Scenario: More matches from the same post

- **WHEN** the unread alert for "binary hunt" opens `#P-017`, and rin.trades adds two more collections on "binary hunt" to `#P-017`'s Has later that day
- **THEN** the one notification counts 3 matches and still opens `#P-017`

#### Scenario: Matches from two people

- **WHEN** the unread alert for "binary hunt" opens `#P-017`, and sodalove then lists a collection on "binary hunt" the same day
- **THEN** the notification counts 2 matches and opens `/trade/for-you?match=any&list=binary-hunt`

#### Scenario: Two posts of one person

- **WHEN** the matches of the alert for "binary hunt" came from rin.trades's `#P-017` and `#P-018`
- **THEN** activating it opens For you with Compare with naming "binary hunt", not either post

#### Scenario: A Can swap alert from one post

- **WHEN** the alert for "binary hunt" is labelled Can swap and its one match came from `#P-017`
- **THEN** the row still shows Can swap, and activating it opens `#P-017`'s page

#### Scenario: Post since taken off Trade

- **WHEN** the alert for "binary hunt" came from `#P-017`, and rin.trades then takes `#P-017` off Trade or deletes it
- **THEN** activating the alert opens `/trade/for-you?match=any&list=binary-hunt`, the target it was made with

#### Scenario: Post since gone idle

- **WHEN** the alert came from `#P-017`, and 30 days pass with no bump or change to it
- **THEN** activating the alert opens For you, as Browse no longer lists `#P-017`

#### Scenario: Blocked or hidden since

- **WHEN** the alert came from `#P-017`, and the user then blocks rin.trades, is blocked by them, or hides them
- **THEN** activating the alert opens For you, and no page of rin.trades is opened

#### Scenario: A post the user hid

- **WHEN** the alert came from `#P-017`, and the user then hides `#P-017` only
- **THEN** activating the alert opens `#P-017`'s page, whose menu offers Unhide post

#### Scenario: An alert from before

- **WHEN** the user activates an alert made before this change, whose one match came from `#P-017`
- **THEN** it opens the For you target it was made with

### Requirement: Alert post links stay current

The post a list alert opens SHALL be found by the post itself, not by the address it had when the alert was made: after its owner changes their Cosmo nickname or default profile, or edits the post so another of their lists leads it, the alert SHALL open the post at its current address.

#### Scenario: A new nickname

- **WHEN** the alert for "binary hunt" came from `#P-017`, and rin.trades then changes their Cosmo nickname to rin.k
- **THEN** activating the alert opens `/trade/@rin.k/<#P-017's slug>`, with no redirect

#### Scenario: Another list leads the post

- **WHEN** the alert came from `#P-017`, and rin.trades then edits `#P-017` so another of their lists holds its Has
- **THEN** activating the alert opens `#P-017` at the slug of the list that now leads it
