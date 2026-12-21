# Spec Delta

## MODIFIED Requirements

### Requirement: Show on Trade
A have, want or sale list SHALL be on Trade or not, off by default; it is what other specs call discoverable. A list goes on Trade only as a side of a post, through the post composer (see `web-trade-browse`): followed by a side (Follow a list in the composer), or copied into one (Copy from a list into a side). No list form offers a switch for it. With a list on Trade:
- a have or want list SHALL be on the `/trade` feed (see `web-trade-browse`) and take part in matching (For you, want alerts and the offer picker);
- a sale list SHALL additionally be on Market and in each objekt's Market tab.

Off Trade the list SHALL be in none of these for anyone else. Its owner's own matches and alerts still read it: every want list, and a have or sale list while it is bound to a Cosmo profile (see `web-trade-for-you` Account-wide matches and `web-notifications`).
- A have or sale list not filed under a Cosmo profile cannot be on Trade; its Trade line SHALL say why.
- Putting a list on Trade SHALL count as a bump of that list, unless its owner bumped in the last 24 hours, in which case it takes that bump's time (see `web-trade-browse` Bump).
- Saving a list from its form SHALL change neither its link, nor a want or sale list's Open to while the list is on Trade, nor whether the list is on Trade; those are the post's, set through the post composer. A want list off Trade, and a bound sale list off Trade, take their Open to from the form (see Open to in the list form and Sale list Open to in the list form). A save that still carries a sale list's Trade state, from a tab opened before this rule, SHALL keep the list's current state.

#### Scenario: Turn on from the form
- **WHEN** the owner edits want list "bulk buys", which is in no post
- **THEN** the form offers no switch to put it on Trade, and its Trade line reads "Not on Trade" with Post this list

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
- **THEN** its Trade line says it can't go on Trade and why, with no Post this list

#### Scenario: Editing one half of a pair
- **WHEN** want list "binary hunt" is on Trade and linked to have list "spares", which is off Trade, and the owner edits only the description of "binary hunt"
- **THEN** "spares" stays off Trade, the two stay linked, and "binary hunt" keeps its Open to

#### Scenario: Saving a sale list keeps its post
- **WHEN** sale list "binary sale" is in a Sell post with want list "binary hunt", and the owner edits only its name
- **THEN** both lists stay on Trade, still one post, and "binary sale" stays on Market and Sell or swap

#### Scenario: Save from an old tab
- **WHEN** a tab opened before this rule saves sale list "binary sale", which is on Trade, with its switch off
- **THEN** "binary sale" stays on Trade and on Market

#### Scenario: Followed by a post
- **WHEN** the owner's new Swap post follows have list "spares" on Has and is posted
- **THEN** "spares" is on Trade, and an objekt added to "spares" on its list page shows on the post

### Requirement: Trade line in the list form
The edit form of a have, want or sale list SHALL show one Trade line: the post that holds the list, with its tags, pair and option, or that the list is off Trade. A sale list's line in a post SHALL also name its Open to (Sell only or Sell or swap) and Market. It SHALL offer Edit post when the list is in a post on Trade, opening the composer on that post, and Post this list when the list can go on Trade and is in none, opening the composer on a new post that follows it (its pair partner too). Opened from the composer's Edit list, the form SHALL show no Trade line. Creating a list SHALL offer no Post it.

#### Scenario: List in a post
- **WHEN** the owner edits want list "binary hunt", which is in a Swap post with "spares" that would also pay
- **THEN** the Trade line reads "In your Swap post" with WTT and WTB, "Paired with spares · Would also pay", and Edit post

#### Scenario: Paired, off Trade
- **WHEN** the owner took that Swap post off Trade and edits "binary hunt"
- **THEN** the Trade line reads "Paired with spares · Off Trade" and offers Post this list, which opens a new Swap post following "spares" and "binary hunt"

#### Scenario: Not on Trade
- **WHEN** the owner edits a want list in no post and paired with nothing
- **THEN** the Trade line reads "Not on Trade", says posting it follows the list, and offers Post this list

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
- **THEN** the Trade line reads "Not on Trade" and offers Post this list, which opens a new Sell post following it

#### Scenario: Sale pair off Trade
- **WHEN** the owner took that Sell post off Trade and edits "binary sale"
- **THEN** the Trade line reads "Paired with binary hunt · Off Trade" and offers Post this list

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
- **THEN** the Trade line reads "Paired with binary sale · Off Trade" and offers Post this list

#### Scenario: Created from the composer
- **WHEN** the owner fills a side in the post composer
- **THEN** no list is added to `/list`, and nothing offers Post it

#### Scenario: Edited from the composer
- **WHEN** the owner activates Edit list on "binary hunt" in the composer
- **THEN** the form shows no Trade line, and saving keeps the owner on the composer with its choices

#### Scenario: Unsaved changes
- **WHEN** the owner changes the name of want list "bulk buys", in no post, and activates Post this list before saving
- **THEN** the Trade line asks to save first, and the composer does not open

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
- **WHEN** the owner has saved "binary sale", in no post and paired with nothing, as Sell or swap, and activates Post this list
- **THEN** the composer opens a new Sell post following "binary sale" with "Also open to swaps" ticked

#### Scenario: Posted while the form was open
- **WHEN** the owner opens the form of off-Trade "binary sale", whose post goes back on Trade from another tab, then saves the form with another choice
- **THEN** the save keeps the post's Open to and saves the form's other fields

#### Scenario: From the composer
- **WHEN** the owner opens Edit list on the sale side of an existing post in the post composer
- **THEN** the form shows no Open to choice

#### Scenario: Old tab
- **WHEN** a tab opened before this rule saves "binary sale", or creates a sale list
- **THEN** "binary sale" keeps its Open to, and the new list is Sell only
