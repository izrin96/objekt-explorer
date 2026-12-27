## ADDED Requirements

### Requirement: Posts nobody can see
Your posts SHALL NOT call a post listed while nobody else can see it. The first of these that holds SHALL give the post's badge:
1. **Hidden**, while the viewer is under a trade block, with the line "Your account has a trade block, which hides your posts from Trade." once for all their posts;
2. **Nothing left**, while no list on the post's sides on Trade holds an entry, with "Nobody sees this post. Edit it to add objekts.";
3. **Idle**, as before;
4. **Listed**.

Under a trade block the row SHALL count no post as listed, idle or out of objekts, SHALL disable Bump with the block as its reason, reachable by keyboard, and SHALL leave out "Also on Market". A post with nothing left SHALL not say that a bump brings it back, and its View post and Copy link SHALL give its own line as their reason. The row's Copy link SHALL give that line when no post is listed and none is idle.

A post SHALL count as having nothing left from its entries alone. A post whose entries are all there but can't be traded just now, such as a set missing an objekt, keeps its badge.

#### Scenario: Everything was sold
- **WHEN** the three objekts of the viewer's Sell post `#P-005` were sent away and left its list, and it was bumped yesterday
- **THEN** its entry shows "Nothing left" and "Nobody sees this post. Edit it to add objekts.", the row counts it as 1 with nothing left and not as listed, and Edit post works

#### Scenario: One side left
- **WHEN** the have side of a Swap post is empty and its want side holds 12 collections
- **THEN** the post reads Listed

#### Scenario: Empty and idle
- **WHEN** a post with nothing left had no bump or change for 40 days
- **THEN** it shows "Nothing left", not Idle, and no line about bumping

#### Scenario: Under a trade block
- **WHEN** a viewer under a trade block with 3 posts opens Your posts
- **THEN** each post shows Hidden, the block line shows once, the row counts none as listed, and Bump is disabled and says why

#### Scenario: Filled again
- **WHEN** the viewer adds an objekt to `#P-005` and saves
- **THEN** it reads Listed, if it isn't idle

## MODIFIED Requirements

### Requirement: Your posts and Post a list
A signed-in viewer's posts SHALL be summarised above the feed in one row: the title Your posts, how many of them are listed, how many are idle, how many have nothing left (see Posts nobody can see), when the next bump is allowed while it is not and no trade block applies, the one Bump control (see Bump), disabled until then, a Copy link control, a New post control that opens the post composer, and a control that shows or hides the posts. The row SHALL show on Browse; For you and a signed-out visitor SHALL keep a New post control above the feed in its place. Shown, each entry SHALL be one post and show:
- its tags, its kind (Swap, Sell or Buy), its name when it has one, and its label (see Post label and Names on Trade posts);
- each side with its role: Offering for a have side, Looking for for a want side, Selling for a sale side; a side held by one of the viewer's lists, as a post that follows a list holds it, also names that list, linking to its list page;
- the option it carries: "Would also pay" on a Swap post that would, "Also on Market" on a Sell post;
- whether the post is listed, idle, out of objekts or hidden (see Posts nobody can see), and when it was last changed;
- a menu with Edit post, View post, Copy link, Take off Trade and Delete post (see Delete post).

The row's Copy link SHALL copy the viewer's person page (see `web-trade-person-pages`), `/trade/@<their handle>`, and each entry's menu SHALL also hold Copy link, copying that post's page, `/trade/@<their handle>/<anchor slug>`; each confirms with "Link copied" and the copied address. The row's Copy link SHALL be disabled while none of the posts is listed, the viewer is under a trade block, or the viewer has no linked Cosmo profile and so no handle, staying focusable and saying which reason applies. An entry's View post SHALL open that post's page in the same tab. An entry's View post and Copy link SHALL each be disabled in the same way while that post is idle or has nothing left, or for the same block or missing profile.

With no choice saved in this browser, the posts SHALL start shown when any of them is idle or has nothing left, and hidden otherwise. Showing or hiding them SHALL be remembered in this browser, and that choice SHALL win over the default. A viewer with no posts SHALL see the row say they have no posts on Trade, with New post. A signed-out visitor activating New post SHALL be sent to `/login?redirect=/trade`.

#### Scenario: New post on For you
- **WHEN** a signed-in viewer opens `/trade/for-you`
- **THEN** no Your posts row shows, and a New post control above the feed opens the composer

#### Scenario: Summary of six posts
- **WHEN** the viewer has six posts, one idle, and last bumped 2 days ago
- **THEN** the row reads Your posts with 5 listed and 1 idle, and its Bump control is enabled

#### Scenario: Bumped within the day
- **WHEN** the viewer has three posts and bumped an hour ago
- **THEN** the row reads Your posts with 3 listed and the next bump in 23 hours, and its Bump control is disabled

#### Scenario: Starts hidden when nothing is idle
- **WHEN** none of the viewer's posts is idle and they have never shown or hidden them
- **THEN** only the summary row is above the feed

#### Scenario: Starts shown when a post is idle
- **WHEN** one of the viewer's posts is idle and they have never shown or hidden them
- **THEN** the posts are listed under the summary row

#### Scenario: The choice is remembered
- **WHEN** the viewer hides the posts and later opens `/trade` again in the same browser, with a post now idle
- **THEN** the posts stay hidden, and the summary row still counts the idle post

#### Scenario: Post from the dialog
- **WHEN** the viewer, whose last post is `#P-004`, activates New post, picks Buy, adds two collections to Wants and posts
- **THEN** the post is on Trade and in matching, and appears under Your posts as `#P-005`, bumped just now

#### Scenario: Unbound have list
- **WHEN** a viewer with no linked Cosmo profile opens New post and picks Swap
- **THEN** the Has side's Add objekts and Copy from a list… are disabled with the reason shown, and the Wants side can be filled

#### Scenario: A Swap post entry
- **WHEN** the viewer's Swap post `#P-003` follows their lists "spares" and "binary hunt" and would also pay
- **THEN** its entry shows WTT and WTB, Swap, `#P-003`, Offering spares, Looking for binary hunt, and "Would also pay"

#### Scenario: A post made without lists
- **WHEN** the viewer's Swap post `#P-007` was made in the composer and would not also pay
- **THEN** its entry shows WTT, Swap, `#P-007`, Offering and Looking for, with no list link, and its menu holds Delete post

#### Scenario: A named post entry
- **WHEN** the viewer's Swap post `#P-022`, made in the composer, is named "Spare SeoYeons"
- **THEN** its entry shows WTT, Swap, "Spare SeoYeons" and then `#P-022` muted

#### Scenario: A named post that follows lists
- **WHEN** the viewer named their Swap post `#P-003`, which follows "spares" and "binary hunt", "Old binary"
- **THEN** its entry shows Swap, "Old binary", `#P-003`, Offering spares and Looking for binary hunt

#### Scenario: Take down from the dialog
- **WHEN** the viewer chooses Take off Trade on a Sell post
- **THEN** its sale side leaves `/trade`, Market and For you

#### Scenario: Copy the link to all posts
- **WHEN** the viewer activates Copy link on the Your posts row with 3 listed posts
- **THEN** `/trade/@<their handle>` is copied, and opening it shows their row with the 3 posts

#### Scenario: Copy one post's link
- **WHEN** the viewer chooses Copy link in the menu of their listed Swap post anchored on "spares"
- **THEN** `/trade/@<their handle>/<spares slug>` is copied

#### Scenario: Copy link without a profile
- **WHEN** a viewer whose account links no Cosmo profile has a listed want post
- **THEN** the row's Copy link is disabled and says to link a Cosmo profile first

#### Scenario: Copy link under a trade block
- **WHEN** a viewer under a trade block opens Your posts
- **THEN** the row's Copy link is disabled and says a trade block hides their posts from Trade

#### Scenario: Copy link with every post idle
- **WHEN** every one of the viewer's posts is idle
- **THEN** the row's Copy link is disabled and says to bump first

#### Scenario: No posts
- **WHEN** a signed-in viewer has no posts
- **THEN** the row says they have no posts on Trade and offers New post

#### Scenario: View one post
- **WHEN** the viewer chooses View post in the menu of their listed Swap post anchored on "spares"
- **THEN** `/trade/@<their handle>/<spares slug>` opens, showing that post outlined

#### Scenario: View post on an idle post
- **WHEN** the viewer opens the menu of an idle post
- **THEN** View post and Copy link are disabled, each saying to bump first
