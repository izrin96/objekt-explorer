# web-social-cards Specification

## Purpose
The preview a link to `apps/web` gives in Discord, X and other apps: which card a page names, what
the card may show, and how its image is served.

## ADDED Requirements

### Requirement: Every page names a preview image
Every server-rendered page SHALL name exactly one preview image, as an absolute URL, with its size when the site draws it, and with a title, a description and a large-image card for X. Home, Activity, Market, Trade and Live SHALL name a card with their own title and description. A profile and each of its tabs SHALL name the profile's card, a list its list's card, a person on Trade and a post theirs. A page with no card of its own SHALL name the site's card.

#### Scenario: Shared list
- **WHEN** a link to a list is pasted into Discord
- **THEN** the preview shows the list's title and description and an image of that list

#### Scenario: Page without a card
- **WHEN** a link to `/login` or `/account` is shared
- **THEN** the preview shows the site's card, and nothing about whoever opened or shared the page

#### Scenario: One image
- **WHEN** any page is rendered
- **THEN** its head holds one `og:image`, with no second one from the page around it

### Requirement: Link to one objekt
A link to home opened on an objekt SHALL name that objekt's card, title and description. A slug that names no collection SHALL give home's.

#### Scenario: Shared objekt
- **WHEN** `/?slug=<collection>` is pasted into Discord
- **THEN** the preview shows that objekt's artwork, name, artist, season and class

### Requirement: Live session preview
A live session's page SHALL name the session's thumbnail as its image, and the Live card when it has none. It SHALL NOT name the page's URL, which carries the viewer's access token.

#### Scenario: Session with a thumbnail
- **WHEN** the page of a session with a thumbnail is rendered
- **THEN** its image is the thumbnail, and no tag holds the token

### Requirement: What a card shows
A card SHALL carry the site's name and be written in English for every reader. A profile's card SHALL show its name, its objekt and collection counts and some of its objekts. A list's SHALL show its name, owner, type, count and some of its objekts. A person's SHALL show their name, post count, tags and some of their posts' objekts. A post's SHALL show its person, its tags, and each side with its count and some of its objekts. Tags SHALL read WTS, WTT and WTB.

#### Scenario: Post with two sides
- **WHEN** a WTT post with 4 objekts to give and 2 wanted is shared
- **THEN** its card shows WTT, and objekt artworks under each side beside its count

#### Scenario: Empty list
- **WHEN** a list with no objekts is shared
- **THEN** its card shows its name, owner and type, with no broken image

### Requirement: Names and missing artwork on a card
Names in Korean or Japanese and names with emoji SHALL be drawn, and a name too long to fit SHALL be cut with an ellipsis. An artwork that can't be fetched SHALL leave the objekt's own colour in its place, and the card SHALL still be served.

#### Scenario: Korean name
- **WHEN** a list with a Korean name and an emoji in it is shared
- **THEN** its card shows both, with no empty boxes

#### Scenario: Artwork that fails to load
- **WHEN** one artwork can't be fetched while a card is drawn
- **THEN** the card is still served, with the objekt's own colour in that place

### Requirement: Cards show only what a signed-out visitor sees
A card SHALL be drawn as for a signed-out visitor, whoever asks for it, and SHALL carry no serial. A list made for a post's side, a list whose owner no longer holds its profile, a person Trade doesn't show, and a post that isn't shown SHALL have no card: asking for its image SHALL lead to the site's card, the same way as for something that never existed. Drawing a card SHALL NOT ask Cosmo for anything or change any stored profile.

#### Scenario: Same for everyone
- **WHEN** a list's owner and a signed-out visitor ask for the list's image
- **THEN** both get the same image

#### Scenario: Post-only list
- **WHEN** the image of a list made for a post's side is asked for
- **THEN** the answer leads to the site's card, as for a list that never existed

#### Scenario: Unlinked profile
- **WHEN** a list's owner has unlinked its profile, and someone else has linked it since
- **THEN** the list has no card, and the new holder's name appears on none

### Requirement: Serving the images
An image SHALL be served publicly, cacheable by browsers and the edge for an hour at most, without varying by cookie. An answer that leads to the site's card, a not found one and a fallback SHALL be kept for two minutes at most. A path that names no kind of card SHALL be not found. When a card can't be read or drawn, the answer SHALL be the site's card or icon, and the error SHALL be reported.

#### Scenario: Deleted list
- **WHEN** a list was deleted more than an hour ago and its image is asked for
- **THEN** the answer leads to the site's card

### Requirement: Limited drawing
Requests for one card at the same time SHALL share one drawing, and the number drawn at once SHALL be limited; past the limit the answer SHALL be a busy one that no cache keeps.

#### Scenario: Popular link
- **WHEN** many apps ask for one card at the same moment
- **THEN** it is drawn once
