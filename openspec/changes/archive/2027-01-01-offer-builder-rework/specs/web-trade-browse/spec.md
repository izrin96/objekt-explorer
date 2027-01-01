# Spec Delta

## MODIFIED Requirements

### Requirement: Ratio on a Trade row
A post with a ratio SHALL show it as one badge, "2:1", the owner's number first, with its words on screen beside or under it: "Any 2 for 1 of yours", the same for everyone, the owner included. With both sides shown they SHALL stand with the ⇄ mark between them: under it when the sides are side by side, on its line when they are stacked. Assistive technology SHALL read the words once and not the badge. With no ratio the mark SHALL stand alone. The tiles SHALL not repeat the post's ratio.

#### Scenario: Wide
- **WHEN** a post at any 2 for 1 holds a have list and a want list, at 1280 px
- **THEN** "2:1" and "Any 2 for 1 of yours" show under the mark between them, the post is no taller than without a ratio, and a screen reader reads the words once

#### Scenario: Phone
- **WHEN** the same post shows at 390 px, its sides stacked
- **THEN** the mark, "2:1" and "Any 2 for 1 of yours" share one line, in every language, and the post is no taller than without a ratio

#### Scenario: No ratio
- **WHEN** a post with both sides has no ratio
- **THEN** the plain ⇄ mark shows, as before

#### Scenario: Two digits
- **WHEN** a post at any 99 for 99 shows at the narrowest width with its sides side by side
- **THEN** the badge reads "99:99" on one line, its words wrap under it, each strip still ends in "+N", and the page doesn't scroll sideways

#### Scenario: Both sides from before
- **WHEN** a post from before keeps a ratio on each side
- **THEN** its mark is plain and its tiles keep their chips

#### Scenario: Other views
- **WHEN** the owner opens Your posts, or a reader sees the post as a card in chat or a share image
- **THEN** none of them says the ratio

### Requirement: Ratio of a post showing one side
A post with a ratio that shows only one side, for having one or because a filter leaves the other as a muted line, has no ⇄ mark. The same badge and its words SHALL show under that side's tiles, on their own line. When that side is Want, they SHALL start the line of the offer rule instead: "2:1 Any 2 for 1 of yours · Open to other offers".

#### Scenario: Only Have
- **WHEN** a post at any 2 for 1 holds only a have list
- **THEN** "2:1" and "Any 2 for 1 of yours" show under its tiles, and the Want line about offers stays as it was

#### Scenario: Only Want
- **WHEN** a Swap post at any 2 for 1 holds only a want list and is open
- **THEN** the text under its tiles reads "2:1 Any 2 for 1 of yours · Open to other offers", on at most two lines at 390 px in every language

#### Scenario: Other side filtered out
- **WHEN** a filter leaves a post's Want as "WANT 8 · none match"
- **THEN** the badge and its words show under the Have tiles

### Requirement: Post label
Each post SHALL carry its owner's running number, shown as its label: `#P-` and at least three digits (`#P-001`, `#P-042`, `#P-1000`). A number SHALL never be used again by its owner, even after its post is deleted. A post made without lists SHALL be named by its label wherever a post is named: Offer on when the post has no name of its own, notifications, reports and share previews.

#### Scenario: Next number
- **WHEN** the viewer's posts so far are numbered up to 4 and they post a new Swap post
- **THEN** it is `#P-005`

#### Scenario: Deleted number
- **WHEN** the viewer deletes `#P-005` and posts again
- **THEN** the new post is `#P-006`

#### Scenario: Named by its label
- **WHEN** a user makes an offer on rin.trades's post `#P-007`, made without lists and with no name
- **THEN** the builder's Offer on reads `#P-007`

### Requirement: Names on Trade posts
Wherever a post's label shows, the post's name SHALL show with it when the post has one, before the label: post blocks on Browse, For you and the person and post pages, Your posts and its Not on Trade items, the post's ⋯ menu's accessible name, the sheet of a side of the post's own, the composer's reasons naming another post, and chat post cards (see `web-chat`). In Offer on's choices in the offer builder the name SHALL follow the label, and Offer on when closed SHALL show the name alone. A post without a name SHALL show its label alone, as before. Where a post is named through its lead list's name, the label SHALL stay.

#### Scenario: Menu name
- **WHEN** a screen reader user reaches the ⋯ menu of "Spare SeoYeons" `#P-022`
- **THEN** it is announced as more actions for the post "Spare SeoYeons" `#P-022`

#### Scenario: Unnamed post
- **WHEN** a visitor sees rin.trades's unnamed post `#P-007`
- **THEN** it reads its tags and `#P-007`, as before

#### Scenario: Offer on keeps the label
- **WHEN** kaede.k makes an offer on "Spare SeoYeons" `#P-022`, made in the composer
- **THEN** its choice in Offer on's menu reads `#P-022` Spare SeoYeons, and Offer on when closed reads "Spare SeoYeons"
