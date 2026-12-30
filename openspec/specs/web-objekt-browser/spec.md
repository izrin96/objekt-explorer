# web-objekt-browser Specification

## Purpose
Browsing objekt collections on `apps/web`: filtering, sorting, searching and scoping the
grid, choosing its density, selecting cards, and inspecting one objekt's serials, market
and metadata.

## Requirements

### Requirement: Filters live on the URL
Every filter, sort and search value SHALL be represented in the page URL using the same
parameter names and encodings the website uses, so a website link opens the same view in
`web`. Changing a filter SHALL update the URL without a page reload or a history entry per
keystroke, and reloading SHALL restore the view. A Reset action SHALL clear every filter
the surface owns.

#### Scenario: Website link
- **WHEN** `/?member=Yooyeon&season=Atom01&sort=season` is opened
- **THEN** the grid shows only Yooyeon's Atom01 objekts sorted by season and the chips reflect all three

#### Scenario: Reset
- **WHEN** three filters are active and the user presses Reset
- **THEN** the URL has no filter parameters and the grid shows the unfiltered scope

### Requirement: Facets reflect real data and the artist scope
Member, season, class, collection number, edition and online/offline facets SHALL be
populated from the server's filter data and the artist catalogue, limited to the selected
artists; the member row SHALL group by artist with an artist segment control. Facet
controls in the inline bar and in the narrow-viewport sheet SHALL expose the same set of
facets. On every page and picker the facets SHALL run artist, member, season, class,
collection number, then Type (online/offline, one value or All). Picking artists, in the
Artist filter or the artist bar, SHALL limit the Member choices to those artists' members and
drop any picked member they don't have. Below `md`, collection
number and Type SHALL leave the toolbar for the sheet, except in a picker, which has no sheet.

#### Scenario: Artist scope narrows members
- **WHEN** only ARTMS is selected in the artist scope
- **THEN** the member row lists ARTMS members only and no tripleS objekt is shown

### Requirement: Search syntax
Search SHALL match member, collection number, season and class text, and SHALL support
serial ranges (`#1-20`), collection ranges (`a201z-aa204z`), negation (`!term`) and
comma-separated alternatives.

#### Scenario: Negation and range
- **WHEN** the search is `a201z-a204z, !seoyeon`
- **THEN** only objekts numbered 201Z to 204Z whose member is not Seoyeon remain

### Requirement: Column density
The grid SHALL default to three columns below 768 px, five below 1024 px and seven above,
until the user picks a count, which SHALL persist per browser across reloads and viewport
changes. The Wide setting SHALL let the grid use the full viewport width.

#### Scenario: Pick persists
- **WHEN** the user selects 5 columns at 1280 px and reloads
- **THEN** the grid still has 5 columns

### Requirement: Virtualised grid and card
The grid SHALL render only the rows near the viewport so a scope of several thousand
collections scrolls smoothly, and SHALL show a result count and an empty state when nothing
matches. Each card SHALL show the objekt image, member, short collection number and serial
when owned, hide the label when the hide-label setting is on, open the drawer on click,
enter selection on long-press, and toggle selection on click while any card is selected.
Keyboard users SHALL be able to open and select a card without nested controls stopping
event propagation.

#### Scenario: Selection bar
- **WHEN** the user long-presses one card and clicks two more
- **THEN** three cards are selected, the selection bar shows the count with Select all and Clear, and clicking a card toggles it instead of opening the drawer

### Requirement: Objekt drawer
Clicking a card SHALL open a drawer with the objekt's attributes, a link to view it in
Apollo, and these tabs in order: Owned, only when the viewer holds copies; Serials,
labelled Trades; Market; Holders; and Metadata. Serials SHALL let the user step to the
previous, next, first and last existing serial or type one, and for the chosen serial show
loading, then either a missing notice when
it has no owner, or the owner with the transfer timeline. A Status filter (transferable, not
transferable, non-spin or spun) and, for a collection that can be a reprint, a Version filter
SHALL decide which serials those steps go through, with the serial's place among them. Spun
copies SHALL not count as not transferable. Market SHALL show five live
figures: Floor, Listings, Sellers, Median and Highest. Floor SHALL carry its change over 30
days: the live floor against the first record of the last 30 days (see `web-market` Daily
price history), as an up or down arrow with the percentage to one decimal, in the success
colour when up and the destructive colour when down, with the direction in words for
assistive technology. Under the figures, a 30-day sparkline of the daily floor SHALL sit
beside a History toggle that opens the price history chart (see `web-market` Price history
chart). With fewer than 2 records in the last 30 days there SHALL be no change and no
sparkline; with no live floor there SHALL be no change. Market SHALL then list current listings, sortable by price or date.
Metadata SHALL show every collection field. Holders SHALL behave as the
`web-collection-holders` capability specifies, and SHALL fetch nothing until it is first
opened.

#### Scenario: Private serial
- **WHEN** the chosen serial belongs to an owner who hid serials before this change
- **THEN** the Serials tab shows the owner and the transfer timeline

#### Scenario: Step to next existing serial
- **WHEN** serial 5 does not exist and the user presses Next from serial 4
- **THEN** the field jumps to the next serial that exists

#### Scenario: Holders loads on first open
- **WHEN** the drawer opens on the Trades tab
- **THEN** no holders request is made until the user opens the Holders tab

#### Scenario: 30-day change
- **WHEN** a USD viewer opens the Market tab of a collection whose first record in the last 30 days has a $10 floor and whose live floor is $12
- **THEN** Floor reads "$12.00" with "▲ 20.0%" in the success colour, a screen reader announces it as up 20.0%, and a 30-day sparkline shows under the figures

#### Scenario: No history
- **WHEN** the viewer opens the Market tab of a collection with no record yet
- **THEN** Floor shows the live floor with no change, and there is no sparkline and no History toggle

### Requirement: No horizontal overflow
At any viewport from 360 px, the filter bar, chips, grid and drawer SHALL not make the page
horizontally scrollable; deliberate horizontal scrollers (member row, chips) SHALL be marked.

#### Scenario: Narrow viewport
- **WHEN** `/` is opened at 360 px with ten active chips
- **THEN** the chip row scrolls sideways within itself and the page does not

### Requirement: Lock filter is tri-state
The `locked` URL parameter SHALL be absent for all objekts, `true` for only locked and
`false` for only unlocked, and the control SHALL cycle through the three states in that order.

#### Scenario: Cycle
- **WHEN** the user activates the lock filter three times from the default
- **THEN** the URL goes `locked=true`, then `locked=false`, then no `locked` parameter

### Requirement: Drawer links Market to Trade
The objekt drawer's Market tab SHALL show how many posts on Trade have the collection on a have or sale side, and how many want it, with a link to `/trade?slug=<slug>`. The line SHALL be hidden when both counts are zero. The counts SHALL follow the feed's rules: lists on Trade, entries still owned, idle posts excluded.

#### Scenario: Posts exist
- **WHEN** the viewer opens the Market tab for SeoYeon 204Z, which 5 posts have and 7 want
- **THEN** the tab shows "On Trade: 5 have it · 7 want it" with a link to `/trade?slug=<slug>`

#### Scenario: None
- **WHEN** no post on Trade has or wants the collection
- **THEN** the On Trade line is not shown

### Requirement: Message a seller from the Market tab
Each listing row in the objekt drawer's Market tab SHALL offer Message, unless the viewer owns the listing, under the rules in `web-chat`. Message SHALL open the conversation with the list's owner, adding a card for that objekt and sale list.

#### Scenario: From a listing
- **WHEN** a user activates Message on the #537 row of SeoYeon 204Z
- **THEN** the conversation with the list owner opens with a card for SeoYeon 204Z #537 and its price

#### Scenario: Own listing
- **WHEN** the viewer owns the sale list behind a row
- **THEN** that row has no Message action

#### Scenario: Phone
- **WHEN** a user at 390 px opens SeoYeon 204Z's Market tab
- **THEN** each row offers Message and Make offer from its own menu, as at 1280 px, and nothing is pinned to the drawer's bottom

### Requirement: Make offer from the Market tab
Each Market tab listing row that shows Message SHALL also offer Make offer, reading "Buy for {price}" with the price as the row shows it, in the seller's currency, or "Name your price" when the listing is QYOP, has no price or currency, or is priced at 0. It opens the offer builder addressed to the list's owner, with that objekt under You get. Other requirements call it Make offer.

#### Scenario: From a listing
- **WHEN** a user opens the menu of the #537 row of SeoYeon 204Z, listed at $6.00, and activates "Buy for $6.00"
- **THEN** the builder opens with SeoYeon 204Z #537 under You get and $6.00 in "You pay"

#### Scenario: No price on the listing
- **WHEN** the row reads QYOP, shows no price, or shows a price of 0
- **THEN** its menu offers "Name your price", and the builder opens with that copy and a blank amount

### Requirement: Seller not taking messages on the Market tab
A Market tab listing row whose seller can't be messaged under the rules in `web-chat` (messages turned off, or, for a signed-in viewer, a block between the two) SHALL read "Not taking messages" as a muted line under the seller's name, in the words Trade rows use, wrapping rather than cut short, after the listing's note when it has one. The row keeps its link to the sale list. A row whose seller takes messages, and the viewer's own listing, SHALL show no such line.

#### Scenario: Seller with messages off
- **WHEN** a signed-in viewer opens SeoYeon 204Z's Market tab and rin.trades, who lists #537, has messages turned off
- **THEN** the #537 row reads "Not taking messages" under rin.trades, offers no Message or Make offer, and keeps its link to rin.trades's sale list

#### Scenario: Blocked seller
- **WHEN** the viewer has blocked the seller of a listing, or the seller has blocked the viewer
- **THEN** that row reads "Not taking messages", with no word of the block

#### Scenario: Seller taking messages
- **WHEN** the seller of a listing takes messages from the viewer
- **THEN** that row shows no such line and keeps its menu with Message and Make offer

#### Scenario: Own listing
- **WHEN** the viewer owns the sale list behind a row
- **THEN** that row shows no such line

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens the Market tab and rin.trades has messages turned off
- **THEN** the #537 row reads "Not taking messages", as a Trade row does for a signed-out visitor

#### Scenario: Japanese
- **WHEN** a viewer using Japanese sees a row whose seller isn't taking messages
- **THEN** the row reads "メッセージを受け付けていません", as Trade rows do

#### Scenario: Narrow drawer
- **WHEN** the drawer is 360 px wide and a row reads "Not taking messages"
- **THEN** the line wraps within the seller's cell and reads in full, and the table is no wider than without it

### Requirement: Drawer card plays motion
When a collection's media copy is a video (MP4 or WebM), the drawer's card SHALL play the site's own copy of it, never Cosmo's, muted and looping in place of the front image, with the band drawn over it as over the image, starting from the front image until the video loads. A viewer who prefers reduced motion SHALL see the front image, not the video. Cards in grids SHALL keep the still image. A media copy that is audio (M4A, MP3 or Ogg) SHALL never play on the card.

#### Scenario: Motion collection
- **WHEN** a viewer opens the drawer of a collection with a motion video
- **THEN** the card plays the video from the site's storage, muted and looping, with the band over it

#### Scenario: Reduced motion
- **WHEN** a viewer who prefers reduced motion opens the same drawer
- **THEN** the card shows the front image and no video plays

#### Scenario: Grid
- **WHEN** the same collection shows in the collection grid
- **THEN** its card is the still image

### Requirement: Motion and voice in Metadata
The drawer's Metadata tab SHALL show a Motion row linking to the site's copy of the media when that copy is a video, and a Voice row. When the copy is audio, the Voice row SHALL link to it and no Motion row SHALL show; otherwise the Voice row SHALL read Yes or No.

#### Scenario: Voice objekt
- **WHEN** a viewer opens Metadata for a collection with a voice and a motion video
- **THEN** it shows Motion as a link to the video and Voice: Yes

#### Scenario: Audio voice
- **WHEN** a viewer opens the drawer of a voice collection whose media copy is an MP3
- **THEN** the card shows the front image, Metadata shows no Motion row, and the Voice row links to the audio

#### Scenario: No motion
- **WHEN** a viewer opens Metadata for a collection without a motion video or voice
- **THEN** it shows no Motion link and Voice: No
