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

## MODIFIED Requirements

### Requirement: Alert reasons in the bell

A want-list or reverse-direction alert SHALL show the label of its latest match beside its objekts: For sale on a want-list alert's sale match, Wants to buy on a reverse-direction alert's sale match, Can swap, or none. A notification made before labels existed SHALL show none. See matches SHALL open what A list alert opens the other person's post says.

#### Scenario: A sale alert

- **WHEN** the user opens the bell and a want-list alert for "bulk buys" names one match from a sale list
- **THEN** its row shows For sale beside the objekt, and activating it opens the seller's post

#### Scenario: A buyer alert

- **WHEN** the user opens the bell and a reverse-direction alert for sale list "for sale" names one match from a want list open to buying
- **THEN** its row shows Wants to buy beside the objekt, not For sale, and activating it opens the buyer's post

#### Scenario: A Can swap alert

- **WHEN** the one match of an alert for "binary hunt" passed the Can swap test
- **THEN** the row shows Can swap, and activating it opens the other person's post

#### Scenario: The latest match leads

- **WHEN** an unread alert for "binary hunt" counted a Can swap match from rin.trades this morning, and a For sale match for it from sodalove arrives in the afternoon
- **THEN** the user has one notification for "binary hunt" counting two matches, showing For sale and opening `/trade/for-you?match=any&list=binary-hunt`

#### Scenario: An alert from before

- **WHEN** the user opens an alert made under Can swap before this change
- **THEN** its row shows no label, and activating it opens `/trade/for-you?match=mutual&list=<slug>`

#### Scenario: Labels follow the language

- **WHEN** the user switches the site to 한국어 and opens the bell
- **THEN** the labels read 판매 중, 구매 희망 and 교환 가능

### Requirement: Alerts sent before a list went quiet

A notification already sent for a post's list SHALL stay as it is, read or unread, after the list's side leaves Trade or the post is deleted. Its See matches SHALL open what A list alert opens the other person's post says; where that is For you and the list is no longer a Compare with choice, For you SHALL compare all of the user's lists that take part, with no error.

#### Scenario: Opening an earlier alert

- **WHEN** the user takes `#P-017` off Trade, then opens an earlier alert for `#P-017` made under Can swap, whose matches came from two posts
- **THEN** For you opens with Can swap on and Compare with on All my lists, and the alert stays in the bell

#### Scenario: After Delete post

- **WHEN** the user deletes `#P-017`, then opens an earlier alert for it made under Any, whose matches came from two posts
- **THEN** For you opens on Any with Compare with on All my lists
