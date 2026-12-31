# Spec Delta

## ADDED Requirements

### Requirement: What counts as an extra
A collection SHALL be an extra when the viewer holds two or more copies of it that can be transferred, counted over all their linked Cosmo profiles, Original and RS together. A copy SHALL count for as long as a profile holds it, also while it is on a list, in a post, in an open offer or in a trade in progress. The list a picker adds to, its filters and its other switches SHALL not change the count.

#### Scenario: One on each profile
- **WHEN** "rin" and "rin.box" are the viewer's linked profiles and each holds one SeoYeon 204Z that can be transferred
- **THEN** SeoYeon 204Z is an extra

#### Scenario: One can't be transferred
- **WHEN** the viewer holds two Kaede 301Z, and one of them can't be transferred
- **THEN** Kaede 301Z is not an extra

#### Scenario: One Original and one RS
- **WHEN** the viewer holds one Original and one RS of JiWoo 107Z
- **THEN** JiWoo 107Z is an extra

#### Scenario: One in a trade in progress
- **WHEN** the viewer holds two HeeJin 101Z, and one is in a trade in progress
- **THEN** HeeJin 101Z is an extra until that copy leaves the profile

### Requirement: Only extras in Add objekts
On a have or sale side, Add objekts SHALL offer an **Only extras** switch that leaves out every collection that is not an extra (see What counts as an extra) before the sheet pages, so no page comes back short. A tile left SHALL still stand for every copy the list's own profile holds, with its marks, and Select all SHALL still check each one that can be added. The switch SHALL be off each time the sheet opens, and SHALL not show on a want side or for a list bound to no Cosmo profile.

#### Scenario: The only copy is left out
- **WHEN** "spares" is bound to "rin", the viewer's one linked profile, which holds one HyeRin 301Z and five SeoYeon 204Z, all transferable, and the switch is on
- **THEN** SeoYeon 204Z reads "Choose from 5 serials", and HyeRin 301Z has no tile

#### Scenario: The other copy is on another profile
- **WHEN** "rin" holds SeoYeon 204Z #537, "rin.box" holds #812, and the viewer turns the switch on in Add objekts on "spares", bound to "rin"
- **THEN** the SeoYeon 204Z tile reads "#537", and #812 is not offered

#### Scenario: One of two already on the list
- **WHEN** "rin" holds two Mayu 210Z, and one is on "spares"
- **THEN** with the switch on the tile reads "Choose from 1 serial" and "1 on this list"

#### Scenario: Pages stay full
- **WHEN** "rin" holds one copy each of 500 collections and two each of 150 others, and the switch is on
- **THEN** the first page holds 100 of the 150 collections, and the next page the other 50

### Requirement: Only extras keeps ticks in Add objekts
Turning Only extras on or off SHALL show the first page again and keep every tick. A ticked copy whose collection it leaves out SHALL stay in the tray and be added.

#### Scenario: Ticked before the switch
- **WHEN** the viewer ticks HyeRin 301Z #1203, the only one they hold, and turns the switch on
- **THEN** its tile leaves the grid, the tray and Add still count it, and Add puts it on the list

### Requirement: Nothing left under Only extras in Add objekts
When Only extras is on and the sheet has nothing to show, whatever the search, filters and Hide not transferable are, it SHALL read "No extras to show", say that an extra is a collection held two or more times that can be transferred, over all linked profiles, and offer Turn off, which turns only this switch off.

#### Scenario: No extras
- **WHEN** the viewer holds one copy of each of their collections and Only extras is on
- **THEN** the sheet reads "No extras to show", and Turn off shows their objekts

#### Scenario: Searching for a single
- **WHEN** Only extras is on and the viewer searches "HyeRin 301Z", of which they hold one
- **THEN** the sheet reads "No extras to show" with Turn off, and after Turn off the search stays and HyeRin 301Z shows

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
Wherever a post's label shows, the post's name SHALL show before it when the post has one: post blocks on Browse, For you and the person and post pages, Your posts and its Not on Trade items, the post's ⋯ menu's accessible name, the sheet of a side of the post's own, the composer's reasons naming another post, chat post cards (see `web-chat`), and Offer on's choices in the offer builder. Offer on when closed SHALL show the name alone. A post without a name SHALL show its label alone, as before. Where a post is named through its lead list's name, the label SHALL stay.

#### Scenario: Menu name
- **WHEN** a screen reader user reaches the ⋯ menu of "Spare SeoYeons" `#P-022`
- **THEN** it is announced as more actions for the post "Spare SeoYeons" `#P-022`

#### Scenario: Unnamed post
- **WHEN** a visitor sees rin.trades's unnamed post `#P-007`
- **THEN** it reads its tags and `#P-007`, as before

#### Scenario: Offer on keeps the label
- **WHEN** kaede.k makes an offer on "Spare SeoYeons" `#P-022`, made in the composer
- **THEN** its choice in Offer on's menu reads `#P-022` Spare SeoYeons, and Offer on when closed reads "Spare SeoYeons"

### Requirement: Make offer on a post
Each row that shows Message SHALL also offer Make offer. It opens the offer builder for the person, addressed to the row's lead post's own list: the have list of a pair, or the post's only list. You get SHALL ask from one of the person's have and sale lists on Trade, the post chosen under Offer on, which opens on the post the row's matches came from, else the row's lead post when it is a have or sale list, else the person's first such list (see `web-trade-offers` Choosing the post and Where Offer on opens); when they have none, You get asks for nothing.

The builder SHALL open with the viewer's matches with the person already added, chosen from those the row counts under the current Compare with list by the rule the row's chip follows (see `web-trade-offers` Matches added when the builder opens), and with none when the row has no match. The builder shows both sides' objekts in the page.

A person with no linked Cosmo profile has no Trade handle and so no offer page (see `web-trade-person-pages` Trade handle), and an offer to them could never be accepted. For them, Make offer SHALL show disabled, staying focusable, and say that offers need a linked Cosmo profile, which they have not linked yet; activating it SHALL say the same. It SHALL never be left out without a reason while Message shows.

#### Scenario: From a WTT post
- **WHEN** a user activates Make offer on rin.trades's row, whose lead post is the have list "doubles" with the most matches, and rin.trades also has the sale list "spares" on Trade
- **THEN** the builder opens addressed to rin.trades, Offer on reads "doubles" and offers "spares", and You get's picker lists the entries of "doubles" only

#### Scenario: WTB post
- **WHEN** a user activates Make offer on a row whose only post is a WTB post wanting HaSeul 302Z open to swaps, and holds a sendable copy of it on a have list
- **THEN** the builder opens with that copy under You give and the line "Added 1 you give from your match", You give's picker lists the copy as picked, and You get's picker asks from the one of the person's have and sale lists chosen under Offer on, or You get has no picker when they have none

#### Scenario: Row with no match
- **WHEN** a user activates Make offer on a row with no header sentence, since nothing matches
- **THEN** the builder opens with nothing under You give or You get

#### Scenario: Person with no Cosmo profile
- **WHEN** a signed-in user sees the row of hana, whose account links no Cosmo profile and whose only post is a want list
- **THEN** the row shows Message and a disabled Make offer, and focusing or activating Make offer says that offers need a linked Cosmo profile, which hana hasn't linked yet

### Requirement: Hide not transferable in Add objekts
On a have or sale side, Add objekts SHALL offer a Hide not transferable switch that leaves out every copy that can't be transferred before the sheet pages, so tiles, their counts and the serial dialog cover only the copies left, and a collection with none left has no tile. When it leaves nothing to show and Only extras is off, the sheet SHALL read "Nothing transferable to show" with Turn off. A want side SHALL show no such switch.

#### Scenario: Copies left out of a tile
- **WHEN** "rin" holds SeoYeon 204Z #7, which can't be transferred, and #31 and #90, and the viewer turns on Hide not transferable
- **THEN** the SeoYeon 204Z tile reads "Choose from 2 serials" with no "not transferable" line, and its serial dialog lists #31 and #90 only

#### Scenario: Nothing transferable left
- **WHEN** every copy "rin" holds can't be transferred and Hide not transferable is on
- **THEN** the sheet reads "Nothing transferable to show", and Turn off turns the switch off and shows the copies again

### Requirement: Sort and Hide not transferable shared with the offer pickers
Add objekts' Sort and Hide not transferable SHALL be the offer pickers' own settings: a choice made in Add objekts or in an offer picker SHALL apply in both and be kept for next time. Only extras SHALL be neither shared nor kept. Below `sm` all three SHALL sit behind the Filters button, which counts each switch that is on and not Sort.

#### Scenario: Shared with the offer pickers
- **WHEN** the viewer turns on Hide not transferable in Add objekts, then opens You give's picker in the offer builder
- **THEN** Hide not transferable is on there too

#### Scenario: Phone filters
- **WHEN** the viewer opens Add objekts on "spares" at 390 px with Hide not transferable on and no filter set
- **THEN** the search field and "Filters 1" sit on one row above the grid, and choosing Filters shows the filters, Sort, Hide not transferable and Only extras

#### Scenario: Only extras not kept
- **WHEN** the viewer turns on Only extras in Add objekts on "spares", closes the sheet and opens it again, or opens You give's picker
- **THEN** Only extras is off

#### Scenario: Both switches on a phone
- **WHEN** the viewer opens Add objekts on "spares" at 390 px with Hide not transferable and Only extras on and no filter set
- **THEN** the Filters button reads "Filters 2"
