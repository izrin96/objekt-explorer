# Spec Delta

## MODIFIED Requirements

### Requirement: List addresses
`/list/<slug>` SHALL open a list that is not filed under a profile, and SHALL redirect to
`/@<nickname>/list/<profile-slug>` when it is. An unknown slug SHALL show the not-found surface.
A list made for a post (see A post's own lists) has no list page: `/list/<slug>` SHALL send its
owner to Edit post while the post is on Trade, else to Browse, where Your posts lists it, and
anyone else to the post's page while it is on Trade, else to the not-found surface.

#### Scenario: Redirect
- **WHEN** a profile-bound list is opened by its plain slug
- **THEN** the URL becomes the profile-scoped address and the list renders

#### Scenario: A post's own list, its owner
- **WHEN** rin.trades opens `/list/<slug>` of the Has side of their post `#P-007`, which is on Trade
- **THEN** the composer opens on Edit post for `#P-007`

#### Scenario: A post's own list, a visitor
- **WHEN** a signed-out visitor opens the same address
- **THEN** rin.trades's post page for `#P-007` opens

#### Scenario: A post's own list, off Trade
- **WHEN** a visitor opens `/list/<slug>` of a side of a post not yet posted, or taken off Trade
- **THEN** the not-found surface shows, and its owner opening it lands on Browse

### Requirement: Show on Trade
A have, want or sale list SHALL be on Trade or not, off by default; it is what other specs call discoverable. A list goes on Trade only as a side of a post, through the post composer (see `web-trade-browse`); no list form offers a switch for it, and a list of the viewer's in no post cannot be put on Trade: its objekts go on Trade by copying it into a post's side (see `web-trade-browse` Copy from a list into a side). With a list on Trade:
- a have or want list SHALL be on the `/trade` feed (see `web-trade-browse`) and take part in matching (For you, want alerts and the offer picker);
- a sale list SHALL additionally be on Market and in each objekt's Market tab.

Off Trade the list SHALL be in none of these for anyone else. Its owner's own matches and alerts still read it: every want list, and a have or sale list while it is bound to a Cosmo profile (see `web-trade-for-you` Account-wide matches and `web-notifications`).
- A have or sale list not filed under a Cosmo profile cannot be on Trade; its Trade line SHALL say why.
- Putting a list on Trade SHALL count as a bump of that list, unless its owner bumped in the last 24 hours, in which case it takes that bump's time (see `web-trade-browse` Bump).
- Saving a list from its form SHALL change neither its link, nor a want or sale list's Open to while the list is on Trade, nor whether the list is on Trade; those are the post's, set through the post composer. A want list off Trade, and a bound sale list off Trade, take their Open to from the form (see Open to in the list form and Sale list Open to in the list form). A save that still carries a sale list's Trade state, from a tab opened before this rule, SHALL keep the list's current state.

#### Scenario: Turn on from the form
- **WHEN** the owner edits want list "bulk buys", which is in no post
- **THEN** the form offers no way to put it on Trade, and its Trade line reads "Not on Trade" and says to copy it into a post's side to trade it

#### Scenario: Discoverable off takes it off Trade
- **WHEN** the owner takes the post holding want list "binary hunt" off Trade
- **THEN** the list leaves `/trade` and For you no longer matches it

#### Scenario: Unbound have list
- **WHEN** the owner opens a have list that is not filed under a Cosmo profile
- **THEN** its Trade line says it can't go on Trade and why

#### Scenario: Sale list
- **WHEN** sale list "binary sale", bound to a Cosmo profile, is in the owner's Sell post on Trade
- **THEN** its objekts are on Market, the post is on `/trade` as a WTS post, and For you matches it as a have list

#### Scenario: Unbound sale list
- **WHEN** the owner opens a sale list that is not filed under a Cosmo profile
- **THEN** its Trade line says it can't go on Trade and why, with no Post it

#### Scenario: Editing one half of a pair
- **WHEN** want list "binary hunt" is on Trade and linked to have list "spares", which is off Trade, and the owner edits only the description of "binary hunt"
- **THEN** "spares" stays off Trade, the two stay linked, and "binary hunt" keeps its Open to

#### Scenario: Saving a sale list keeps its post
- **WHEN** sale list "binary sale" is in a Sell post with want list "binary hunt", and the owner edits only its name
- **THEN** both lists stay on Trade, still one post, and "binary sale" stays on Market and Sell or swap

#### Scenario: Save from an old tab
- **WHEN** a tab opened before this rule saves sale list "binary sale", which is on Trade, with its switch off
- **THEN** "binary sale" stays on Trade and on Market

### Requirement: Trade line in the list form
The edit form of a have, want or sale list SHALL show one Trade line: the post that holds the list, with its tags, pair and option, or that the list is off Trade. A sale list's line in a post SHALL also name its Open to (Sell only or Sell or swap) and Market. It SHALL offer Edit post when the list is in a post on Trade, opening the composer on that post (see `web-trade-browse`), and otherwise no button: the line says to copy the list into a post's side to trade it. Opened from the composer's Edit list, the form SHALL show no Trade line. Creating a list SHALL offer no Post it.

#### Scenario: List in a post
- **WHEN** the owner edits want list "binary hunt", which is in a Swap post with "spares" that would also pay
- **THEN** the Trade line reads "In your Swap post" with WTT and WTB, "Paired with spares · Would also pay", and Edit post

#### Scenario: Paired, off Trade
- **WHEN** the owner took that Swap post off Trade and edits "binary hunt"
- **THEN** the Trade line reads "Paired with spares · Off Trade", says to copy the list into a post's side to trade it, and offers no button

#### Scenario: Not on Trade
- **WHEN** the owner edits a want list in no post and paired with nothing
- **THEN** the Trade line reads "Not on Trade", says to copy it into a post's side to trade it, and offers no button

#### Scenario: Just created
- **WHEN** the owner creates have list "spares"
- **THEN** the dialog closes with "List created" and offers no Post it

#### Scenario: Sale list, Sell only
- **WHEN** the owner edits sale list "store stock", alone in a Sell post and Sell only
- **THEN** the Trade line reads "In your Sell post" with WTS, "Sell only · Also on Market", and Edit post

#### Scenario: Sale list, Sell or swap with a want list
- **WHEN** the owner edits sale list "binary sale", in a Sell post with want list "binary hunt" that would also pay
- **THEN** the Trade line reads "In your Sell post" with WTS, WTT and WTB, "Sell or swap · Paired with binary hunt · Would also pay · Also on Market", and Edit post, which opens the composer on that Sell post

#### Scenario: Sale list never posted
- **WHEN** the owner edits a bound sale list in no post and paired with nothing
- **THEN** the Trade line reads "Not on Trade", says to copy it into a post's side to trade it, and offers no button

#### Scenario: Sale pair off Trade
- **WHEN** the owner took that Sell post off Trade and edits "binary sale"
- **THEN** the Trade line reads "Paired with binary hunt · Off Trade", says to copy the list into a post's side to trade it, and offers no button

#### Scenario: Sale list just created
- **WHEN** the owner creates sale list "binary sale" bound to a Cosmo profile
- **THEN** the dialog closes with "List created" and offers no Post it

#### Scenario: Unbound sale list just created
- **WHEN** the owner creates a sale list not bound to a Cosmo profile
- **THEN** the dialog closes without offering Post it

#### Scenario: Want list in a Sell post
- **WHEN** the owner edits want list "binary hunt", in a Sell post with sale list "binary sale", open to swaps, that would also pay
- **THEN** the Trade line reads "In your Sell post" with WTS, WTT and WTB, and "Paired with binary sale · Would also pay", naming neither Open to nor Market

#### Scenario: Want list paired with a sale list, off Trade
- **WHEN** the owner took that Sell post off Trade and edits "binary hunt"
- **THEN** the Trade line reads "Paired with binary sale · Off Trade", says to copy the list into a post's side to trade it, and offers no button

#### Scenario: Created from the composer
- **WHEN** the owner fills a side in the post composer
- **THEN** no list is added to `/list`, and nothing offers Post it

#### Scenario: Edited from the composer
- **WHEN** the owner activates Edit list on "binary hunt" in the composer
- **THEN** the form shows no Trade line, and saving keeps the owner on the composer with its choices

### Requirement: Open to in the list form
The form of a want list that is not on Trade, and the form creating a want list, SHALL offer its Open to as one choice of Swaps only, Swaps or buying and Buying only, each saying what it matches; a new want list starts at Swaps or buying. A want list linked to a have or sale list SHALL NOT be offered Buying only. A want list on Trade, and a form opened from the post composer, SHALL show no choice: the post sets it.

#### Scenario: Change it off Trade
- **WHEN** the owner edits want list "bulk buys", off Trade and set to Swaps or buying, picks Buying only and saves
- **THEN** its header and its row show Buying only, it stays off Trade, and on the next load a have list's entry no longer counts against it in For you, Can swap or want-list alerts

#### Scenario: Create with a choice
- **WHEN** the user creates want list "hunt" and picks Swaps only
- **THEN** "hunt" is saved off Trade and open to swaps only, and its header and its row show Swaps only

#### Scenario: Copy keeps and changes it
- **WHEN** the owner copies want list "bulk buys", set to Buying only, from its row
- **THEN** the form starts at Buying only, and the copy saves the choice the form holds

#### Scenario: On Trade
- **WHEN** the owner edits want list "binary hunt", which is on Trade
- **THEN** the form shows no Open to choice, and saving keeps the Open to its post set

#### Scenario: Paired off Trade
- **WHEN** the owner edits want list "binary hunt", paired with have list "spares" and off Trade
- **THEN** Buying only is disabled and says a paired want list takes swaps, and a request that saves it as Buying only is refused

#### Scenario: Unsaved choice
- **WHEN** the owner of want list "binary hunt", in a post taken off Trade, changes the choice and has not saved
- **THEN** the Trade line asks to save first

#### Scenario: Posted while the form was open
- **WHEN** the owner opens the form of off-Trade want list "bulk buys", whose post goes back on Trade from another tab, then saves the form with another choice
- **THEN** the save keeps the post's Open to and saves the form's other fields

#### Scenario: From the composer
- **WHEN** the owner opens Edit list on a want side of an existing post in the post composer
- **THEN** the form shows no Open to choice

#### Scenario: Old tab
- **WHEN** a tab opened before this rule saves want list "bulk buys"
- **THEN** "bulk buys" keeps its Open to

### Requirement: Sale list Open to in the list form
The form of a sale list bound to a Cosmo profile and not on Trade, and the form creating a bound sale list, SHALL offer its Open to as one choice of Sell only and Sell or swap, each saying which want lists it matches; a new sale list starts at Sell only. A sale list paired with a want list SHALL NOT be offered Sell only. A sale list on Trade, one not bound to a profile, and a form opened from the post composer SHALL show no choice.

#### Scenario: Change it off Trade
- **WHEN** the owner edits "binary sale", bound, off Trade, set to Sell only and holding SeoYeon 204Z, which rin.trades's want list on Trade, open to swaps only, asks for, picks Sell or swap and saves
- **THEN** its header and its row show Sell or swap, it stays off Trade, and on the next load SeoYeon 204Z counts as one the user has that rin.trades wants on Browse and For you

#### Scenario: Create with a choice
- **WHEN** the user creates sale list "binary sale", bound to a Cosmo profile, and picks Sell or swap
- **THEN** "binary sale" is saved off Trade and Sell or swap, and its header and its row show Sell or swap

#### Scenario: Create unbound
- **WHEN** the user creates a sale list and turns profile binding off
- **THEN** the form shows no Open to choice, and the list is saved Sell only

#### Scenario: Copy keeps and changes it
- **WHEN** the owner copies "binary sale", set to Sell or swap, from its row as a sale list
- **THEN** the form starts at Sell or swap, and the copy saves the choice the form holds

#### Scenario: Copy as another type
- **WHEN** the owner copies "binary sale", set to Sell or swap, and picks Have
- **THEN** the form shows no sale Open to choice, and the copy is a have list

#### Scenario: On Trade
- **WHEN** the owner edits sale list "store stock", which is on Trade
- **THEN** the form shows no Open to choice, and saving keeps the Open to its post set

#### Scenario: Paired off Trade
- **WHEN** the owner edits "binary sale", paired with want list "binary hunt" and off Trade
- **THEN** Sell only is disabled and says a paired sale list takes swaps, and a request that saves it as Sell only is refused

#### Scenario: Unsaved choice
- **WHEN** the owner changes the choice and has not saved
- **THEN** the Trade line asks to save first

#### Scenario: Post it takes the choice
- **WHEN** the owner has saved "binary sale", in no post and paired with nothing, as Sell or swap
- **THEN** its Trade line offers no Post it, and copying it into a post's Selling side leaves that side's "Also open to swaps" as the composer sets it

#### Scenario: Posted while the form was open
- **WHEN** the owner opens the form of off-Trade "binary sale", whose post goes back on Trade from another tab, then saves the form with another choice
- **THEN** the save keeps the post's Open to and saves the form's other fields

#### Scenario: From the composer
- **WHEN** the owner opens Edit list on the sale side of an existing post in the post composer
- **THEN** the form shows no Open to choice

#### Scenario: Old tab
- **WHEN** a tab opened before this rule saves "binary sale", or creates a sale list
- **THEN** "binary sale" keeps its Open to, and the new list is Sell only

## ADDED Requirements

### Requirement: A post's own lists
A list the post composer makes for a post's side SHALL never show where lists are managed: `/list`, the My lists menu, Add to list, Discord format, chat's attach picker, the Compare page's targets, Copy from a list… sources and a profile's Lists tab. It SHALL have no address under a profile, even when bound to one. Where the viewer trades, it SHALL show by its post's label: Compare with on For you, the offer builder's give side and Market's marks of the viewer's lists.

#### Scenario: Not among the viewer's lists
- **WHEN** the viewer has posted `#P-007` from the composer and opens `/list`
- **THEN** no list of `#P-007` is listed, and the My lists menu and Add to list offer none

#### Scenario: Compare with
- **WHEN** the viewer opens Compare with on For you
- **THEN** it offers `#P-007`'s want side by the label `#P-007`

#### Scenario: Profile's Lists tab
- **WHEN** a visitor opens the Lists tab of the profile `#P-007`'s Has side is bound to
- **THEN** no list of `#P-007` is listed
