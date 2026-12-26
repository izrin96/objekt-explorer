# web-trade-person-pages Specification

## MODIFIED Requirements

### Requirement: Share preview
Each page SHALL set, in the server-rendered page, a title, a description, an Open Graph title, description, URL and image, a canonical link to its handle address on the site's origin, and a `summary_large_image` card. They SHALL be built from the handle and the posts' contents, never from the viewer's matches. A person or post that is not found, or a row not shown to this viewer, SHALL give the plain Trade title and the site's own card, with nothing about the person.

#### Scenario: Canonical
- **WHEN** the page is opened as `/trade/@Rin.Trades`
- **THEN** its canonical link and Open Graph URL are `/trade/@rin.trades` on the site's origin

#### Scenario: Same for every viewer
- **WHEN** rin.trades, a signed-in visitor whose lists match the post, and a signed-out visitor open the same post page
- **THEN** all three get the same title, description and card

#### Scenario: Hidden person
- **WHEN** a viewer who hid rin.trades opens rin.trades's page
- **THEN** the page has the plain Trade title and the site's card, with nothing about rin.trades

### Requirement: Share preview wording
A person page SHALL be titled "<name> on Trade" and described by its post count and tags. A post page SHALL be titled "<name>'s <tags> post" and described by its sides ("Has 4 · Wants 2"). Each page's image SHALL be its card (see `web-social-cards` What a card shows).

#### Scenario: Shared post
- **WHEN** a link to rin.trades's WTT post with 4 objekts on its have list and 2 on its want list is pasted into Discord
- **THEN** the preview reads "rin.trades's WTT post" and "Has 4 · Wants 2", with an image showing objekts from both sides

#### Scenario: Shared person
- **WHEN** a link to rin.trades's page is shared, and rin.trades has 3 WTT posts and 1 WTS post
- **THEN** the preview reads "rin.trades on Trade" and "4 posts · WTT, WTS", with an image showing objekts from the posts
