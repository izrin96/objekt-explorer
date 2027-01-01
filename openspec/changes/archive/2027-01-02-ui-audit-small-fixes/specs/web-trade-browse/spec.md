## ADDED Requirements

### Requirement: A post that holds nothing is said before Post
On New post, Post again and Edit post, while Post or Save could be pressed and no side of the post holds an objekt or a rule, the composer SHALL say beside the button that nothing is on the post yet, so nobody will see it. It SHALL NOT stop the viewer from posting. Nothing is said while the sides are still loading, or before the post has a side.

#### Scenario: Add objekts closed without a pick
- **WHEN** the viewer picks Buy on New post, opens Add objekts and closes it without adding anything
- **THEN** Post can be pressed, and a line by it says nothing is on this post yet, so nobody will see it

#### Scenario: A rule alone
- **WHEN** the post's only side holds one rule and no objekt
- **THEN** no such line shows

#### Scenario: One side filled
- **WHEN** a Swap post's Has holds an objekt and its Wants holds nothing
- **THEN** no such line shows

### Requirement: Filters with no match on For you point to Browse
When a collection filter or `slug` leaves For you with no post, it SHALL say that none of the viewer's matches fit the filters, and SHALL NOT say that nobody on Trade has what they ask for. Beside Reset filter it SHALL offer to show all posts on Browse, keeping the filters.

#### Scenario: Others have it
- **WHEN** a viewer filters For you to Lynn, Cream02 and 362Z, none of their matches holds it, and a person they don't match does
- **THEN** For you reads "No posts match the filters", says it is their matches that don't fit, and offers Show all posts, which opens Browse with the same filters and that person's post

## MODIFIED Requirements

### Requirement: Leaving the composer
Beside Post, the composer SHALL offer Cancel, returning where the viewer came from, or Browse. Leaving with a kind, option, name, description or side changed SHALL first ask "Leave without posting?" (Edit post: "Leave without saving?"): the kind, options, name, description and followed lists are lost, while objekts, rules and side settings are saved; a post not yet posted waits in Your posts, or, with no side of its own, nothing is saved. Where something the viewer set is lost while the rest is kept, the dialog SHALL say both: what stays and what is lost. The button that leaves reads Leave, and is not in the colour of a destructive action. Keep editing stays. Post, Save, Take off Trade and Delete post leave without asking.

After Save on Edit post, or Take off Trade, a return to the edited post's own page SHALL go instead to the page of the post's new anchor list, or to Browse when the post is off Trade, since the old page would say the post is gone.

#### Scenario: Cancel with changed picks
- **WHEN** the viewer opened `/trade/new` from Browse, picks Swap, adds two objekts to Has and activates Cancel
- **THEN** a dialog asks "Leave without posting?" and says its objekts and rules stay in Your posts while the name, description and other choices are lost, and Leave returns to Browse, where Your posts lists it as Not posted yet

#### Scenario: Cancel with nothing changed
- **WHEN** the viewer opens Edit post and activates Cancel without changing anything
- **THEN** the page they came from opens without a dialog

#### Scenario: New anchor
- **WHEN** the viewer opened Edit post from `/trade/@rin/spares` on the Swap post holding "spares" and "binary hunt", switches it to Buy and saves
- **THEN** the browser is at `/trade/@rin/<binary hunt slug>`

#### Scenario: Leave with only followed sides
- **WHEN** the viewer picks Buy on New post, follows "store hunt" on Wants and activates Cancel
- **THEN** the dialog says nothing of the post is saved and the lists stay as they are, and after Leave Your posts lists nothing new

#### Scenario: Leave with a typed name
- **WHEN** the viewer opens Edit post, types a name and activates Cancel
- **THEN** a dialog asks "Leave without saving?", and Leave leaves the post's name as it was
