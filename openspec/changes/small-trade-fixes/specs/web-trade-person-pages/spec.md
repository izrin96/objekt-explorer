## MODIFIED Requirements

### Requirement: Owner's view
The owner SHALL see their own row as on Browse: the "You" tag, no counts, no Make offer or Message, and each post's menu with the owner's actions (see `web-trade-browse` Owner actions on a post). The person page SHALL show Bump among the row's actions; a post page SHALL show Edit post, which opens the post composer for that post and returns to the page, Copy link, Take off Trade, which acts as Take off Trade in Your posts does, and Bump. Bump SHALL act as Your posts' Bump does, disabled and saying when the next bump is allowed while it is not.

When the row would not show (see Nothing to show), the owner SHALL see an empty state that says why and offers the fix, the first that applies: no posts, with New post; a trade block hiding their posts; every post idle or with nothing left, at least one of them idle, with Bump and a link to Your posts; otherwise, that their posts have nothing left to show, with a link to Your posts. A post with nothing left SHALL count as that, not as idle, however long ago it was bumped (see Posts nobody can see in `web-trade-browse`), and the page SHALL NOT call it listed.

#### Scenario: Owner opens their post
- **WHEN** rin.trades opens `/trade/@rin.trades/<spares slug>`
- **THEN** the row carries the "You" tag, no counts, Edit post, Copy link, Take off Trade and Bump

#### Scenario: Owner opens their person page
- **WHEN** rin.trades, who bumped an hour ago, opens `/trade/@rin.trades`
- **THEN** the row shows Bump, disabled and saying the next bump is in 23 hours, and each post's menu offers Edit post and Take off Trade

#### Scenario: Every post idle
- **WHEN** rin.trades, whose 2 posts are both idle, opens `/trade/@rin.trades`
- **THEN** the page says their posts are idle and hidden from Browse until they bump, and offers Bump and a link to Your posts; after Bump the row shows both posts

#### Scenario: No posts
- **WHEN** a viewer with no posts opens their own person page
- **THEN** the page says they have no posts on Trade and offers New post

#### Scenario: Trade block
- **WHEN** an owner under a trade block opens their own person page
- **THEN** the page says their account has a trade block, which hides their posts from Trade, and offers no Bump

#### Scenario: Listed but nothing left
- **WHEN** an owner's only listed post is a have list whose every copy has left their profile
- **THEN** the page says their posts have nothing left to show on Trade and links to Your posts

#### Scenario: One idle, one with nothing left
- **WHEN** an owner has an idle post and a post whose every copy has left their profile, and opens their own person page
- **THEN** the page says their posts are idle and offers Bump and a link to Your posts

#### Scenario: Idle with nothing left
- **WHEN** an owner's only post has nothing left and had no bump or change for 40 days
- **THEN** the page says their posts have nothing left to show, links to Your posts and offers no Bump
