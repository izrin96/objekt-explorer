# web-lists Specification

## Purpose
Lists on `apps/web`: collections of objekts a signed-in user curates, trades from and
shares, including sale lists with prices.

## Requirements

### Requirement: Manage lists
A signed-in user SHALL see their lists at `/list` and create, edit and delete them. A list
has a name, a type (general, have, want, sale), a currency when it is a sale list, a
description, and an optional Cosmo profile it is filed under with a flag deciding whether that
profile's Lists tab shows it. A have, want or sale list's link and place on Trade are set in
the post composer (see `web-trade-browse`), and its edit form shows the Trade line instead
(see Trade line in the list form); a want list's Open to, and a bound sale list's, are set
there while the list is on Trade, and in its form while it is off (see Open to in the list
form and Sale list Open to in the list form).
Every want list alerts its owner to new matches, whether or
not it is on Trade (see `web-notifications`). A signed-out visitor SHALL be sent to
`/login?redirect=/list`.

List type SHALL be the first field of the create form, above Name. It SHALL be a segmented
control showing all four types at once, one selected, operable by keyboard as one radio
group, with the chosen type's description under it. Changing the type SHALL show or hide the
fields that depend on it (currency, profile binding) without clearing what the user already
typed in Name or Description. The edit form SHALL show the list's type at the top as a
read-only type badge, since a list's type cannot change after it is created, and the badge's
description SHALL say that Copy as new list makes a list of another type or binding (see Copy
as new list).

#### Scenario: Sale list needs a currency
- **WHEN** the user picks the sale type and leaves currency empty
- **THEN** the form refuses to submit and marks currency

#### Scenario: Profile-bound but hidden
- **WHEN** a list is filed under a profile with the show-on-profile flag off
- **THEN** its row on `/list` carries the profile chip and the profile's Lists tab does not show it

#### Scenario: Type comes first
- **WHEN** a user opens the create list dialog
- **THEN** the first field is List type, showing General, Have, Want and Sale side by side with General selected and its description under it, and Name follows it

#### Scenario: Switching type keeps the name
- **WHEN** the user types a name, then picks Want
- **THEN** the name stays, and the form shows the Open to choice at Swaps or buying, and no linked list or Trade switch

#### Scenario: Sale form has no Trade switch
- **WHEN** the user with a linked Cosmo profile picks the sale type in the create form
- **THEN** the form shows currency, profile binding and the Open to choice at Sell only, and no Show on Market and Trade switch

#### Scenario: Type on edit
- **WHEN** a user opens the edit dialog of a have list
- **THEN** the top of the form shows a Have badge and no control to change the type, and its description names Copy as new list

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

### Requirement: List URL in the edit form
The edit form of a list filed under a Cosmo profile SHALL show its profile-scoped URL with a Regenerate URL from new name choice. Unticked, the field SHALL show the current profile slug. Ticked, it SHALL show the slug the server would give the typed name now, `-<counter>` suffix included, following the name as it is typed. Until the first answer, or when the server cannot answer, it SHALL say the URL will be made from the name on save.

#### Scenario: Current URL
- **WHEN** the owner opens the edit dialog of list "Spares" filed under profile "izrin96" with profile slug `spares`
- **THEN** the List URL field reads `/@izrin96/list/` followed by `spares`

#### Scenario: Regenerate ticked
- **WHEN** the owner renames the list "Binary spares" and ticks Regenerate URL from new name
- **THEN** the List URL field shows `binary-spares`

#### Scenario: A taken slug
- **WHEN** another of that profile's lists holds `binary-spares`, and the owner renames the list "Binary spares" with Regenerate URL from new name ticked
- **THEN** the List URL field shows `binary-spares-2`

#### Scenario: Typing
- **WHEN** Regenerate URL from new name is ticked and the owner changes the name to "Binary trade"
- **THEN** the field keeps its last slug while the owner types, then shows `binary-trade`

#### Scenario: Before the first answer or on failure
- **WHEN** the owner ticks Regenerate URL from new name and the server has not answered yet, or refuses or fails
- **THEN** the List URL field shows no slug and says the URL will be made from the name when the list is saved

#### Scenario: A name with no letters the slug keeps
- **WHEN** the owner renames the list "!!!" with Regenerate URL from new name ticked
- **THEN** the List URL field shows the list's plain list slug, and saving gives it that slug

#### Scenario: Unticking
- **WHEN** the owner ticks Regenerate URL from new name and unticks it again
- **THEN** the List URL field shows the current profile slug again, and saving keeps it

### Requirement: Slug preview is the owner's
The server SHALL answer a slug preview only for the caller's own list filed under a profile, SHALL write nothing for it, and SHALL limit how often one user asks.

#### Scenario: Another user's list
- **WHEN** a signed-in user asks for a slug preview of a list they do not own
- **THEN** the server answers not found and reveals no slug

#### Scenario: Asking too often
- **WHEN** one user asks for more previews in a minute than the limit allows
- **THEN** the server refuses with the rate-limit refusal, and the field says the URL will be made from the name on save

### Requirement: List rows
Lists SHALL show as rows on `/list` and on a profile's Lists tab. A row SHALL show the list's latest artworks (five slots on wider screens, dashed where the list has fewer; up to three overlapping on a phone), its name linking to the list, and one line with the objekt count, the Bound badge, On Trade with its post's tags, to its owner the Open to of a want list, or of a bound sale list, while it is off Trade (see Open to on a want list off Trade and Open to on a sale list off Trade), a sale list's currency, and chips for the linked list and the Cosmo profile; the profile chip SHALL be left out on that profile's own tab. A row's menu SHALL offer Copy link to everyone, and Edit, Copy as new list and Delete to the owner.

`/list` SHALL group the rows into Want, Have, Sale and General sections in that order, each headed by its type in the type's colour and its number of lists, and leave out a type with no list.

A profile's Lists tab SHALL show two columns side by side on wider screens, stacked on a phone: Has, holding its have and sale lists, with a Sale badge on each sale list, and Wants, holding its want lists. Its general lists SHALL follow under Other lists. A column with no list SHALL say so in its place; a profile with no have, sale or want list SHALL show neither column.

#### Scenario: Own lists by type
- **WHEN** a user with two want lists and one sale list opens `/list`
- **THEN** the page shows a Want section of two rows, then a Sale section of one, and no Have or General section

#### Scenario: A visitor reads a profile
- **WHEN** a visitor opens the Lists tab of a profile with have list "spares", sale list "binary sale" and want list "binary hunt"
- **THEN** Has lists "spares" and "binary sale", the second with a Sale badge, Wants lists "binary hunt", and no row carries the profile chip

#### Scenario: Only general lists
- **WHEN** a visitor opens the Lists tab of a profile whose only list is a general list
- **THEN** the tab shows that list under Other lists and no Has or Wants column

### Requirement: Entries
From the objekt grid a signed-in user SHALL add one or many objekts to a list through a
card menu item and a selection-bar action; duplicates SHALL be skipped and the count of
skipped ones reported. A profile-bound list SHALL take only copies its profile owns, and the
count of objekts it took none of SHALL be reported apart from the duplicates, naming the
profile. On their own list the owner SHALL remove entries and, on a sale list,
set a price, mark quote-your-own-price or clear the price on one or many entries at once.
The list view SHALL honour the list's configured column count.

#### Scenario: Skipped duplicates
- **WHEN** the user adds three objekts of which one is already in the list
- **THEN** two are added and the message says one was skipped

#### Scenario: Objekts the bound profile does not own
- **WHEN** the user adds to a profile-bound list two objekts, one of which that profile holds no copy of
- **THEN** one is added and the message says one is not owned by that profile, not that it is already in the list

### Requirement: Share, export and Discord format
The list header SHALL copy the list's share link, download the list as CSV, and open the
Discord format dialog which produces formatted text grouped by member or season in default
or compact style, copyable to the clipboard. The same dialog SHALL be reachable from the
profile header and the account menu for the user's Have and Want lists.

#### Scenario: Export
- **WHEN** the owner activates Export
- **THEN** a CSV file named after the list downloads with one row per entry

### Requirement: Find matches shortcut
On their own want list, or their own have or sale list bound to a Cosmo profile, the owner SHALL see a Find matches control in the list header. Once it is known, and only for a list that compares both ways, the control SHALL show the number of mutual people for that list: the number the Mutual option reads (Mutual N) when the link opens, so people whose posts are all idle are left out of both and the two numbers never disagree. A list that opens on Any SHALL show no number. Activating it SHALL open For you with Compare with naming that list:
- `/trade/for-you?match=mutual&list=<slug>` when the list compares both ways, because its linked list also takes part in Trade;
- `/trade/for-you?match=any&list=<slug>` otherwise.

Other visitors SHALL not see the control.

#### Scenario: Owner opens matches
- **WHEN** the owner of have list "spares", linked to want list "binary hunt", activates Find matches
- **THEN** the browser is at `/trade/for-you?match=mutual&list=spares`, with Matches on Mutual and Compare with naming "spares"

#### Scenario: Owner opens matches for a lone list
- **WHEN** the owner of sale list "duplicates" activates Find matches
- **THEN** the browser is at `/trade/for-you?match=any&list=duplicates`, with Matches on Any and Compare with naming "duplicates"

#### Scenario: Visitor
- **WHEN** a signed-in user opens someone else's have list
- **THEN** no Find matches control is shown

#### Scenario: Count agrees with Mutual
- **WHEN** have list "spares" has 3 mutual people, one of whom has only idle posts, and the owner views its header
- **THEN** Find matches reads 2, and the link opens on Mutual, its button reading "Can swap 2"

#### Scenario: Lone list has no count
- **WHEN** the owner views sale list "duplicates"
- **THEN** Find matches shows no number

### Requirement: Show on Trade
A have, want or sale list SHALL be on Trade or not, off by default; it is what other specs call discoverable. A list goes on Trade only as a side of a post, through the post composer (see `web-trade-browse`): followed by a side (Follow a list in the composer), or copied into one (Copy from a list into a side). No list form offers a switch for it. With a list on Trade:
- a have or want list SHALL be on the `/trade` feed (see `web-trade-browse`) and take part in matching (For you, want alerts and the offer picker);
- a sale list SHALL additionally be on Market and in each objekt's Market tab.

Off Trade the list SHALL be in none of these for anyone else. Its owner's own matches and alerts still read it: every want list, and a have or sale list while it is bound to a Cosmo profile (see `web-trade-for-you` Account-wide matches and `web-notifications`), except a post's own list while its side is off Trade (see A post's own lists).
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

### Requirement: On Trade mark in the list header
A list header SHALL mark a list that is on Trade with an On Trade badge, for every visitor. The badge SHALL link to the page of the post the list is in (see `web-trade-person-pages` Post page), reached through the list's Cosmo profile, or its linked list's when the list has none; a list with neither SHALL link to `/trade`. The On Trade badge on the list's row SHALL link the same way. Neither link SHALL load the post page ahead of a click. After it, the header and the list's row on `/list` SHALL show the tags of the post the list is in, as Trade tags it (see `web-trade-browse`): its linked list joins the post when that list is on Trade too. A list off Trade SHALL show no tags. A list on Trade SHALL NOT name its Open to in words, since its tags say it; a want list, or a bound sale list, off Trade names it to its owner only (see Open to on a want list off Trade and Open to on a sale list off Trade).

#### Scenario: Visitor sees the mark
- **WHEN** a signed-out visitor opens a have list that is on Trade
- **THEN** the header shows the On Trade badge

#### Scenario: Either half of a Swap pair
- **WHEN** have list "spares" and want list "binary hunt", open to swaps or buying, are on Trade as one Swap post
- **THEN** both headers show On Trade, WTT and WTB

#### Scenario: Off Trade
- **WHEN** a want list set to Buying only is not on Trade
- **THEN** its header and its row on `/list` show no tag, and only its owner sees Buying only

#### Scenario: Sale list off Trade
- **WHEN** a bound sale list set to Sell or swap is not on Trade
- **THEN** its header and its row on `/list` show no tag, and only its owner sees Sell or swap

#### Scenario: Badge opens the post
- **WHEN** a visitor activates On Trade on have list "spares", bound to rin.trades's profile and in a Swap post with "binary hunt"
- **THEN** rin.trades's post page for "spares" opens, under rin.trades's handle

#### Scenario: Want half of a pair
- **WHEN** a visitor activates On Trade on want list "binary hunt", which has no profile and is linked to "spares"
- **THEN** the same post page opens, at the anchor's slug

#### Scenario: A want list with no profile
- **WHEN** a want list with no profile and no linked list is on Trade
- **THEN** its On Trade badge links to `/trade`

#### Scenario: Idle post
- **WHEN** a list is on Trade but its post is idle, and a visitor activates its On Trade badge
- **THEN** the post page opens and says the post is no longer on Trade

### Requirement: List type colours
Each list type SHALL have one colour, used wherever the app names that type: list badges on list pages, list rows and the account menu, and post tags and list badges on Trade.
- **Have**, and the WTT tag: teal.
- **Want**, and the WTB tag: amber.
- **Sale**, and the WTS tag: rose.
- **General**: neutral grey.

A badge SHALL show its colour as tinted text on a lightly tinted chip with a matching edge, never as a solid fill. The colours SHALL have light and dark theme values, and the text SHALL contrast at least 4.5:1 with its chip in both themes. Green SHALL be kept for verified and completed states (see `web-verified-trades`), so no list type uses it.

#### Scenario: Same type, same colour
- **WHEN** the user sees their have list "spares" on its list page, in the account menu and as a WTT post on Trade
- **THEN** its Have badge and the WTT tag are the same teal

#### Scenario: Light theme
- **WHEN** the user switches to the light theme
- **THEN** each badge keeps its type's hue, and its text still contrasts at least 4.5:1 with its chip

### Requirement: Want list match option
A want list SHALL carry an **Open to** choice, set by the post that holds it while the list is on Trade, and by its list form while it is off Trade (see Open to in the list form):
- **Swaps only**, what a Swap post saves without "also pay": it matches entries on have lists only;
- **Swaps or buying**, the default for a new want list and what a Swap post saves with "also pay": it matches entries on have lists and on sale lists;
- **Buying only**, what a Buy post saves: it matches entries on sale lists only. Only a want list on its own SHALL be Buying only: a want list linked to a have list, or to a sale list open to swaps, is someone trading, so it SHALL be open to swaps.

Have and general lists carry no choice; a sale list carries its own (see Sale list Open to). A have list's entry, and the entry of a sale list open to swaps, SHALL count against a want list when that want list is open to swaps (Swaps only, or Swaps or buying). A sale list's entry SHALL count against a want list when that want list is open to buying (Swaps or buying, or Buying only). A sale list set to Sell only SHALL never count against a want list open to swaps only. Linking a have list and a want list SHALL NOT change what either list matches. This applies wherever Trade matches a want list against a have or sale list:
- Trade match counts on Browse and For you, in both directions;
- Matches Any and Mutual, and Mutual N;
- want-list alerts and "Someone wants what you have" alerts.

The server SHALL refuse saving a want list linked to a have list as Buying only, and linking a want list set to Buying only to a have list, whether the request comes from the post composer, from creating a list or from editing one.

A request to create a want list that leaves the choice out SHALL save Swaps or buying. A save that turns buying off SHALL leave the list open to swaps, so a want list is never open to nothing. An existing want list SHALL keep the choice it has when this default changes. No existing want list SHALL become Buying only unless its owner picks it.

The list page header and the list's row SHALL name a want list's choice.

#### Scenario: New want list
- **WHEN** a user creates a want list
- **THEN** the form offers Open to at Swaps or buying, and creating it untouched saves Swaps or buying

#### Scenario: Trades only skips a sale list
- **WHEN** the user's want list is open to swaps only, and a partner's sale list, set to Sell only, holds a collection on it
- **THEN** that collection does not count toward the partner on Browse, and no want-list alert is sent for it

#### Scenario: Trades and sales
- **WHEN** the user ticks "also pay" on the Swap post holding the same want list
- **THEN** the list is open to swaps or buying, and the partner's sale entry counts toward them on the next load

#### Scenario: Buying only skips a have list
- **WHEN** the user's want list is in a Buy post, and a partner's have list holds a collection on it
- **THEN** that collection does not count toward the partner on Browse or For you, and no want-list alert is sent for it

#### Scenario: Buying only takes a sale list
- **WHEN** the same want list holds a collection that a partner's sale list holds
- **THEN** that collection counts as "They have N you want" for that partner, and a want-list alert labelled For sale is sent for it while the user has "Someone has what you want" on (see `web-notifications` Which matches alert)

#### Scenario: The other direction
- **WHEN** a partner's want list is open to swaps only and the user's sale list, set to Sell only, holds a collection on it
- **THEN** that collection does not count as "You have N they want" for that partner

#### Scenario: The other direction, buying only
- **WHEN** a partner's want list is set to Buying only, and a collection on it is on the user's bound have list and on none of the user's sale lists
- **THEN** that collection does not count as "You have N they want" for that partner

#### Scenario: Pairing does not change matching
- **WHEN** the user posts have list "spares" and want list "binary hunt", open to swaps only, as one Swap post
- **THEN** "binary hunt" matches the same have lists as before and still no sale lists, and "spares" matches the same want lists as before, those open to swaps and not those set to Buying only

#### Scenario: Older want list
- **WHEN** a user opens Edit post on the Swap post of a want list made before this default
- **THEN** "also pay" is ticked, and saving without touching it keeps Swaps or buying

#### Scenario: Choice shown on the list
- **WHEN** a user opens a want list on Trade set to Buying only
- **THEN** its header and its row on `/list` show the WTB tag beside On Trade, and no "Buying only" text

#### Scenario: Not a want list
- **WHEN** a user creates a have list
- **THEN** the form shows no Open to choice

#### Scenario: A linked want list can't be Buying only
- **WHEN** a request saves want list "store hunt", linked to have list "spares", as Buying only
- **THEN** it is refused, in the composer picking "store hunt" for a Buy post asks to unpair it first, and while "store hunt" is off Trade its form shows Buying only disabled with why

#### Scenario: Linking a Buying only want list from the have list
- **WHEN** a request links want list "bulk buys", set to Buying only, to have list "spares"
- **THEN** it is refused

#### Scenario: Picking a link while Buying only is selected
- **WHEN** the user picks Swap in the composer with have list "spares" and want list "bulk buys", set to Buying only
- **THEN** posting saves "bulk buys" open to swaps: Swaps only, or Swaps or buying with "also pay"

#### Scenario: Buying only on its own
- **WHEN** the user's want list has no link
- **THEN** it can be posted as a Buy post, and Buying only saves

#### Scenario: Sell or swap reaches a swaps-only want list
- **WHEN** the user's want list is open to swaps only, and a partner's sale list, open to swaps, holds a collection on it
- **THEN** that collection counts toward the partner as one they have that the user wants, counts toward Can swap, and a want-list alert is sent for it while the user has "Someone has what you want" on: at once when the want list is in no post that can swap, and otherwise once the user can swap with the partner (see `web-notifications` Which matches alert)

#### Scenario: Unposted want list matches a seller
- **WHEN** a user creates want list "hunt" with SeoYeon 204Z and does not post it, and a partner's sale list set to Sell only and on Trade holds SeoYeon 204Z
- **THEN** that collection counts toward the partner on the user's Browse and For you

#### Scenario: Posting narrows it
- **WHEN** the user then posts "hunt" in a Swap post without "also pay"
- **THEN** "hunt" is Swaps only, and the partner's Sell only entry no longer counts

### Requirement: Copy as new list
The owner's menu on a list row and in the list header SHALL offer Copy as new list. It SHALL open the create form filled in from the source list:
- the name with a copy suffix;
- description, profile, currency, Open to (a want list's into a want copy, a sale list's into a sale copy), columns and hide serial.

Type and profile binding SHALL be editable. The linked list SHALL start empty and the copy SHALL start off Trade. Saving SHALL create a new list, open it, and leave the source unchanged. A copy made from the post composer SHALL be picked there and not opened, its type fixed to the composer side's (see `web-trade-browse` Composer copy form). Other visitors SHALL not see the action.

#### Scenario: Owner copies a have list as a sale list
- **WHEN** the owner of have list "spares", bound to a profile and linked to want list "binary hunt", activates Copy as new list, picks Sale, enters a currency and saves
- **THEN** a sale list "spares (copy)" bound to the same profile exists with the entries of "spares", the browser shows it, and "spares" is still a have list linked to "binary hunt"

#### Scenario: Copy starts off Trade
- **WHEN** the owner copies a want list that is on Trade
- **THEN** the form opens with no linked list, and saving it as is adds no post to `/trade`

#### Scenario: Copying a sale list on Trade
- **WHEN** the owner copies sale list "binary sale", which is on Trade, as a sale list
- **THEN** the form shows no Trade switch, and the copy is off Trade and off Market

#### Scenario: Visitor
- **WHEN** a signed-in user opens the menu on someone else's list
- **THEN** no Copy as new list item is shown

#### Scenario: Open to from another type
- **WHEN** the owner copies a sale list and picks Want
- **THEN** Open to starts at Swaps or buying, as Create does

#### Scenario: Copied from the composer
- **WHEN** the owner copies have list "spares" through Copy a list… in the post composer's Selling for dropdown
- **THEN** the browser stays on the composer with "spares (copy)" picked, and no list page opens

### Requirement: Copied entries
A copy SHALL carry the source's entries in their order, converted to the new list's binding:
- unbound to unbound: every collection, duplicates included;
- bound to unbound: each collection once;
- to a bound list: on the same profile, the copies it still owns and can transfer; otherwise every copy it owns and can transfer of each collection.

On a sale to sale copy, price, quote-your-own-price and note SHALL go with an entry that carries over one to one. Otherwise they SHALL be empty.

#### Scenario: Bound to unbound
- **WHEN** the owner copies a bound have list holding serials #12 and #40 of one collection and one copy of another as a general list
- **THEN** the new list holds two entries, one per collection

#### Scenario: Unbound to bound
- **WHEN** the owner copies an unbound general list of three collections as a have list bound to a profile that owns two copies of the first collection and none of the others
- **THEN** the new list holds those two copies, and two collections are reported left out

#### Scenario: Same profile keeps owned copies
- **WHEN** the owner copies a bound sale list of five copies, one of which the profile has since sent away, as a sale list on the same profile
- **THEN** the new list holds the four owned copies with their prices and notes, and one is reported left out

#### Scenario: Type change drops prices
- **WHEN** the owner copies a sale list with priced entries as a have list
- **THEN** the new list's entries carry no price, quote-your-own-price or note

#### Scenario: Copies that can't be transferred are left out
- **WHEN** the owner copies a bound have list of five copies, one of which can't be transferred, as a have list on the same profile
- **THEN** the new list holds the other four, and one is reported left out

### Requirement: Copy carry-over count
While the copy form's binding or profile differs from the source, the form SHALL show how many entries will be carried over and how many left out, and update it as either changes. After saving, the success message SHALL give the same two numbers.

#### Scenario: Count before saving
- **WHEN** the owner copying an unbound list of ten collections turns on profile binding for a profile owning copies of seven of them
- **THEN** the form says seven collections carry over and three are left out, before anything is saved

#### Scenario: Count after saving
- **WHEN** that copy is saved
- **THEN** the success message says seven were carried over and three left out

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

### Requirement: Want list rules
A want list SHALL hold rules beside its objekts. A rule is one of:
- **Any member of a collection**: a season and collection number, any member, with optional prio members;
- **Class, season and edition**: a class, a season, editions (or any edition) and any member or chosen members. Only First, Special and Motion have editions, and no class of idntt does: there the dialog SHALL offer no Edition choice, and the server SHALL drop any edition sent, so the rule never asks for one that matches nothing.

Each rule SHALL carry Skip ones I own, on by default. Only want lists SHALL hold rules; the server SHALL refuse a rule on any other list.

#### Scenario: Any member of a collection
- **WHEN** the owner of want list "binary hunt" adds the rule CC366, any member, prio YooYeon and NaKyoung
- **THEN** the list holds that rule, and every Cream02 366 collection of every member is wanted, whatever the prio

#### Scenario: idntt has no editions
- **WHEN** the owner picks idntt and First in Add rule
- **THEN** no Edition choice shows, and a rule sent with an edition is saved with none

#### Scenario: Class, season and edition
- **WHEN** the owner adds the rule First, Cream02, 3rd edition, any member
- **THEN** cc117–cc120 of every member are wanted

#### Scenario: Every collection of an artist
- **WHEN** the owner picks tripleS, Any class, Any season and Any member in Add rule
- **THEN** the live line reads "tripleS · any season · any class · any member", no Edition choice shows, and the rule wants every online tripleS collection of every member

#### Scenario: Not a want list
- **WHEN** a request adds a rule to have list "spares"
- **THEN** it is refused

### Requirement: What a rule wants
A rule SHALL want each collection it describes, except, with Skip ones I own on, one the owner holds on any linked address. What a rule wants SHALL follow new collections and the owner's holdings within 15 minutes. Its objekts SHALL count everywhere an objekt added by hand counts. A collection both on the list and in a rule SHALL count once.

#### Scenario: Owner gets one
- **WHEN** the owner of rule CC366, any member, receives YooYeon CC366 on a linked address
- **THEN** within 15 minutes the rule no longer wants YooYeon CC366, and its "can match" count drops by one

#### Scenario: Owner sends one away
- **WHEN** the owner sends Lynn CC366 to someone else
- **THEN** within 15 minutes the rule wants Lynn CC366 again

#### Scenario: Skip ones I own off
- **WHEN** the rule has Skip ones I own off
- **THEN** it wants every collection it describes, held or not

### Requirement: Rule limits
A rule SHALL have no limit on how many objekts it describes; a list SHALL hold at most 20 rules. With Skip ones I own on, a rule that has nothing left to match SHALL NOT be added, and the dialog SHALL say so and offer to turn Skip ones I own off.

#### Scenario: A wide rule
- **WHEN** the owner sets First, any season, any edition
- **THEN** the dialog says how many objekts that covers, and the rule can be added

#### Scenario: Nothing to match
- **WHEN** the owner holds every member's CC366 and sets the rule CC366, any member, with Skip ones I own on
- **THEN** the dialog reads "0 can match", says why, and Add rule is disabled until Skip ones I own is off

### Requirement: Add rule
The owner of a want list SHALL see an Add rule button in the list header, beside Find matches. It SHALL open a dialog with the two kinds of rule as choices that each say what they take and show an example ("One collection, every member", e.g. any CC366; "Every collection of a class, for the members you pick", e.g. Cream02 FCO 3rd, and that any class and any season cover every objekt of a member), the fields of the kind picked, Skip ones I own, and a live line naming the rule with how many objekts it covers, how many the owner holds and how many can match. Exact objekts SHALL still be added from the objekt pages, as today. The owner of a want list with no objekts SHALL also be offered Add rule in the empty list, beside Browse objekts, with a line saying a rule wants everything they are missing of a member or class.

#### Scenario: Live count
- **WHEN** the owner picks First, Cream02, 3rd edition, any member, holding 18 of them
- **THEN** the dialog reads "tripleS · Cream02 · FCO · 3rd · any member", "96 objekts · you own 18 · 78 can match"

#### Scenario: Each kind explains itself
- **WHEN** the owner opens Add rule
- **THEN** Any member of a collection reads "One collection, every member." with "e.g. any CC366: Lynn CC366, Nien CC366 …", and Class, season and edition reads "Every collection of a class, for the members you pick." with "e.g. Cream02 FCO 3rd: 117Z to 120Z, every member. Or any class and season: every SeoYeon objekt"

#### Scenario: Visitor
- **WHEN** someone else opens the list
- **THEN** no Add rule button shows

#### Scenario: Changing the artist
- **WHEN** the owner has typed collection number 366 under tripleS and switches the artist to ARTMS
- **THEN** the collection number is cleared, the season moves to ARTMS's newest, the class stays if ARTMS has it and otherwise becomes ARTMS's first class, and the editions, members and priority members are cleared, so the dialog never carries over a number or class the new artist doesn't have

#### Scenario: Empty want list
- **WHEN** the owner opens their want list "binary hunt", which holds no objekts
- **THEN** the empty list says to tick cards and choose Add to list, or to add a rule to want everything they are missing of a member or class, and offers Browse objekts and Add rule, which opens the Add rule dialog

#### Scenario: Empty have list
- **WHEN** the owner opens their have list "spares", which holds no objekts
- **THEN** the empty list offers no Add rule

### Requirement: Rules strip
A list holding rules SHALL show a Rules strip between its header and the filter bar: a heading with the number of rules, then one tile per rule (see Rule tile on the list page), in columns that follow the width, one on a phone. The strip SHALL NOT collapse. The filters SHALL NOT hide rules. A rule's objekts SHALL stay out of the objekt grid and its count. For the owner each tile SHALL have a menu beside it; a visitor SHALL see the tiles without it.

#### Scenario: Strip
- **WHEN** "binary hunt" holds two rules matching 78 and 21 objekts and five objekts added by hand
- **THEN** the strip reads "Rules 2" over one tile per rule, reading "78 objekts" and "21 objekts", and the grid shows the five objekts and reads "5 objekts"

#### Scenario: No rules
- **WHEN** a list holds no rules
- **THEN** no Rules strip shows

#### Scenario: A visitor reads whose they are
- **WHEN** a signed-out visitor opens "binary hunt", whose rule skips 2 objekts its owner holds
- **THEN** the tile reads "skips the 2 they own", choosing it opens the objekts, and the open grid notes "Faded = they own it"

### Requirement: Rule menu
Each rule tile's menu SHALL offer See the objekts, Edit rule, Turn into objekts and Delete rule. See the objekts SHALL open, under the tile, one scrolling grid of every objekt the rule describes, ordered by collection number then season, each card labelled with its member and collection, the ones it skips faded, with no tabs. When the rule spans several collections holding three or more cards each on average, each collection SHALL get a heading of its season and number with what it can match ("cc117 · 19 can match"); one collection, or one or two chosen members a collection, SHALL stay one flat grid. An any-season rule SHALL keep the same number of different seasons apart. Turn into objekts SHALL replace the rule with the objekts it wants now, as objekts on the list.

#### Scenario: See the objekts
- **WHEN** the owner opens See the 96 objekts on the 3rd edition rule, holding 5 of cc117
- **THEN** one grid opens under the tile, headed cc117 · 19 can match, cc118, cc119 and cc120, with those 5 faded and no tabs

#### Scenario: Chosen member reads flat
- **WHEN** the owner opens See the objekts on "any season · FCO · NaKyoung", one card a collection
- **THEN** the objekts show as one flat grid with no headings

#### Scenario: Turn into objekts
- **WHEN** the owner turns that rule into objekts
- **THEN** the rule is gone, the list holds its 78 objekts as objekts, and they no longer follow holdings

### Requirement: Show my matches
On someone else's list that is on Trade, a signed-in viewer SHALL have a Show my matches toggle in the filter bar, off by default. On, the grid SHALL show only the objekts whose collection matches the viewer's lists by the rules For you uses (on a have or sale list the viewer's want lists, on a want list the viewer's have and sale lists, as its Open to allows), together with the filters, and its total SHALL count only those. The Rules strip answers the toggle too (see Show my matches on rules). Beside the toggle the count SHALL read "N you want" or on a want list "N you have", counting collections, those a rule of the list wants included, and open "Matched with your lists", naming each of those lists. The matches SHALL load only while the toggle is on; while they load the toggle SHALL show a spinner and the grid stays whole, and a refusal SHALL show its reason beside it. When nothing matches, the page SHALL say so and offer Show all, which turns the toggle off. When objekts match but the filters or the viewer's artist choice hide all of them, the page SHALL say that they are hidden and offer Show all, with Reset filter only where the filters hide them. It SHALL NOT show on the viewer's own list, to a signed-out visitor, on a list off Trade, or while a Compare is active, whose result already answers its own question.

#### Scenario: Turn it on
- **WHEN** a signed-in viewer opens sale list "WTS" on Trade, 2,407 objekts of which 58 collections are on the viewer's want list "binary hunt", and turns on Show my matches
- **THEN** the grid shows only those objekts, the count reads "58 you want", and it opens a popover naming "binary hunt"

#### Scenario: Nothing matches
- **WHEN** the viewer turns it on and none of the list's objekts and rules match
- **THEN** the page reads "Nothing here matches your lists" with Show all, which brings the whole list back

#### Scenario: Matches hidden by the artist choice
- **WHEN** the viewer's artist choice is ARTMS only, no filter is set, and only the list's tripleS objekts match
- **THEN** the page reads "Your matches are hidden" with Show all and no Reset filter

#### Scenario: While comparing
- **WHEN** the viewer compares the list with a profile
- **THEN** the toggle is gone, and the grid shows the Compare result, until the Compare is cleared

### Requirement: Add to list adds objekts only
The Add to list dialog SHALL add the picked objekts, never a rule, whatever list is picked. A rule SHALL be added from the want list's own page.

#### Scenario: Want list picked
- **WHEN** a user opens Add to list on Lynn CC366 and picks want list "binary hunt"
- **THEN** the dialog offers no rule option, its button reads Add, and the list gains Lynn CC366

### Requirement: Rules in exports
Share text, export and the Discord format SHALL write each rule as one line in its own words, before the objekts: "any CC366 (prio Lynn)", "any Cream02 FCO 3rd", "any FCO 3rd, any season", and for a rule of any class its artist: "any tripleS Cream02", "any artms". Copy as new list SHALL keep the rules when the copy is a want list, and drop them, with the objekts they want, when it is not.

#### Scenario: Discord format
- **WHEN** the owner copies "binary hunt" in the Discord format
- **THEN** the Want part starts with "any CC366 (prio YooYeon, NaKyoung)" and "any Cream02 FCO 3rd", then the objekts, and no line per rule objekt

### Requirement: Sale list Open to
A sale list SHALL carry an **Open to** choice, set by its post while the list is on Trade, and by its list form while it is off Trade and bound to a Cosmo profile (see Sale list Open to in the list form): **Sell only**, the default for every new and existing sale list, or **Sell or swap**, which also matches want lists open to swaps, counting toward Can swap and alerts like a have list (see Want list match option). Prices and Market SHALL be unchanged. An update that leaves the choice out SHALL keep it. Have lists SHALL have no such choice.

#### Scenario: Existing sale list
- **WHEN** a sale list made before this change is opened
- **THEN** it is Sell only, matches only want lists open to buying, and its header shows no WTT tag

#### Scenario: Sell or swap
- **WHEN** the owner posts sale list "binary sale" as a Sell post with "Also open to swaps"
- **THEN** "binary sale" is open to swaps, its header and row show WTS and WTT, and it is still on Market at its prices

#### Scenario: Have list
- **WHEN** a user opens the post composer with a have list
- **THEN** it offers no selling or Open to choice for it

#### Scenario: Set off Trade
- **WHEN** the owner sets off-Trade sale list "binary sale" to Sell or swap in its form, then posts it as a Sell post without touching "Also open to swaps"
- **THEN** the post is tagged WTS and WTT, and "binary sale" stays Sell or swap

### Requirement: Sale list pairs
Only a sale list open to swaps SHALL be linkable to a want list; the pair is one post (see `web-trade-browse`), and its want side SHALL be open to swaps: Swaps only, or Swaps or buying when the seller would also pay. The server SHALL refuse linking a want list to a sale list set to Sell only, and setting a linked sale list to Sell only.

#### Scenario: Pair with a want list
- **WHEN** the owner also picks want list "binary hunt" for the Sell post of "binary sale", open to swaps
- **THEN** "binary sale" is linked to "binary hunt", which saves open to swaps only

#### Scenario: Pair that would also pay
- **WHEN** the owner also picks want list "binary hunt" for the Sell post of "binary sale", open to swaps, and ticks "also pay"
- **THEN** "binary sale" is linked to "binary hunt", which saves open to swaps or buying

#### Scenario: Link to a Sell only list
- **WHEN** a request links want list "binary hunt" to sale list "store stock", set to Sell only
- **THEN** it is refused

#### Scenario: Sell only while linked
- **WHEN** a request sets linked sale list "binary sale" to Sell only
- **THEN** it is refused

### Requirement: Trade ratio
An entry of a have or want list, and a want-list rule, SHALL carry a trade ratio: a whole number from 2 to 5, or none, which reads as 1:1. On a have entry it is how many the owner asks for one copy, shown as "1:N". On a want entry or rule it is how many the owner would give for one, shown as "N:1". A ratio SHALL never change what a list, entry or rule matches, nor any count, ranking or alert. Sale and general lists SHALL carry no ratio.

#### Scenario: Have entry asks two
- **WHEN** the owner of have list "spares" sets ratio 2 on their Lynn SCO
- **THEN** the entry reads "1:2", and every match count that includes it is unchanged

#### Scenario: Want rule gives two
- **WHEN** the owner sets ratio 2 on the rule "any Cream02 SCO"
- **THEN** the rule reads "2:1", and it wants the same collections as before

#### Scenario: Not on a sale list
- **WHEN** a request sets a ratio on an entry of sale list "binary sale"
- **THEN** it is refused, and the entry is unchanged

#### Scenario: Out of range
- **WHEN** a request sets ratio 6, or 1, on a have entry
- **THEN** it is refused

### Requirement: Ratio for the whole list
A have or want list SHALL carry its own ratio, from 2 to 5 or none, which every entry and rule of the list without its own ratio SHALL follow. The owner SHALL set it as "Ratio for all" in the list's Edit form. Saving the form from a tab opened before ratios existed SHALL keep the list's ratio.

#### Scenario: Everything follows the list
- **WHEN** the owner sets "Ratio for all" on have list "spares" to 2, and Lynn SCO has its own ratio 3
- **THEN** every other entry of "spares" reads "1:2", and Lynn SCO reads "1:3"

#### Scenario: Rules follow too
- **WHEN** want list "binary hunt" has "Ratio for all" 2 and the rule CC366 has none of its own
- **THEN** the rule reads "2:1"

#### Scenario: Old tab saves the form
- **WHEN** a tab opened before ratios existed saves the edit form of "spares", whose ratio is 2
- **THEN** "spares" still has ratio 2

### Requirement: Set ratio
The owner of a have or want list SHALL be able to set or clear the ratio of one or more selected entries from the list page, through a Set ratio action beside the other entry actions, choosing 1:1 (none) or 2 to 5. The entries a rule keeps SHALL take their ratio from the rule only, so Set ratio SHALL leave them out. Setting a ratio SHALL NOT count as a bump of the list.

#### Scenario: Several at once
- **WHEN** the owner selects three entries of "spares" and sets ratio 3
- **THEN** each of the three reads "1:3", and the list's place in the Trade feed is unchanged

#### Scenario: Clear
- **WHEN** the owner sets 1:1 on an entry that read "1:3"
- **THEN** the entry shows no ratio

#### Scenario: Visitor
- **WHEN** someone else opens "spares"
- **THEN** no Set ratio action shows

### Requirement: Ratio on rules
The Add rule and Edit rule dialogs SHALL offer a Ratio choice, 1:1 by default, and the Rules strip SHALL show a rule's ratio beside its label. Editing a rule without touching its ratio SHALL keep the ratio, including an edit sent by a tab opened before ratios existed.

#### Scenario: Add a rule with a ratio
- **WHEN** the owner adds the rule CC366, any member, with ratio 2
- **THEN** the rule's tile in the Rules strip reads "Any CC366" with "2:1"

#### Scenario: Old tab edits a rule
- **WHEN** a tab opened before ratios existed edits the members of a rule whose ratio is 2
- **THEN** the rule's ratio is still 2

### Requirement: Ratio on the list page
A card on the list page whose entry has a ratio, its own or the list's, SHALL show it as a chip; for the owner, a ratio followed from the list SHALL look apart from one set on the entry. The owner SHALL read "You ask N for this" (have) or "You'd give N for this" (want) as the chip's accessible name and tooltip. Everyone else, signed out too, SHALL read "They ask N for this" or "They'd give N for this".

#### Scenario: Owner and visitor
- **WHEN** "spares" holds Lynn SCO with ratio 2
- **THEN** its card shows a "1:2" chip, named "You ask 2 for this" for the owner and "They ask 2 for this" for anyone else

### Requirement: Ratio in copies and exports
Copy as new list SHALL keep the list's ratio and each entry's when the copy has the same list type as its source, and drop them otherwise. A rule SHALL keep its ratio in a copy. Turn into objekts SHALL give the rule's ratio to each objekt it adds. The CSV export SHALL carry a `ratio` column, empty for none, for entries and for rule rows. The Discord format SHALL NOT show ratios.

#### Scenario: Same type keeps it
- **WHEN** the owner copies have list "spares", whose Lynn SCO reads "1:2", as a new have list
- **THEN** the copy's Lynn SCO reads "1:2"

#### Scenario: Other type drops it
- **WHEN** the owner copies "spares" as a want list
- **THEN** no entry of the copy has a ratio

#### Scenario: Turn into objekts
- **WHEN** the owner turns the rule CC366 with ratio 2 into objekts
- **THEN** each objekt it adds reads "2:1"

#### Scenario: CSV
- **WHEN** the owner exports "spares" as CSV
- **THEN** the Lynn SCO row has `2` in the `ratio` column, and rows with no ratio leave it empty

### Requirement: Remove what a trade delivers
A want list's create and edit forms SHALL offer a switch, Remove objekts I get in a trade, on by default in the create form and off on every list made before it existed. No other list type SHALL offer it. While it is on, a collection the owner receives through a verified trade leg SHALL leave the list when the entry was added by hand (see `web-verified-trades` Received objekts leave want lists). An entry a rule added SHALL stay the rule's.

#### Scenario: New want list
- **WHEN** the user opens Create list and picks the want type
- **THEN** the switch shows, on, with a line saying an objekt received in a trade is taken off the list

#### Scenario: Existing want list
- **WHEN** the owner opens Edit on want list "binary hunt", made before the switch existed
- **THEN** the switch shows, off

#### Scenario: Other list types
- **WHEN** the user picks the have, sale or general type
- **THEN** no such switch shows, and a request that sets it on such a list saves it off

#### Scenario: Turned off for duplicates
- **WHEN** the owner turns the switch off on "binary hunt" and later receives Kim Lip 201A, which is on it, in a verified trade
- **THEN** Kim Lip 201A stays on "binary hunt"

#### Scenario: A tab from before the switch
- **WHEN** a tab opened before the deploy saves an edit to "binary hunt", whose switch is on
- **THEN** the switch stays on

#### Scenario: Copy as new list
- **WHEN** the owner copies "binary hunt", whose switch is on, as a new want list, and as a new have list
- **THEN** the want copy has the switch on, and the have copy has none

### Requirement: Open to on a want list off Trade
A want list that is not on Trade SHALL name its Open to (Swaps only, Swaps or buying, or Buying only) to its owner, as a neutral badge in its list header and on its row on `/list` and on its own profile's Lists tab, since it still decides the owner's matches and want-list alerts. Screen readers SHALL read it as "Open to" followed by the choice. No one else SHALL see it. A want list on Trade, and every other list, SHALL show no such badge. Its form changes it (see Open to in the list form).

#### Scenario: Owner's header
- **WHEN** the owner opens want list "bulk buys", set to Buying only and not on Trade
- **THEN** its header shows the Want badge and Buying only, and no On Trade badge or tag

#### Scenario: Owner's row
- **WHEN** the owner opens `/list` with want list "bulk buys", set to Buying only and not on Trade
- **THEN** its row shows Buying only beside the objekt count

#### Scenario: Never posted
- **WHEN** the owner opens a want list that has never been on Trade
- **THEN** its header and its row show Swaps or buying

#### Scenario: Visitor
- **WHEN** a signed-out visitor opens "bulk buys", or its owner's profile Lists tab
- **THEN** neither its header nor its row names its Open to

#### Scenario: Posted
- **WHEN** the owner puts "bulk buys" on Trade as a Buy post
- **THEN** its header and its row show On Trade and WTB, and no Buying only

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

### Requirement: Open to on a sale list off Trade
A sale list bound to a Cosmo profile and not on Trade SHALL name its Open to (Sell only or Sell or swap) to its owner, as a neutral badge in its list header and on its row on `/list` and on its own profile's Lists tab, since it still decides which want lists count against it in the owner's matches and alerts. Screen readers SHALL read it as "Open to" followed by the choice. No one else SHALL see it. A sale list on Trade, and one not bound to a profile, SHALL show no such badge.

#### Scenario: Owner's header
- **WHEN** the owner opens sale list "binary sale", bound to a Cosmo profile, set to Sell or swap and not on Trade
- **THEN** its header shows the Sale badge and Sell or swap, and no On Trade badge or tag

#### Scenario: Owner's row
- **WHEN** the owner opens `/list` with that sale list
- **THEN** its row shows Sell or swap beside the objekt count

#### Scenario: Never posted
- **WHEN** the owner opens a bound sale list that has never been on Trade
- **THEN** its header and its row show Sell only

#### Scenario: Visitor
- **WHEN** a signed-out visitor opens "binary sale", or its owner's profile Lists tab
- **THEN** neither its header nor its row names its Open to

#### Scenario: Posted
- **WHEN** the owner puts "binary sale" on Trade as a Sell post with "Also open to swaps"
- **THEN** its header and its row show On Trade, WTS and WTT, and no Sell or swap

#### Scenario: Unbound sale list
- **WHEN** the owner opens a sale list not bound to a Cosmo profile
- **THEN** its header and its row name no Open to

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

### Requirement: A post's own lists
A list the post composer makes for a post's side SHALL never show where lists are managed: `/list`, the My lists menu, Add to list, Discord format, chat's attach picker, the Compare page's targets, Copy from a list… sources and a profile's Lists tab. It SHALL have no address under a profile, even when bound to one. Where the viewer trades, it SHALL show by its post's label: the offer builder's give side and Market's marks of the viewer's lists, and Compare with on For you while its side is on Trade.

Such a list SHALL take part in its owner's own matches and alerts only while its side is on Trade, since its owner has nowhere to see or empty it otherwise: the list of a post not yet posted, or of a post taken off Trade, SHALL be in none of them (see `web-trade-for-you` A post's lists off Trade leave its owner's matches and `web-notifications` Alerts leave out a post's lists off Trade). Every other list keeps Show on Trade's rule, a list a post follows included.

#### Scenario: Not among the viewer's lists
- **WHEN** the viewer has posted `#P-007` from the composer and opens `/list`
- **THEN** no list of `#P-007` is listed, and the My lists menu and Add to list offer none

#### Scenario: Compare with
- **WHEN** the viewer opens Compare with on For you while `#P-007` is on Trade
- **THEN** it offers `#P-007`'s want side by the label `#P-007`

#### Scenario: Profile's Lists tab
- **WHEN** a visitor opens the Lists tab of the profile `#P-007`'s Has side is bound to
- **THEN** no list of `#P-007` is listed

#### Scenario: Compare with after taking the post off Trade
- **WHEN** the viewer takes `#P-007` off Trade and opens Compare with on For you
- **THEN** it offers no side of `#P-007`, and offers it again once `#P-007` is back on Trade

#### Scenario: A post not yet posted
- **WHEN** the viewer added SeoYeon 204Z to Wants on New post and left without posting
- **THEN** Compare with offers no side of it, and no match or alert of the viewer's reads it

#### Scenario: An off-Trade list on Lists still matches
- **WHEN** the viewer's want list "bulk buys", on `/list` and in no post, holds SeoYeon 204Z
- **THEN** For you, Compare with and want-list alerts still read "bulk buys", as Show on Trade says

### Requirement: Bound lists take transferable copies only
A have or sale list bound to a profile SHALL take only copies that can be transferred, from Add to list, Add objekts, Copy as new list and Copy into alike. The add message SHALL count the copies it left out for this as not transferable, apart from duplicates and from objekts the profile does not own. In Add to list's copies, such a copy SHALL show as Not transferable and SHALL not be pickable.

#### Scenario: A gridded copy among three
- **WHEN** the user adds Lynn CC366 to have list "spares", bound to "rin", which holds serials #12, #30 and #41, and #41 can't be transferred
- **THEN** "spares" gains #12 and #30, and the message says 2 were added and 1 is not transferable

#### Scenario: Nothing transferable
- **WHEN** the user adds a collection to "spares" whose only copy at "rin" can't be transferred
- **THEN** nothing is added, and the message says 1 is not transferable, not that it is already in the list or not owned

#### Scenario: Copy chips
- **WHEN** the user opens Add to list on Lynn CC366 and picks "spares"
- **THEN** #41 shows struck, unpressed and named Not transferable, can't be pressed, and the copy count reads 2 of 3

#### Scenario: Unbound lists unchanged
- **WHEN** the user adds the same collection to an unbound have list or a want list
- **THEN** the collection is added as before, with no not-transferable count

### Requirement: Not transferable mark
On the page of a have or sale list bound to a profile, every viewer SHALL see Not transferable on an entry whose objekt can't be transferred, hidden-serial lists included. With duplicates combined, a tile SHALL carry the mark only when none of its copies can be transferred.

#### Scenario: A visitor reads a have list
- **WHEN** a visitor opens "spares", which holds Lynn CC366 #12 and SeoYeon 204Z #7, and #7 can't be transferred
- **THEN** #7's tile shows Not transferable and #12's does not

#### Scenario: Hidden serials
- **WHEN** "spares" hides serials and holds a copy that can't be transferred
- **THEN** that tile shows Not transferable and still no serial

#### Scenario: Combined duplicates
- **WHEN** "spares" holds #12 and #41 of Lynn CC366, only #41 can't be transferred, and the viewer combines duplicates
- **THEN** the combined tile shows no mark, and its drawer lists #41 as not transferable

### Requirement: Remove what can't be transferred
On their own bound have or sale list, while not comparing, the owner SHALL see how many of its entries can't be transferred and so can't be traded, counted over the whole list, with Remove the ones that can't be transferred. It SHALL open the remove confirmation for exactly those entries and remove only them. With none, nothing SHALL show; a visitor SHALL never see it.

#### Scenario: Owner removes them
- **WHEN** the owner of "spares", 30 entries of which 4 can't be transferred, activates Remove the ones that can't be transferred and confirms
- **THEN** those 4 leave "spares", the other 26 stay, and the line is gone

#### Scenario: Filtered view
- **WHEN** the owner filters "spares" to one member, and 1 of the 4 belongs to that member
- **THEN** the line still says 4, and removing takes all 4

#### Scenario: Cancel
- **WHEN** the owner opens the confirmation and cancels
- **THEN** nothing is removed and the line still says 4

#### Scenario: A visitor
- **WHEN** a visitor opens "spares"
- **THEN** the tiles carry the mark, and there is no line or button

### Requirement: Discord format leaves out what can't be transferred
The Discord format's Have part SHALL leave out copies that can't be transferred, from the list page and from the profile header and account menu, and a collection SHALL stay while one listed copy of it can be transferred. Its text SHALL stay English and otherwise unchanged.

#### Scenario: Have list with a gridded copy
- **WHEN** the owner copies "spares" in the Discord format, and of its Lynn CC366 #12 and SeoYeon 204Z #7 only #7 can't be transferred
- **THEN** the Have part lists Lynn CC366 and not SeoYeon 204Z

#### Scenario: One transferable copy is enough
- **WHEN** "spares" holds #12 and #41 of Lynn CC366 and only #41 can't be transferred
- **THEN** the Have part still lists Lynn CC366

### Requirement: Rule tile on the list page
A rule's tile SHALL show the stack of cards, the name and the line Trade gives the rule for a visitor (see `web-trade-browse` Name of a rule on a post), and its ratio. A second muted line SHALL hold its range of collection numbers and what it skips or includes of the owner's. As those are the owner's holdings, only the owner SHALL read "skips the N you own" and "includes ones you own"; everyone else, signed out too, SHALL read "they own". No text SHALL be cut.

#### Scenario: Same name as on Trade
- **WHEN** a visitor opens a list whose rule wants Ever01 First of any member, 352 objekts, and skips 128 its owner has
- **THEN** the tile reads "Any Ever01 FCO", "tripleS · 352 objekts" and "e101–e120 · skips the 128 they own", beside three of the cards it wants

#### Scenario: The owner reads their own
- **WHEN** the owner opens the same list
- **THEN** the tile reads "skips the 128 you own"

#### Scenario: Nothing wanted now
- **WHEN** a rule skips every objekt it describes
- **THEN** its tile shows one empty card and "0 objekts"

#### Scenario: On a phone
- **WHEN** a rule with 8 members is shown at 390 px
- **THEN** all 8 names are readable beside the stack, and the page does not scroll sideways

### Requirement: Eight rules first
A Rules strip SHALL show its first 8 rules, then, when there are more, "Show all N rules", which shows the rest in place and goes. Focus SHALL then move to the first rule it brought in.

#### Scenario: Twelve rules
- **WHEN** a list holds 12 rules
- **THEN** 8 tiles show with "Show all 12 rules" under them, and choosing it shows all 12 with focus on the ninth

#### Scenario: Eight rules
- **WHEN** a list holds 8 rules
- **THEN** all 8 show, with no such button

### Requirement: Opening a rule on the list page
Choosing a rule's tile SHALL open or close its objekts under its line of tiles, across the strip's width, and the tile SHALL show which. Screen readers SHALL hear the tile's name and lines, and whether it is open. The opened objekts SHALL be led by the rule's full wording, with what it leaves open ("tripleS · any season · FCO · Mayu"). One rule SHALL be open at a time: opening another closes it, and the tile chosen SHALL stay where it was on the screen, or as near as the length of the page allows.

#### Scenario: Open one of three in a line
- **WHEN** at 1280 px the viewer chooses the second of three tiles in a line
- **THEN** its objekts open under all three tiles, which keep their places

#### Scenario: Open on a phone
- **WHEN** at 390 px the viewer chooses a tile
- **THEN** its objekts open right under that tile

#### Scenario: Open another
- **WHEN** at 390 px a rule's 953 objekts are open and the viewer scrolls past them and chooses a tile below
- **THEN** the first rule's objekts close, the chosen tile stays where it was on the screen with its own objekts right under it, and focus stays on it

#### Scenario: Close
- **WHEN** the viewer chooses the tile again
- **THEN** its objekts close, and focus stays on the tile

### Requirement: A list of rules only
A want list that holds rules and no objekt added by hand SHALL never say that it is empty or has no objekts. It SHALL keep Show my matches and Discord format where they apply. Unless the viewer's artist choice is narrowed, it SHALL show no controls that sort, filter or group objekts, and when it holds one rule, that rule SHALL be open when the page loads. Under a narrowed artist choice the page can't tell whether objekts added by hand are hidden, so it SHALL say that nothing is in scope, as it does today, with the filter controls and with its rules closed.

#### Scenario: One rule
- **WHEN** a visitor opens "mayu fco missing", whose one rule wants 105 objekts, and nothing else is on it
- **THEN** the rule is open with its objekts, no filter controls show, and no text says the list has no objekts

#### Scenario: Several rules
- **WHEN** a list holds 12 rules and nothing else
- **THEN** the tiles show closed, with nothing under them but Show all 12 rules

#### Scenario: Owner adds an objekt
- **WHEN** the owner adds one objekt to that list by hand
- **THEN** the filter controls and the grid show, reading "1 objekt"

#### Scenario: Artist choice
- **WHEN** a visitor with only ARTMS selected opens a list whose hand-added objekts are all tripleS
- **THEN** the page says the artist choice hides objekts, under the rules

#### Scenario: Artist choice on rules alone
- **WHEN** a visitor with only ARTMS selected opens a list that holds one rule and nothing else
- **THEN** the rule shows closed, and under it the page says nothing is in scope, not that the list is empty

### Requirement: Rules that don't load
When a want list's rules can't be read, the page SHALL say so with a way to try again, and SHALL NOT say that the list is empty.

#### Scenario: The rules read fails
- **WHEN** the objekts of a list of rules only load, and its rules fail to
- **THEN** the page says it could not load them, with Retry, and choosing it brings the rules

### Requirement: Show my matches on rules
While Show my matches is on, the Rules strip SHALL show only the rules that want an objekt the viewer has, by the rules For you uses, all of them at once. Each SHALL read "N you have" in place of how many objekts it wants and carry the match ring on its front card, one of the viewer's own. Choosing one SHALL list the viewer's objekts it takes, as its tile on a post does. The page SHALL say that nothing matches only when no objekt and no rule matches.

#### Scenario: A list of rules only
- **WHEN** Trade reads "9 you have" on a want list that holds one rule and nothing else, and the viewer opens the list and turns on Show my matches
- **THEN** the count beside the toggle reads "9 you have", the rule's tile reads "9 you have" with a ringed front card, and choosing it lists those 9

#### Scenario: Wanted by hand and by a rule
- **WHEN** the viewer has 3 collections the list wants by hand, and 4 a rule on it wants, one of them the same
- **THEN** the count beside the toggle reads "6 you have", the grid shows the 3, and the rule's tile reads "4 you have"

#### Scenario: Only the rules match
- **WHEN** a list's rule matches and none of its hand-added objekts do
- **THEN** the rule's tile shows, and no text says that nothing matches

#### Scenario: Off again
- **WHEN** the viewer turns the toggle off
- **THEN** every rule and objekt shows again, with no ring and no "you have"

### Requirement: Import into a list
The owner of a list SHALL be able to add objekts to it from a file, through Import beside Export in the list's menu and a button on the list while it is empty. Nobody else SHALL be offered it, and the server SHALL refuse an import into a list the caller does not own, or into a list bound to a Cosmo profile no longer linked to them.

#### Scenario: Owner's menu
- **WHEN** the owner opens the menu of list "binary hunt"
- **THEN** it offers Import beside Export

#### Scenario: Empty list
- **WHEN** the owner opens their empty sale list "store stock"
- **THEN** the page offers Import beside its other way to add objekts

#### Scenario: Visitor
- **WHEN** a visitor opens the menu of "binary hunt"
- **THEN** it offers Export and no Import

#### Scenario: Profile no longer linked
- **WHEN** a request imports into a list bound to a Cosmo profile the caller has unlinked
- **THEN** it is refused and nothing is added

### Requirement: Import files
Import SHALL read a CSV file (UTF-8, separated by commas, semicolons or tabs) and the first sheet of an `.xlsx` file, up to 5 MB and 20,000 rows, not counting the header and blank rows. A file of another type, over a limit, unreadable, or with no column that names an objekt SHALL be refused with a message saying which, and nothing SHALL be sent to the server. The file itself SHALL never leave the browser.

#### Scenario: Excel workbook
- **WHEN** the owner picks an `.xlsx` workbook with two sheets
- **THEN** the rows of the first sheet are read

#### Scenario: Semicolons
- **WHEN** the owner picks a CSV that a spreadsheet saved with semicolons
- **THEN** its columns are read as they would be with commas

#### Scenario: Too many rows
- **WHEN** the owner picks a file of 20,001 objekt rows
- **THEN** it is refused with a message naming the 20,000-row limit

#### Scenario: Old Excel file
- **WHEN** the owner picks an `.xls` file
- **THEN** it is refused with a message to save it as `.xlsx` or CSV

#### Scenario: Not UTF-8
- **WHEN** the owner picks a CSV saved in another encoding, with a Korean note
- **THEN** it is refused with a message to save it as CSV UTF-8 or `.xlsx`

### Requirement: Import columns
Import SHALL read the CSV export's headers in any order, whatever their case and spacing, and ignore columns it does not know. A file exported from a list SHALL import as it is. Every row SHALL name its objekt by the first of these it fills: `token_id`, `collection_slug`, `collection_id`, or `season`, `member` and `collection_no` together. The dialog SHALL offer a template with the headers that fit the list.

#### Scenario: Exported file
- **WHEN** the owner exports a general list and imports the file into another, empty general list
- **THEN** the second list holds the same collections, each as many times as the first

#### Scenario: Hand-made sheet
- **WHEN** a sheet has only the columns "Collection ID" and "My notes", with "Atom01 JinSoul 101Z" in a row
- **THEN** the row names Atom01 JinSoul 101Z and "My notes" is ignored

#### Scenario: Season, member and number
- **WHEN** a row holds Ever01, JooBin and 353Z in `season`, `member` and `collection_no`
- **THEN** it names Ever01 JooBin 353Z

#### Scenario: Token and collection disagree
- **WHEN** a row's `token_id` is a copy of one collection and its `collection_slug` names another
- **THEN** the row means the copy

### Requirement: Import values
On a sale list, import SHALL set each row's `price`, `is_qyop` and `note` on its entry, in the list's own currency. On a have or want list it SHALL set `ratio`, leaving the entry to follow the list where the row's ratio is blank, 1, or the list's own. A filled column the list's type does not use SHALL be ignored and named once in the preview. A note SHALL lose the apostrophe the export puts before a formula character.

#### Scenario: Prices per row
- **WHEN** two rows of an import into a sale list have prices 5000 and 1,250.50
- **THEN** their entries are priced 5000 and 1250.5 in the list's currency

#### Scenario: Price on a want list
- **WHEN** the owner imports a file with a filled `price` column into a want list
- **THEN** its objekts are added, and the preview says once that `price` was not used

#### Scenario: Ratio for all
- **WHEN** a have list whose Ratio for all is 2 imports a row with ratio 2 and a row with ratio 3
- **THEN** the first entry follows the list and the second has its own ratio of 3

#### Scenario: Formula guard
- **WHEN** a note was exported as `'=1+1` and is imported into a sale list
- **THEN** the entry's note is `=1+1`

### Requirement: Import into a bound list
On a list bound to a profile, each row SHALL stand for one copy: the one its `token_id` names, else one of its collection with the row's `serial`, else one of its collection with no serial asked for, the highest serial first. Only transferable copies the profile holds SHALL be added, and no row SHALL be given a copy it did not name when it named one. The preview SHALL show the serial of every copy import chose.

#### Scenario: Collection only
- **WHEN** the profile holds Atom01 JinSoul 101Z #12, #340 and #2041, none on the list, and the file has two rows of it with no serial
- **THEN** #2041 and #340 are added, and the preview shows both as chosen

#### Scenario: More rows than copies
- **WHEN** the file has four such rows and the profile holds three copies
- **THEN** three are added and the fourth is reported as not held

#### Scenario: Serial not held
- **WHEN** a row asks for #77 and the profile holds only #12 of that collection
- **THEN** the row is reported as not held, and #12 is not added for it

#### Scenario: Not transferable
- **WHEN** a row's `token_id` names a copy the profile holds that can't be transferred
- **THEN** the row is reported as not transferable

### Requirement: Import into an unbound list
On a list not bound to a profile, each row SHALL add one entry of its collection, so repeated rows add it as many times, each with its own values. A want list SHALL take at most 20 of a collection, and the rows over that SHALL be reported.

#### Scenario: Want count
- **WHEN** a file with three rows of Atom01 JinSoul 101Z is imported into a want list without it
- **THEN** the list wants 3 of it

#### Scenario: Two prices
- **WHEN** a file with two rows of a collection, priced 5000 and 6000, is imported into an unbound sale list without it
- **THEN** the list holds two entries of it, at 5000 and 6000

#### Scenario: Over the most a want list takes
- **WHEN** a file has 22 rows of a collection a want list does not hold
- **THEN** 20 are added and 2 are reported as over the limit

### Requirement: Import skips what the list holds
Import SHALL never change or remove an entry. A row SHALL be skipped and counted as already on the list when its copy is an entry of a bound list, or its collection had an entry of its own on an unbound list before the import; an objekt there only through a rule does not count. On a bound list, a row that names no copy SHALL first be matched to a copy already listed. Importing the same file twice SHALL add nothing the second time.

#### Scenario: Price kept
- **WHEN** a sale list holds copy #12 at 5000 and the file has it at 4000
- **THEN** the row is skipped as already on the list and #12 stays at 5000

#### Scenario: Want already there
- **WHEN** a want list wants 1 of a collection and the file has three rows of it
- **THEN** all three are skipped and the list still wants 1

#### Scenario: Same file twice on a bound list
- **WHEN** the owner imports two rows of a collection with no serial, then imports the file again, while the profile holds four copies
- **THEN** the second import adds nothing and counts both rows as already on the list

#### Scenario: Wanted through a rule
- **WHEN** a want list wants a collection only through a rule and the file has a row of it
- **THEN** the row adds it as an entry of its own

### Requirement: Import leaves out rows with a problem
A row that can't be added SHALL be left out without stopping the others, and reported with its row number as the spreadsheet shows it and one reason: no objekt named, unknown collection, not held by the profile, not transferable, the same copy as another row, over the want limit, or a price, note, ratio or serial that can't be read. A row with an unreadable value SHALL NOT be added without it. The rule lines of an export SHALL be skipped and counted, not reported as problems.

#### Scenario: Unreadable price
- **WHEN** row 14 of an import into a sale list has the price "ask me"
- **THEN** the preview lists row 14 as having a price that can't be read, and it is not added

#### Scenario: Sold since the export
- **WHEN** a file of 500 copies is imported and the profile no longer holds 3 of them
- **THEN** the preview says 497 will be added and lists the 3 rows as not held

#### Scenario: Copy listed twice in the file
- **WHEN** two rows have the same `token_id`
- **THEN** the first is added and the second is reported as the same copy as another row

#### Scenario: Rules in the file
- **WHEN** the owner imports the export of a want list with two rules
- **THEN** the preview says 2 rules were not imported and that rules are added on the list

### Requirement: Formula errors in an imported workbook
A cell of an `.xlsx` file that holds a formula error SHALL read as a blank cell, not as an unreadable value. This is a known limit of reading workbooks.

#### Scenario: Price with an error
- **WHEN** a price cell of an `.xlsx` file imported into a sale list shows `#REF!`
- **THEN** the row's objekt is added with no price

### Requirement: Import preview and save
After a file is read, import SHALL show a preview before anything is saved: how many objekts will be added, how many are already on the list, and what is left out. Import SHALL be unavailable when nothing would be added. On Import the server SHALL check every row again, adding only copies the preview showed, and save all it adds together or nothing. The owner SHALL then be told how many were added, and any fewer than the preview said.

#### Scenario: Cancel
- **WHEN** the owner reads the preview and presses Cancel
- **THEN** the list is unchanged

#### Scenario: Nothing to add
- **WHEN** every row is already on the list
- **THEN** the preview says so and Import can't be pressed

#### Scenario: Copy sent away after the preview
- **WHEN** the preview chose #2041 and the profile sends it away before the owner presses Import
- **THEN** #2041 is not added, no other copy takes its place, and the message says one fewer was added

#### Scenario: Save fails
- **WHEN** saving fails partway through a 12,000-row import
- **THEN** no entry of that import is on the list
