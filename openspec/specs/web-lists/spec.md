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
From the objekt grid a signed-in user SHALL add one or many objekts to a list from a card's menu or the selection bar; duplicates SHALL be skipped and their count reported. A profile-bound list SHALL take only copies its profile owns, and report the count of the rest apart from duplicates, naming the profile. On their list the owner SHALL remove entries and, on a sale list, set, clear or mark as QYOP the price of one or many, except those in a set. The view SHALL honour the list's column count.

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
- unbound to unbound: every collection, duplicates included, except that a want list takes at most 20 entries of one collection and the rest are left out (see Want count);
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

#### Scenario: Want counts come along
- **WHEN** the owner copies "binary hunt", which wants Kim Lip 201A 3 times, as a new want list
- **THEN** the new list wants Kim Lip 201A 3 times

#### Scenario: Over the limit
- **WHEN** the owner copies an unbound general list holding one collection 25 times as a want list
- **THEN** the new list wants it 20 times, and 5 are reported left out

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
A rule SHALL want each collection it describes, except, with Skip ones I own on, one the owner holds on any linked address. What a rule wants SHALL follow new collections and the owner's holdings within 15 minutes. Its objekts SHALL count everywhere an objekt added by hand counts. A collection both on the list and in a rule SHALL match once, and its want count SHALL be the one set by hand (see Want count and rules).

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
An entry of a have or want list, and a want-list rule, SHALL carry its own trade ratio, a whole number from 1 to 99, or none. On a have entry it is how many the owner asks for one copy, shown as "1:N"; on a want entry or rule, how many the owner would give for one, shown as "N:1". It SHALL replace the ratio of the post or list; the two SHALL never multiply. A ratio SHALL never change what a list, entry or rule matches, nor any count, ranking or alert. Sale and general lists SHALL carry no ratio.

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
- **WHEN** a request sets ratio 0, or 100, on a have entry
- **THEN** it is refused

### Requirement: Ratio for the whole list
A have or want list SHALL carry its own ratio, from 2 to 99 or none, which every entry and rule of the list without its own ratio SHALL follow, unless a post's ratio applies (see The ratio a list goes by). The owner of a list in no Swap post SHALL set it as "Ratio for all" in the list's Edit form, in words (see Ratio fields in words). An empty field, or 1, SHALL be none. Saving the form from a tab opened before ratios existed SHALL keep the list's ratio.

#### Scenario: Everything follows the list
- **WHEN** the owner sets "Ratio for all" on have list "spares", in no post, to 2, and Lynn SCO has its own ratio 3
- **THEN** every other entry of "spares" reads "1:2", and Lynn SCO reads "1:3"

#### Scenario: Rules follow too
- **WHEN** want list "binary hunt", in no post, has "Ratio for all" 2 and the rule CC366 has none of its own
- **THEN** the rule reads "2:1"

#### Scenario: Old tab saves the form
- **WHEN** a tab opened before ratios existed saves the edit form of "spares", whose ratio is 2
- **THEN** "spares" still has ratio 2

### Requirement: Set ratio
The owner of a have or want list SHALL be able to set or clear the ratio of one or more selected entries from the list page, through a Set ratio action beside the other entry actions, typing 1 to 99. An empty field SHALL clear it, so that the entry follows its post or list. The entries a rule keeps SHALL take their ratio from the rule only, so Set ratio SHALL leave them out, as it does objekts in a set. Setting a ratio SHALL NOT count as a bump of the list.

#### Scenario: Several at once
- **WHEN** the owner selects three entries of "spares" and sets ratio 3
- **THEN** each of the three reads "1:3", and the list's place in the Trade feed is unchanged

#### Scenario: Clear
- **WHEN** the owner empties the field on an entry that read "1:3", on a list with no ratio to follow
- **THEN** the entry shows no ratio

#### Scenario: Visitor
- **WHEN** someone else opens "spares"
- **THEN** no Set ratio action shows

### Requirement: Ratio on rules
The Add rule and Edit rule dialogs SHALL offer a ratio of the rule's own, an empty field by default (see Ratio fields in words), and the Rules strip SHALL show a rule's ratio beside its label. Editing a rule without touching its ratio SHALL keep the ratio, including an edit sent by a tab opened before ratios existed.

#### Scenario: Add a rule with a ratio
- **WHEN** the owner adds the rule CC366, any member, with ratio 2
- **THEN** the rule's tile in the Rules strip reads "Any CC366" with "2:1"

#### Scenario: Old tab edits a rule
- **WHEN** a tab opened before ratios existed edits the members of a rule whose ratio is 2
- **THEN** the rule's ratio is still 2

### Requirement: Ratio on the list page
A card on the list page whose entry has a ratio, its own or its list's "Ratio for all", SHALL show it as a chip, unless it is in a set (see Set label) or follows its post's ratio. For the owner, one followed from the list SHALL look apart from the entry's own. The chip's accessible name and tooltip SHALL read "This one for N of theirs" (have) or "N of mine for this one" (want) for the owner, and "{objekt} for N of yours" or "N of mine for your {objekt}" for everyone else.

#### Scenario: Owner and visitor
- **WHEN** "spares" holds Lynn SCO with ratio 2
- **THEN** its card shows a "1:2" chip, named "This one for 2 of theirs" for the owner and "Lynn SCO for 2 of yours" for anyone else

#### Scenario: Following the post
- **WHEN** "spares" is on Trade at any 3 for 1, Lynn SCO has its own ratio 10 and SeoYeon 204Z has none
- **THEN** Lynn SCO's card shows "1:10" and SeoYeon 204Z's shows no chip

### Requirement: Ratio in copies and exports
Copy as new list SHALL keep each entry's own ratio, and the "Ratio for all" the list goes by, when the copy has the same list type as its source, and drop them otherwise. A rule SHALL keep its ratio in a copy. Turn into objekts SHALL give the rule's ratio to each objekt it adds. The CSV export's `ratio` column SHALL carry, for entries and rule rows, their own ratio, else that "Ratio for all", else nothing. A post's ratio SHALL go into neither. The Discord format SHALL NOT show ratios.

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

#### Scenario: CSV of a list in a post
- **WHEN** "spares" is on Trade at any 3 for 1, its Lynn SCO has its own ratio 10, and the owner exports it as CSV
- **THEN** the Lynn SCO row has `10` in the `ratio` column, and every other row leaves it empty

### Requirement: Remove what a trade delivers
A want list's create and edit forms SHALL offer a switch, Remove objekts I get in a trade, on by default in the create form and off on every list made before it existed. No other list type SHALL offer it. While it is on, each copy the owner receives through a verified trade leg SHALL lower that collection's want count by one where it was added by hand, and the collection SHALL leave the list at zero (see `web-verified-trades` Received objekts leave want lists). The switch's description SHALL point to Set count for wanting several copies. An entry a rule added SHALL stay the rule's.

#### Scenario: New want list
- **WHEN** the user opens Create list and picks the want type
- **THEN** the switch shows, on, with a line saying an objekt received in a trade is taken off the list, one copy at a time when several are wanted

#### Scenario: Existing want list
- **WHEN** the owner opens Edit on want list "binary hunt", made before the switch existed
- **THEN** the switch shows, off

#### Scenario: Other list types
- **WHEN** the user picks the have, sale or general type
- **THEN** no such switch shows, and a request that sets it on such a list saves it off

#### Scenario: Turned off for duplicates
- **WHEN** the owner turns the switch off on "binary hunt" and later receives Kim Lip 201A, which is on it, in a verified trade
- **THEN** Kim Lip 201A stays on "binary hunt" with its want count unchanged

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
On their own bound have or sale list, while not comparing, the owner SHALL see how many of its entries can't be transferred and so can't be traded, counted over the whole list, as "4 not transferable" with Remove. Remove's accessible name SHALL say the count. Remove SHALL open the remove confirmation for exactly those entries and remove only them. With none, nothing SHALL show; a visitor SHALL never see it.

#### Scenario: Owner removes them
- **WHEN** the owner of "spares", 30 entries of which 4 can't be transferred, sees "4 not transferable", activates Remove and confirms
- **THEN** those 4 leave "spares", the other 26 stay, and the line is gone

#### Scenario: Filtered view
- **WHEN** the owner filters "spares" to one member, and 1 of the 4 belongs to that member
- **THEN** the line still says 4, and removing takes all 4

#### Scenario: Its name
- **WHEN** a screen reader reaches Remove beside "4 not transferable"
- **THEN** it reads "Remove 4 that can't be transferred"

#### Scenario: Cancel
- **WHEN** the owner opens the confirmation and cancels
- **THEN** nothing is removed, the line still says 4 and focus is on Remove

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
On a sale list, import SHALL set each row's `price`, `is_qyop` and `note` on its entry, in the list's own currency. On a have or want list it SHALL set `ratio`, 1 to 99, leaving the entry to follow its post or list where it is blank, or the "Ratio for all" the list goes by. A 1 with nothing to follow SHALL be none. A filled column the list's type does not use SHALL be ignored and named once in the preview. A note SHALL lose the apostrophe the export puts before a formula character.

#### Scenario: Prices per row
- **WHEN** two rows of an import into a sale list have prices 5000 and 1,250.50
- **THEN** their entries are priced 5000 and 1250.5 in the list's currency

#### Scenario: Price on a want list
- **WHEN** the owner imports a file with a filled `price` column into a want list
- **THEN** its objekts are added, and the preview says once that `price` was not used

#### Scenario: Ratio for all
- **WHEN** a have list in no post whose Ratio for all is 2 imports a row with ratio 2 and a row with ratio 3
- **THEN** the first entry follows the list and the second has its own ratio of 3

#### Scenario: Ratio out of range
- **WHEN** a row of an import into a have list has ratio 120
- **THEN** the row is reported with "Ratio must be 1 to 99" and left out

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
On a list not bound to a profile, each row SHALL add one entry of its collection, so repeated rows add it as many times, each with its own values, except that on a sale list the rows of one version share one ask, the last one's (see One ask per version). A want list SHALL take at most 20 of a collection, and the rows over that SHALL be reported.

#### Scenario: Want count
- **WHEN** a file with three rows of Atom01 JinSoul 101Z is imported into a want list without it
- **THEN** the list wants 3 of it

#### Scenario: Two prices
- **WHEN** a file with two rows of a collection, priced 5000 and 6000, is imported into an unbound sale list without it
- **THEN** the list holds two entries of it, both at 6000, and the preview had listed the row with 5000 as one whose price is not used

#### Scenario: Over the most a want list takes
- **WHEN** a file has 22 rows of a collection a want list does not hold
- **THEN** 20 are added and 2 are reported as over the limit

#### Scenario: Two prices for two versions
- **WHEN** the two rows are JiWoo 107Z as `original` at 5000 and as `reprint` at 6000
- **THEN** the list holds an Original at 5000 and an RS at 6000

### Requirement: Import skips what the list holds
Import SHALL never remove an entry, or change one except as Import changes asks says. A row SHALL be skipped and counted as already on the list when its copy is an entry of a bound list, or its collection, in that version, had an entry of its own on an unbound list before the import; an objekt there only through a rule does not count. On a bound list, a row that names no copy SHALL first be matched to a copy already listed. Importing the same file twice SHALL add nothing the second time.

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

#### Scenario: The other version
- **WHEN** an unbound sale list holds JiWoo 107Z as Original, and the file has a row of it as `reprint`
- **THEN** the row adds an RS entry

### Requirement: Import leaves out rows with a problem
A row that can't be added SHALL be left out without stopping the others, and reported with its row number as the spreadsheet shows it and one reason: no objekt named, unknown collection, not held by the profile, not transferable, the same copy as another row, over the want limit, a version the objekt doesn't have, or a value that can't be read. A row with an unreadable value SHALL NOT be added without it. The rule lines of an export SHALL be skipped and counted, not reported as problems.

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
After a file is read, import SHALL show a preview before anything is saved: how many objekts will be added, how many are already on the list, and what is left out. Import SHALL be unavailable when nothing would be added or changed. On Import the server SHALL check every row again, adding only copies the preview showed, and save all it adds together or nothing. The owner SHALL then be told how many were added, and any fewer than the preview said.

#### Scenario: Cancel
- **WHEN** the owner reads the preview and presses Cancel
- **THEN** the list is unchanged

#### Scenario: Nothing to add
- **WHEN** every row is already on the list and no ask would change
- **THEN** the preview says so and Import can't be pressed

#### Scenario: Copy sent away after the preview
- **WHEN** the preview chose #2041 and the profile sends it away before the owner presses Import
- **THEN** #2041 is not added, no other copy takes its place, and the message says one fewer was added

#### Scenario: Save fails
- **WHEN** saving fails partway through a 12,000-row import
- **THEN** no entry of that import is on the list

#### Scenario: Only prices change
- **WHEN** a file adds nothing to an unbound sale list and changes the price of three versions
- **THEN** Import can be pressed, and the message then says that 3 were updated

### Requirement: Want count
A want list SHALL hold, for each collection added by hand, a want count: how many copies the owner wants, from 1 to 20. A collection added once has a count of 1. A collection that already had several entries before this requirement SHALL read as wanted that many times, above 20 included, until its owner lowers it. No other list type SHALL have a want count.

#### Scenario: Added once
- **WHEN** the owner adds Kim Lip 201A to want list "binary hunt"
- **THEN** its want count is 1 and its tile shows no number

#### Scenario: Several entries from before
- **WHEN** "binary hunt" held Kim Lip 201A twice before want counts existed
- **THEN** it reads as wanted 2 times, with nothing for the owner to do

#### Scenario: Other list types
- **WHEN** the owner opens have list "spares"
- **THEN** no want count and no Set count action shows

### Requirement: Set count
The owner of a want list SHALL be able to set the want count of one or more collections added by hand, from 1 to 20, through a Set count action beside the other entry actions, up to 500 collections at once. Every tile chosen SHALL end at the number given (see `web-want-versions`). A raised count SHALL keep the collection's ratio. Setting a count SHALL NOT bump the list or alert anyone again. A rule's tile SHALL offer no Set count.

#### Scenario: Want three
- **WHEN** the owner opens the menu of Kim Lip 201A on "binary hunt", chooses Set count, enters 3 and saves
- **THEN** its tile shows 3, and the list's place in the Trade feed is unchanged

#### Scenario: Several at once
- **WHEN** the owner selects three collections, wanted 1, 2 and 5 times, and sets the count to 2
- **THEN** each of the three is wanted 2 times

#### Scenario: Saved twice
- **WHEN** the same Set count request for 3 reaches the server twice
- **THEN** the collection is wanted 3 times

#### Scenario: Ratio kept
- **WHEN** Kim Lip 201A has ratio 2 and the owner raises its count from 1 to 3
- **THEN** its tile still reads "2:1"

#### Scenario: Out of range
- **WHEN** a request sets a count of 0 or 21
- **THEN** it is refused and the list is unchanged

#### Scenario: Not on the list by hand
- **WHEN** a request sets the count of two collections, one of which only a rule wants
- **THEN** it is refused and neither changes

#### Scenario: Visitor
- **WHEN** someone else opens "binary hunt"
- **THEN** the tiles show their numbers and no Set count action shows

#### Scenario: One of two versions
- **WHEN** JiWoo 107Z is wanted once as Original and twice as RS, and the owner sets the count of the RS tile to 4
- **THEN** it is wanted once as Original and 4 times as RS

#### Scenario: Over the limit together
- **WHEN** it is wanted 15 times as Original, and a request sets the RS to 6
- **THEN** it is refused and neither changes

### Requirement: Set count and the received switch
The Set count dialog SHALL say what happens to the count when a trade delivers a copy. While the list's Remove objekts I get in a trade is on, it SHALL say the count goes down. While the switch is off, it SHALL say the count stays and SHALL offer the switch, for the whole list, saved together with the count. It SHALL NOT turn the switch on by itself.

#### Scenario: Switch on
- **WHEN** the owner opens Set count on a list whose switch is on
- **THEN** the dialog says the count goes down by one with each copy a trade delivers, and offers no switch

#### Scenario: Switch off, turned on here
- **WHEN** the owner opens Set count on "keepers", whose switch is off, enters 3, turns the switch on and saves
- **THEN** the collection is wanted 3 times and the switch on "keepers" is on

#### Scenario: Switch left off
- **WHEN** the owner enters 3 on "keepers", leaves the switch off and saves
- **THEN** the collection is wanted 3 times and the switch stays off

### Requirement: Adding a collection a want list already holds
Adding to a want list a collection it already holds by hand SHALL skip it and leave its count as it is. In the Add to list dialog with Skip duplicates off, each add SHALL raise its count by one for each time the collection is chosen, up to 20. What does not fit SHALL be left out and counted in the message. When an add to a want list adds nothing because its collections are already there, the message SHALL say to use Set count to want more. The Grids tab is an exception (see `web-grids`).

#### Scenario: Added again in the composer
- **WHEN** Wants holds Lynn SCO and the viewer adds only Lynn SCO from Add objekts
- **THEN** Lynn SCO keeps its count, and the message says there is nothing to add, that 1 is already in the list, and to use Set count to want more

#### Scenario: Skip duplicates off
- **WHEN** "binary hunt" wants Kim Lip 201A once, at ratio 2, and the owner adds it again with Skip duplicates off
- **THEN** it is wanted 2 times and its tile still reads "2:1"

#### Scenario: Ratio after a delivery
- **WHEN** a trade then delivers one copy of it
- **THEN** it is wanted once and its tile still reads "2:1"

#### Scenario: At the limit
- **WHEN** Kim Lip 201A is wanted 20 times and the owner adds it with Skip duplicates off
- **THEN** its count stays 20, and the message says one is over the limit of 20

#### Scenario: Two tabs
- **WHEN** two tabs add Kim Lip 201A to "binary hunt" at the same moment with Skip duplicates on
- **THEN** it is wanted once

#### Scenario: Other list types
- **WHEN** the owner adds to a general list only a collection it already holds
- **THEN** the message says it is already in the list and does not name Set count

### Requirement: Want count and rules
Where a collection is wanted both by hand and through a rule, its want count SHALL be the hand-set one, and the rule SHALL add nothing to it. Once a trade or the owner takes the hand-added collection off, the rule SHALL go on wanting it as What a rule wants says. A collection wanted only through a rule SHALL have no want count.

#### Scenario: Both
- **WHEN** "binary hunt" wants YooYeon CC366 3 times by hand and through the rule CC366
- **THEN** it is wanted 3 times, not 4

#### Scenario: Turn into objekts
- **WHEN** the owner turns the rule CC366 into objekts on that list
- **THEN** YooYeon CC366 is still wanted 3 times, and the rule's other collections once each

### Requirement: Want lists in list rows
A want list's row on `/list` and on a profile's Lists tab SHALL show different collections in its artwork slots, however many copies of one are wanted, and its objekt count SHALL count copies wanted.

#### Scenario: One collection wanted many times
- **WHEN** "binary hunt" holds six collections and the owner raises the newest from 1 to 6
- **THEN** its row shows five different artworks and counts 11 objekts

### Requirement: One tile per collection on a want list
A want list's page SHALL show one tile for each collection added by hand, or one for each version where its owner wants Original and RS (see `web-want-versions`), with its want count when above 1, for every viewer. It SHALL offer no Combine duplicates. An action on a tile, from its menu or the select bar, SHALL act on the tile's whole count, except Set version, which acts on the collection, and Add to list, which adds the collection once. The list's total SHALL count copies wanted.

#### Scenario: Wanted three times
- **WHEN** a visitor opens "binary hunt", which wants Kim Lip 201A 3 times and HeeJin 301Z once
- **THEN** two tiles show, Kim Lip 201A's with 3, and the total reads 4

#### Scenario: Remove from the select bar
- **WHEN** the owner selects Kim Lip 201A, wanted 3 times, and chooses Remove from list
- **THEN** it leaves the list

#### Scenario: Select all, then untick one
- **WHEN** the owner selects all on "binary hunt", unticks Kim Lip 201A, wanted 3 times, and chooses Remove from list
- **THEN** every other collection leaves and Kim Lip 201A stays, wanted 3 times

#### Scenario: Old link that combines duplicates
- **WHEN** a visitor opens a want list from a link that combines duplicates
- **THEN** no Combine duplicates choice or filter chip shows

#### Scenario: A have list keeps the choice
- **WHEN** the owner opens have list "spares"
- **THEN** Combine duplicates is offered as before

#### Scenario: Two versions
- **WHEN** "binary hunt" wants JiWoo 107Z once as Original and twice as RS
- **THEN** two tiles show, the RS one with 2, and the total counts 3 for them

#### Scenario: Remove one version
- **WHEN** the owner removes the RS tile
- **THEN** the Original stays, wanted once

### Requirement: Sets on a list
On their own have or sale list bound to a profile, the owner SHALL group 2 to 200 objekts into a set, which goes only together. An objekt SHALL be in at most one set of a list. A set on a sale list MAY have one price, in the list's currency. A set on a have list MAY have a number wanted, from 1 to 200. Group as a set SHALL show for two or more ticks, none in a set. A list SHALL hold at most 500 sets. Ticks that can't be transferred SHALL be left out, and the dialog SHALL say how many.

#### Scenario: A set with a price
- **WHEN** the owner of sale list "spares" ticks Lynn 101Z, 102Z, 103Z and 104Z, presses Group as a set, types 9 and confirms
- **THEN** the four objekts show as one set of 4 at $9.00

#### Scenario: A set with a number wanted
- **WHEN** the owner of have list "doubles" groups 4 objekts and types 6 as the number wanted
- **THEN** they show as "Set of 4 · wants 6"

#### Scenario: Neither price nor number
- **WHEN** the owner groups 4 objekts and leaves the field blank
- **THEN** they show as "Set of 4"

#### Scenario: One is already in a set
- **WHEN** one of the ticked objekts is in a set
- **THEN** Group as a set does not show, and Ungroup does

#### Scenario: Lists that take no sets
- **WHEN** the owner ticks objekts on a want list, a general list or a have list bound to no profile
- **THEN** Group as a set does not show

#### Scenario: One can't be transferred
- **WHEN** the owner ticks 5 objekts, one of which can't be transferred, and presses Group as a set
- **THEN** the dialog says 1 is left out because it can't be transferred, and confirming makes a set of 4

#### Scenario: Duplicates combined
- **WHEN** duplicates are combined, and the owner ticks a tile that stands for two copies and one more tile, then groups them
- **THEN** the set holds 3 objekts

#### Scenario: Over 500
- **WHEN** a list holds 499 sets and the owner groups objekts into 2 more at once
- **THEN** nothing is grouped, and the message says how many sets a list can hold

#### Scenario: An objekt left the list meanwhile
- **WHEN** one of the ticked objekts was removed in another tab before the owner confirms
- **THEN** nothing is grouped, and the message says to refresh and try again

### Requirement: Set label
Wherever a set shows, it SHALL carry its label: "Set of 4", then "· $9.00" with a price, or "· wants 6" with a number other than its size. On a have list, a set with no number SHALL want what its objekts' own ratios add up to, the number the offer page asks for, and SHALL show no ratio chip. The ratio of the list's post SHALL not count in it: a set is its own deal. Its objekts' own prices and ratios SHALL not show beside it. They SHALL be kept, and show again after Ungroup.

#### Scenario: On a sale list
- **WHEN** a visitor opens "spares", where Lynn 101Z has its own price of $3.00 and is in a set of 4 at $9.00
- **THEN** the set's tile reads "Set of 4 · $9.00", and $3.00 shows nowhere

#### Scenario: An even swap
- **WHEN** a set of 4 has 4 as the number wanted
- **THEN** its label reads "Set of 4"

#### Scenario: No number, but a ratio on an objekt
- **WHEN** a set of 4 has no number, and one of its objekts has a ratio of 2
- **THEN** it reads "Set of 4 · wants 5" on the list, on a post and in the picker, and the offer page says "These for 5 of yours."

#### Scenario: In a post with a ratio
- **WHEN** a set of 4 with no number is on a have list whose post trades any 3 for 1
- **THEN** it reads "Set of 4", and nothing on it follows the post's ratio

#### Scenario: After Ungroup
- **WHEN** the owner ungroups the set at $9.00
- **THEN** Lynn 101Z shows $3.00 again

### Requirement: Set name
Wherever a set shows as one tile, card or row, it SHALL carry a name made from its objekts, above its label. One member's set SHALL read as the member and the numbers, an unbroken run as a range, and past two runs a count of the rest. Members who each have the same numbers, in one or two runs, SHALL read as how many members and those numbers. Any other set SHALL read as its first objekt and a count of the rest. The owner types nothing, and every page SHALL show the same name.

#### Scenario: One member, one run
- **WHEN** a set holds Lynn A2 101Z, 102Z, 103Z and 104Z
- **THEN** it is named "Lynn A2 101Z–104Z", with "Set of 4 · $9.00" below

#### Scenario: More than two runs
- **WHEN** a set holds DaHyun E317Z to 320Z, 333Z, 338Z, 341Z and 345Z
- **THEN** it is named "DaHyun E317Z–320Z, 333Z +3"

#### Scenario: Several members, same numbers
- **WHEN** a set holds D324Z to 326Z of each of four members
- **THEN** it is named "4 members, D324Z–326Z"

#### Scenario: Any other mix
- **WHEN** a set holds Lynn B2 361Z, Mayu B2 343Z and Mayu B2 344Z
- **THEN** it is named "Lynn B2 361Z +2"

#### Scenario: Two sets at the same price
- **WHEN** a post shows a set of Lynn and a set of Mayu, both of 4 at $9.00
- **THEN** their names tell them apart without opening either

#### Scenario: One objekt left the set
- **WHEN** a set of 4 is missing Lynn A2 104Z, which left the list
- **THEN** Fix sets names it "Lynn A2 101Z–103Z", with "Set of 4 · 1 missing" below

### Requirement: Sets on the list page
A list page SHALL show its sets in a block of their own above its loose objekts, each as the tile a Trade post shows. With any set, both parts SHALL have a heading and count. Past 8 sets, a button SHALL show the rest in place. An objekt in a set SHALL not show among the loose ones; a loose copy of the same collection SHALL. A tile SHALL open to the set's objekts, on a sale list their notes, as on loose cards, and for the owner Edit this set and Ungroup. The page's total SHALL count every objekt.

#### Scenario: Beside loose objekts
- **WHEN** a list holds 2 sets of 4 and 3 loose objekts
- **THEN** the page shows "Sets 2" with two named tiles, then "Loose 3" with three cards, and the total reads 11

#### Scenario: A visitor
- **WHEN** someone else opens a set's tile on that page
- **THEN** its objekts show, with neither Edit this set nor Ungroup

#### Scenario: Many sets
- **WHEN** a list holds 170 sets and some loose objekts
- **THEN** 8 tiles and "Show all 170 sets" stand above the loose ones, and pressing it shows the rest there, with focus on the first new tile

#### Scenario: Sorted or grouped
- **WHEN** the visitor picks another sort, or Group by Member
- **THEN** the loose objekts follow it, and the sets stay above them, the newest made first

#### Scenario: No sets
- **WHEN** a list holds no set, or a Compare is active
- **THEN** the page shows its objekts as before, with no heading for either part

#### Scenario: On a phone
- **WHEN** the page shows at 390 px
- **THEN** no name or label is cut, and the page does not scroll sideways

### Requirement: An objekt of a set in the objekt view
An objekt opened from a set on a list page SHALL say in its objekt view that this copy goes only as part of a set, with the set's name and label. Its owner's menu SHALL hold Edit this set, Ungroup and Remove from list. It SHALL offer no Select, since a set is ticked whole.

#### Scenario: A visitor looks closer
- **WHEN** a visitor opens Lynn A2 101Z from its set on "spares"
- **THEN** the view shows "Lynn A2 101Z–104Z" and "Set of 4 · $9.00", and says that this copy goes only as part of that set

### Requirement: Filters keep a set whole
On the list page and in All objekts, a set SHALL show whole while any of its objekts passes the filters and the search. As an exception to Show my matches, that toggle SHALL keep it whole too: the objekts that match come first in its pictures and are ringed where it is opened, and the total counts all of it. A set that holds only near matches SHALL show whole among those.

#### Scenario: Filtered to one number
- **WHEN** a visitor filters "spares" to 103Z, which only a set of 4 holds
- **THEN** the set's tile shows with its name and "Set of 4 · $9.00", and the total reads 4

#### Scenario: Show my matches
- **WHEN** a viewer who wants only Lynn 103Z turns on Show my matches
- **THEN** the set shows whole, Lynn 103Z is its front picture, and it alone is ringed where the set is opened

#### Scenario: Nothing of it passes
- **WHEN** no objekt of a set passes the filters
- **THEN** the set does not show, and with no loose objekt left either, the page says that nothing matches

### Requirement: Ticking a set
While objekts are being selected, a set's tile SHALL tick and untick all its objekts at once, on the list page and in All objekts. Part of a set SHALL not be ticked. Select all SHALL take every set that passes the filters, those not shown yet included. The count of ticks SHALL count objekts.

#### Scenario: A set and loose objekts
- **WHEN** the owner ticks a set of 4 and three loose objekts
- **THEN** the bar counts 7 and offers Ungroup, but not Group as a set

#### Scenario: Select all
- **WHEN** the owner of 170 sets of 4 and 20 loose objekts presses Select all with 8 tiles shown
- **THEN** the bar counts 700

### Requirement: One set per member
Group as a set SHALL offer One set, or One set per member: in each artist and season, every number ticked there makes a set of each member who has them all. Second copies SHALL make a second set when they hold every number again. One price or number SHALL apply to every set. The choice SHALL show only when it makes a set other than all the ticks, or would with one number fewer. When leaving out the number the fewest members have makes more sets, the dialog SHALL say so.

#### Scenario: Many members
- **WHEN** the owner ticks 184 objekts of 101Z to 104Z, of which 43 full sets can be made, picks One set per member and types 9
- **THEN** the button reads "Make 43 sets", and pressing it makes 43 sets of 4 at $9.00 each

#### Scenario: Two seasons
- **WHEN** three members each have 101Z to 104Z ticked in two seasons
- **THEN** it makes 6 sets of 4, one for each member and season

#### Scenario: Two artists
- **WHEN** a member of one artist has 101Z and 102Z ticked, and a member of another artist 103Z and 104Z
- **THEN** it makes one set of 2 for each

#### Scenario: Members with different numbers
- **WHEN** YeJoon W26 101Z to 109Z and EunSoo W26 101Z to 104Z are ticked
- **THEN** it makes YeJoon's set of 9 and names EunSoo's four as staying loose, so that they can be grouped next at a price of their own

#### Scenario: One stray tick
- **WHEN** the owner ticks six numbers that 24 members each hold, and one 201A of the same season
- **THEN** the dialog names 1 set of 7, counts 138 that stay loose, and says that 1 member has 201A and that there are 24 sets without it

#### Scenario: One member
- **WHEN** only Lynn A2 101Z to 104Z are ticked
- **THEN** no choice shows, and the button reads "Make 1 set"

#### Scenario: Too many for one set
- **WHEN** 700 objekts are ticked
- **THEN** One set can't be picked, a line says that a set holds at most 200, and One set per member is picked when it makes any

### Requirement: Sets are named before they are made
Before it writes anything, Group as a set SHALL list every set it will make, by name and label, and name the objekts that stay loose, the first 12 with a count of the rest. Its button SHALL say how many sets it makes, and SHALL be disabled at none.

#### Scenario: Two members
- **WHEN** the owner ticks 101Z to 104Z of YeJoon and of EunSoo and picks One set per member
- **THEN** the dialog lists "YeJoon W26 101Z–104Z" and "EunSoo W26 101Z–104Z", each "Set of 4", and the button reads "Make 2 sets"

#### Scenario: One set of both
- **WHEN** the owner picks One set for the same ticks
- **THEN** the dialog lists "2 members, W26 101Z–104Z", "Set of 8", and the button reads "Make 1 set"

#### Scenario: Nothing stays loose
- **WHEN** every ticked objekt goes into a set
- **THEN** the dialog says nothing about loose objekts

### Requirement: Change or ungroup a set
From an opened set, or from the menu of any objekt in it, the owner SHALL reach Edit this set, which changes its price or number, and Ungroup, which makes its objekts loose and removes the set. Ungroup SHALL also show for ticked objekts while any of them is in a set, and SHALL take apart each set they belong to. Both SHALL bump nothing.

#### Scenario: Change the price
- **WHEN** the owner opens Edit this set on Lynn 101Z and types 8
- **THEN** all four objekts read "Set of 4 · $8.00"

#### Scenario: Left blank
- **WHEN** the owner opens Edit this set on a set of 4 with no number, whose objekts' own ratios add up to 5
- **THEN** the field is blank, and a line says that left blank it wants 5

#### Scenario: Ungroup from one objekt
- **WHEN** the owner presses Ungroup in Lynn 101Z's menu and confirms
- **THEN** all four objekts are loose and still on the list

### Requirement: Ungroup asks first
Before Ungroup changes anything, on the list page or in the composer, a dialog SHALL ask. For one set it SHALL show its name and label; for more, how many sets it takes apart, on its button too. It SHALL say that the objekts stay on the list and can then be asked for one by one, and that the sets' prices or numbers are not kept, when any has one. Cancel SHALL change nothing and keep the ticks. Ungroup inside Fix sets SHALL not ask again, since its row already shows the one set.

#### Scenario: Every set at once
- **WHEN** the owner of a list with 170 sets presses Select all, then Ungroup
- **THEN** the dialog asks "Ungroup 170 sets?" and says the numbers wanted are not kept, and no set changes until the owner confirms

#### Scenario: From one objekt
- **WHEN** the owner opens Lynn A2 101Z, which is in a set of 4 at $9.00, and presses Ungroup in its menu
- **THEN** the dialog shows "Lynn A2 101Z–104Z" and "Set of 4 · $9.00", so the owner sees that all four go loose

#### Scenario: Cancel
- **WHEN** the owner presses Cancel
- **THEN** every set, price and tick is as before, and focus returns to what opened the dialog

#### Scenario: Nothing to lose
- **WHEN** none of the sets has a price or a number
- **THEN** the dialog says nothing about prices or numbers

### Requirement: Price and ratio of an objekt in a set
Set price and Set ratio SHALL not show in the menu of an objekt in a set. For several ticked objekts they SHALL change only the loose ones, the dialog SHALL count only those, and they SHALL not show when none is loose.

#### Scenario: Mixed ticks
- **WHEN** the owner ticks 3 loose objekts and 4 of a set, and sets a price of $5.00
- **THEN** the dialog says 3 objekts, the 3 loose ones read $5.00, and the set is unchanged

### Requirement: A set missing an objekt
A set SHALL count as missing an objekt when fewer of its objekts than it was made with are still on the list, held by one of the owner's linked profiles and transferable. Its label SHALL then read "Set of 4 · 1 missing" for the owner, and an objekt that can't be traded SHALL be dimmed where it is opened. Visitors to the list page SHALL see none of its objekts. One line above the list SHALL tell the owner how many sets are missing objekts, with Fix sets. A set with nothing left SHALL not count.

#### Scenario: One objekt was sent away
- **WHEN** the owner sends Lynn 103Z to someone else
- **THEN** the owner sees "Set of 4 · 1 missing" on the set's tile and "1 set is missing an objekt. People can't see it.", and a visitor sees neither the set nor the other three

#### Scenario: It comes back
- **WHEN** Lynn 103Z is still on the list and returns to the owner's profile, transferable
- **THEN** the set shows again to everyone, with nothing to press

#### Scenario: The whole set was sold
- **WHEN** all four objekts were sent to a buyer
- **THEN** the line does not count that set

### Requirement: Fix a set missing an objekt
For each set missing objekts, Fix sets SHALL name those still on the list that can't be traded, and count those no longer on it. With two or more left it SHALL offer Keep as a set of the number left, with the set's price or number filled in, to keep or change. It SHALL always offer Ungroup. Keeping SHALL make loose any objekt still on the list that can't be traded. If what is left changed since the owner looked, nothing SHALL change and the message SHALL say to refresh and try again.

#### Scenario: Keep three
- **WHEN** the owner finds 9.00 filled in for "Set of 4 · 1 missing" at $9.00 and presses Keep as a set of 3
- **THEN** it reads "Set of 3 · $9.00", and visitors see it again

#### Scenario: Less for three
- **WHEN** the owner types 7 over that 9.00 before pressing Keep as a set of 3
- **THEN** it reads "Set of 3 · $7.00"

#### Scenario: An even swap
- **WHEN** a set of 4 with 4 as its number wanted is missing one
- **THEN** 3 is filled in, and keeping it makes a set that reads "Set of 3"

#### Scenario: Which one is gone
- **WHEN** Lynn 103Z is still on the list but was sent to someone else, and Lynn 104Z was removed from the list
- **THEN** the set's row names Lynn 103Z as one that can't be traded now, and says that 1 is no longer on the list

#### Scenario: One left
- **WHEN** only one objekt of the set is left
- **THEN** Fix sets offers Ungroup alone

### Requirement: Removing objekts of a set
Removing an objekt of a set from its list SHALL leave the set missing that objekt; the set SHALL never shrink on its own, since its price or number was for all of it. When a removal takes some but not all objekts of a set, the confirmation SHALL say how many sets it leaves incomplete and that visitors won't see them until they are fixed.

#### Scenario: Remove one of four
- **WHEN** the owner removes Lynn 103Z from "spares"
- **THEN** the confirmation had said it leaves 1 set incomplete, and the set then reads "Set of 4 · 1 missing"

#### Scenario: Remove all of it
- **WHEN** the owner ticks and removes all four objekts
- **THEN** the confirmation says nothing about sets, and the set is gone

### Requirement: Sets in copies of a list
Copy as new list, Copy into and Keep a copy SHALL carry a set when the target takes the source's own copies and every objekt the set was made with is added. The price SHALL carry only from sale to sale, the number only from have to have. Otherwise, and past the target's limit of 500 sets, the objekts added SHALL arrive loose. Where a dialog says before copying what will be added, it SHALL also say how many sets stay together and how many objekts arrive loose out of a set.

#### Scenario: Whole sets
- **WHEN** the owner copies sale list "spares", holding 2 sets of 4 and 5 loose objekts, to a new sale list on the same profile
- **THEN** the dialog says 2 sets stay together, and the new list holds 2 sets of 4 at their prices and 5 loose objekts

#### Scenario: Part of it is already there
- **WHEN** the target already holds one objekt of a set of 4
- **THEN** the other 3 arrive loose, and the dialog had said that 3 objekts arrive loose

#### Scenario: Near the limit
- **WHEN** the target holds 499 sets and the source brings 3 sets of 4
- **THEN** 1 set stays together and 8 objekts arrive loose, and the dialog had said so

#### Scenario: To a have list
- **WHEN** a sale list with a set at $9.00 is copied to a have list on the same profile
- **THEN** the set is carried with no price and no number

#### Scenario: Another profile
- **WHEN** the target is bound to another profile, or to none
- **THEN** no set is carried

### Requirement: Sets stay out of files and text
The CSV export, import, Compare and Discord text SHALL treat an objekt of a set as they treat any other, with its own price and ratio, and SHALL not name the set.

#### Scenario: Export
- **WHEN** the owner exports a list that holds a set of 4
- **THEN** the file has four rows as before, with the same columns

#### Scenario: Discord text of a filtered list
- **WHEN** the list is filtered to Lynn 103Z, which is in a set of 4, and its Discord text is made
- **THEN** the text holds Lynn 103Z alone, though the page shows the whole set

### Requirement: Price on a combined card
On a sale list with duplicates combined, a card that stands for several entries SHALL show their lowest and highest price as a range, or one price when they are equal. The viewer's converted amounts SHALL follow the same rule. Entries without a price SHALL be left out of the range. A card whose entries differ in version or note SHALL list its prices instead (see Note on a combined card).

#### Scenario: Two prices
- **WHEN** "season one", in USD, holds SeoYeon 104Z at 12 and at 5 with no version and no note, and a viewer combines duplicates
- **THEN** its card shows $5.00–$12.00

#### Scenario: Same price
- **WHEN** a list holds two entries of a collection, both at 5
- **THEN** the combined card shows $5.00

#### Scenario: One without a price
- **WHEN** a list holds two entries of a collection, one at 5 and one with no price
- **THEN** the combined card shows $5.00

#### Scenario: No price, one quote-your-own-price
- **WHEN** a list holds two entries of a collection, one with quote-your-own-price and one with nothing set
- **THEN** the combined card reads quote-your-own-price

#### Scenario: Bound list
- **WHEN** a bound sale list holds #12 at 20 and #41 at 8 of one collection and a viewer combines duplicates
- **THEN** the card shows $8.00–$20.00

#### Scenario: Not combined
- **WHEN** a viewer opens "season one" with duplicates not combined
- **THEN** SeoYeon 104Z has two cards, each with its own price and note

### Requirement: Note on a combined card
On a sale list with duplicates combined, a card that stands for several entries SHALL show their note once when all of them have the same one. When their versions or notes differ, it SHALL show each price beside its note in place of the range, in the order they were added, with RS last. A line SHALL name its version, Original or RS. Entries of one version, price and note SHALL share a line, and those with none of the three SHALL be left out.

#### Scenario: Different notes
- **WHEN** a card stands for one entry noted "Original" and one noted "Reprint"
- **THEN** it shows each price with its note, and no range

#### Scenario: No notes
- **WHEN** a card stands for two entries at 5 and at 12, neither with a note
- **THEN** it shows the range $5.00–$12.00

#### Scenario: Same note
- **WHEN** both entries are noted "Reprint"
- **THEN** it shows "Reprint"

#### Scenario: Original and RS
- **WHEN** a card stands for JiWoo 107Z as Original at 12 and as RS at 5
- **THEN** it shows "Original $12.00" and "RS $5.00", and RS reads Reprint to a screen reader

#### Scenario: A version with no price
- **WHEN** the RS copy has no price
- **THEN** its line shows RS and that it has no price

#### Scenario: One version
- **WHEN** a card stands for two RS copies at 5
- **THEN** it shows the RS chip and $5.00 once

### Requirement: Lines of prices
A combined card SHALL show three lines of prices and notes at most, then how many more there are, which opens the rest. For the owner, while not comparing, pressing one of those prices, the rest included, SHALL open Set price for that line's entries alone, or, on an unbound sale list, as Set price by version and Set price on several collections say.

#### Scenario: One of the two prices
- **WHEN** the owner presses the price beside "Reprint" on that card, on a bound list
- **THEN** Set price opens for that entry alone, and saving leaves the one noted "Original" as it was

#### Scenario: Five prices
- **WHEN** a card stands for five entries with five prices and notes
- **THEN** it shows the first three and "+2 more", which opens the other two

#### Scenario: A line of one version
- **WHEN** the owner presses the price beside RS on an unbound sale list
- **THEN** Set price opens with the Original box and the RS box

### Requirement: Set price over different prices
When the entries Set price is about to change differ in price, quote-your-own-price or note, it SHALL say so, and that saving gives them all the same ones. With an Original and an RS box, this SHALL be about copies of one version that differ. It SHALL not block saving.

#### Scenario: Combined card with two prices
- **WHEN** duplicates are combined and the owner opens Set price on the card of SeoYeon 104Z, at 12 and at 5 with no version
- **THEN** the dialog says that they differ and that saving gives them all the same price and note

#### Scenario: Ticked combined card
- **WHEN** duplicates are combined, the owner ticks only the card of Lynn CC366, at 12 and at 5, and opens Set price from the select bar
- **THEN** the dialog counts 2 objekts and says that they differ, and saving 8 sets both to 8

#### Scenario: Same values
- **WHEN** the owner opens Set price on two entries that are both at 5 with no note
- **THEN** no such line shows

#### Scenario: Two versions, two prices
- **WHEN** the owner opens Set price on JiWoo 107Z, Original at 12 and RS at 5
- **THEN** no such line shows

### Requirement: Ticking a combined card
On a have, sale or general list with duplicates combined, ticking a card SHALL tick every entry it stands for, and unticking it SHALL untick them all, from the card, a shift-click range, the objekt view and the select bar's list. A select bar action SHALL take exactly the ticked entries. A card ticked only in part, after Combine is turned on, the filters change or an entry is added, SHALL lose its ticks.

#### Scenario: Remove from the select bar
- **WHEN** duplicates are combined, the owner ticks only the card of SeoYeon 104Z, at 12 and at 5, and chooses Remove from list in the select bar
- **THEN** the dialog says 2 objekts, and confirming removes both

#### Scenario: Select all, then untick one
- **WHEN** duplicates are combined and the owner chooses Select all, unticks the card of SeoYeon 104Z and sets a price of 8
- **THEN** neither SeoYeon 104Z changes

#### Scenario: One copy ticked before Combine
- **WHEN** the owner ticks one of two SeoYeon 104Z and then combines duplicates
- **THEN** the combined card is not ticked, and neither copy is

### Requirement: Version of an entry
On an unbound sale list, an entry of a collection that Cosmo has sold again SHALL be Original, RS or not said. Those collections are the online tripleS and ARTMS objekts of Atom01, Binary01, Cream01, Divine01 and Ever01. Every other entry, on any list, SHALL have no version, and a request to give it one SHALL be refused, with nothing written. An entry SHALL never be given a version because of its note.

#### Scenario: Not a season sold again
- **WHEN** the owner of unbound sale list "season one" opens Set price on Lynn CC366, a Cream02 objekt
- **THEN** there is one price, with no choice of Original or RS

#### Scenario: A bound list
- **WHEN** a request marks an entry of a bound sale list as RS
- **THEN** it is refused, and the list is unchanged

#### Scenario: An old entry
- **WHEN** "season one" has held JiWoo 107Z at 5 with the note "Reprint" since before versions
- **THEN** it has no version, and keeps its price and note

### Requirement: One ask per version
On an unbound sale list, all copies of one version of a collection SHALL share one ask: a price or quote-your-own-price, and a note. A collection SHALL have an Original ask and an RS ask at most. Copies with no version SHALL count with Original, and become Original once the collection has an Original copy. Entries from before this requirement SHALL keep the asks they have until their owner sets the price of that collection, adds it or imports it again.

#### Scenario: Several copies
- **WHEN** "season one" holds three RS copies of JiWoo 107Z at 5, and the owner sets the RS price to 6
- **THEN** all three are at 6

#### Scenario: Old asks that differ
- **WHEN** the list has held two copies of SeoYeon 104Z with no version, at 12 and at 5, since before this requirement
- **THEN** both prices still show

### Requirement: Set price by version
When everything Set price is about to change on an unbound sale list is one collection that can have a version, it SHALL show an Original box and an RS box, each with price, quote-your-own-price and note, starting from the asks the list has. An ask with no version SHALL start in the Original box. It SHALL cover every copy of the collection on the list, whichever tile or price it was opened from, while comparing too.

#### Scenario: A price with no version
- **WHEN** JiWoo 107Z is on "season one" at 12 with no version, and the owner opens Set price on it
- **THEN** the Original box holds 12 and the RS box is empty

#### Scenario: From the RS tile
- **WHEN** duplicates are not combined and the owner opens Set price on the RS tile of JiWoo 107Z
- **THEN** both boxes show, with the asks of both versions

#### Scenario: A visitor
- **WHEN** a visitor opens the menu of JiWoo 107Z on "season one"
- **THEN** there is no Set price

### Requirement: Saving prices by version
A box SHALL be filled when it has a price above 0, quote-your-own-price or a note. On Save, copies with no version SHALL become Original when the Original box is filled, and RS when only the RS box is and the list has no RS copy of it. A filled version that then has no copy on the list SHALL be added once. Each version's copies SHALL take their box's ask. A version whose box was emptied SHALL keep its copies, with no price and no note.

#### Scenario: Both filled
- **WHEN** two copies of JiWoo 107Z have no version, and the owner fills Original with 12 and RS with 5 and saves
- **THEN** the two copies are Original at 12, and one RS copy at 5 is added

#### Scenario: Only RS filled
- **WHEN** the two copies have no version, and the owner empties Original, fills RS with 5 and saves
- **THEN** the two copies are RS at 5, and nothing is added

#### Scenario: Original emptied beside an RS copy
- **WHEN** the list holds a copy with no version at 12 and an RS copy at 5, and the owner empties Original and saves
- **THEN** the first copy stays with no version and no price, and only the other is RS

#### Scenario: Emptied
- **WHEN** the list holds JiWoo 107Z as Original at 12 and RS at 5, and the owner empties the RS box and saves
- **THEN** the RS copy stays on the list with no price, and the Original stays at 12

#### Scenario: Both emptied
- **WHEN** a copy has no version, and the owner empties both boxes and saves
- **THEN** it stays on the list with no version and no price

### Requirement: Set price says what saving does
Before Save, Set price SHALL say when copies with no version will become Original or RS, and when a copy will be added, and update this as the boxes change.

#### Scenario: Filling RS
- **WHEN** JiWoo 107Z is on the list once with no version, at 12, and the owner types 5 in the RS box
- **THEN** the dialog says that copies with no version become Original, and that one RS copy will be added

#### Scenario: Both versions there
- **WHEN** both versions are on the list
- **THEN** no such line shows

### Requirement: Set price on several collections
When Set price on an unbound sale list is about to change more than one collection, or one that can't have a version, it SHALL ask for one ask. It SHALL give it to every copy of each version ticked, change no version and add nothing.

#### Scenario: Two collections with versions
- **WHEN** duplicates are combined, and the owner ticks JiWoo 107Z, Original at 12 and RS at 5, and SeoYeon 104Z, and sets 8
- **THEN** all of them are at 8, and the Original and RS copies of JiWoo 107Z are still Original and RS

#### Scenario: Only one version ticked
- **WHEN** duplicates are not combined, and the owner ticks the RS copy of JiWoo 107Z and SeoYeon 104Z, and sets 8
- **THEN** every RS copy of JiWoo 107Z is at 8 and its Original copies stay at 12

#### Scenario: One copy of a collection with no versions
- **WHEN** the list holds Lynn CC366 three times at 5, and the owner sets one of the three tiles to 6
- **THEN** the dialog says it changes 3 objekts, and all three are at 6

### Requirement: Set price on a bound list
On a sale list bound to a profile, Set price SHALL change only the copies it was opened for. When they are all one collection, it SHALL say that each copy has its own price on this list. It SHALL offer no version.

#### Scenario: One copy
- **WHEN** a bound sale list holds JiWoo 107Z #12 and the reprint #1270, and the owner sets #1270 to 5
- **THEN** #12 keeps its price
- **AND** the dialog said that each copy has its own price on this list

### Requirement: Adding a version already there
On an unbound sale list, with Skip duplicates off, adding a copy of a version already there SHALL add an entry and give all copies of that version the new ask. A price or note left blank SHALL be taken from the copy of that version added last. With both left blank, the entries already there SHALL not change. When two adds happen at once, the later one's ask SHALL hold for all copies. The dialog SHALL say that copies already there change too.

#### Scenario: Another price
- **WHEN** "season one" holds JiWoo 107Z as RS at 5, and the owner adds it from a tile that shows RS, at 6, with Skip duplicates off
- **THEN** the list holds two RS copies, both at 6

#### Scenario: No price entered
- **WHEN** the owner adds it with no price and no note
- **THEN** the new copy is at 5, and the one already there is unchanged

#### Scenario: Only a price entered
- **WHEN** the RS copy is at 5 with the note "mint", and the owner adds another at 6 with no note
- **THEN** both are at 6 with the note "mint"

#### Scenario: Two tabs at once
- **WHEN** two tabs add an RS copy at the same moment, one at 6 and one at 7
- **THEN** all RS copies have one price, 6 or 7

### Requirement: Adding from a tile that shows RS
Adding to an unbound sale list from a tile that shows RS SHALL add an RS entry when the collection can have a version. From any other tile the entry SHALL have no version of its own, and join the Original copies when there are some. Other lists SHALL take what they take today.

#### Scenario: A reprint on a profile
- **WHEN** rin.t adds the reprint JiWoo 107Z #1270 from a profile to "season one"
- **THEN** the list gains JiWoo 107Z as RS

#### Scenario: An original, or the collection
- **WHEN** rin.t adds JiWoo 107Z #12, or JiWoo 107Z from the home page, to a list without it
- **THEN** the entry has no version

#### Scenario: Combined tile with both versions
- **WHEN** duplicates are combined on a profile, and rin.t adds the tile that stands for an original and a reprint
- **THEN** one entry is added, with no version

#### Scenario: To a want list
- **WHEN** rin.t adds the reprint #1270 to a want list
- **THEN** it is added with no version

### Requirement: Duplicates by version
With Skip duplicates on, adding to an unbound sale list SHALL skip an objekt with no version when any copy of the collection is on the list, and an RS one only when an RS copy is. A skipped objekt SHALL change nothing on the list.

#### Scenario: RS beside an Original
- **WHEN** "season one" holds JiWoo 107Z as Original only, and rin.t adds the reprint #1270 with Skip duplicates on
- **THEN** an RS copy is added

#### Scenario: RS already there
- **WHEN** the list holds an RS copy at 5, and rin.t adds the reprint #1270 at 6 with Skip duplicates on
- **THEN** it is counted as already in the list, and the RS copy stays at 5

#### Scenario: The collection
- **WHEN** the list holds only an RS copy, and rin.t adds JiWoo 107Z from the home page with Skip duplicates on
- **THEN** it is skipped

### Requirement: Versions in copies
As an exception to Copied entries, a version SHALL go along from one unbound sale list to another, and to no other list. A bound list copied to an unbound sale list SHALL give each collection once with no version for its originals, and once as RS for its reprints. An unbound sale list copied to a bound list SHALL bring only copies of the versions it names of a collection, or every copy when one of its entries has no version.

#### Scenario: Between unbound sale lists
- **WHEN** the owner copies unbound sale list "season one", with JiWoo 107Z as Original at 12 and as RS at 5, as an unbound sale list
- **THEN** the new list holds both, with their versions and prices

#### Scenario: To another type
- **WHEN** the owner copies "season one" as a general list or a want list
- **THEN** the new list holds JiWoo 107Z twice, with no version

#### Scenario: From a bound list
- **WHEN** the owner copies a bound sale list with JiWoo 107Z #12, #40 and the reprint #1270 as an unbound sale list
- **THEN** the new list holds JiWoo 107Z once with no version and once as RS, with no prices

#### Scenario: RS only, to a bound list
- **WHEN** the owner copies an unbound sale list that holds JiWoo 107Z only as RS as a sale list on a profile that owns #12 and the reprint #1270
- **THEN** the new list holds #1270 and not #12

### Requirement: Import version
Import into an unbound sale list SHALL read a `version` column: `original`, `reprint` or `rs`, in any case. An empty cell, or a file without the column, SHALL mean no version. Any other list SHALL ignore the column, and name it once in the preview when it is filled.

#### Scenario: Old file
- **WHEN** the owner imports a file exported before versions
- **THEN** it imports with no version on any entry

#### Scenario: Both versions
- **WHEN** a file has JiWoo 107Z as `original` at 12 and as `reprint` at 5, and the list is empty
- **THEN** the list holds an Original at 12 and an RS at 5

#### Scenario: Version on an objekt with one version
- **WHEN** a row gives Lynn CC366 the version `reprint`
- **THEN** the row is left out, and the preview says that this objekt has only one version

#### Scenario: Unreadable version
- **WHEN** a row's version is "first"
- **THEN** the row is left out, and the preview says what the column takes

### Requirement: Import changes asks
A row for a version an unbound sale list already holds SHALL add nothing. Its ask SHALL replace the ask of all copies of that version, unless a copy has that ask, or the file only says what the copies say. Of several rows for one version, the last SHALL win. A blank price or note SHALL be taken from the rows before it, then from the list. The preview SHALL list each version whose ask changes, with its new price, and each row whose own ask is not used.

#### Scenario: New price in the file
- **WHEN** "season one" holds two RS copies of JiWoo 107Z at 5, and the owner imports a row of it as `reprint` at 6
- **THEN** the preview lists the row as one that changes the list, with 6, and after Import both copies are at 6 and none is added

#### Scenario: Blank price
- **WHEN** the row has no price and no note
- **THEN** it is counted as already on the list, and nothing changes

#### Scenario: Old prices exported and imported again
- **WHEN** a list holds SeoYeon 104Z twice with no version, at 12 with the note "mint" and at 5 with none, and the owner imports that list's own export into it
- **THEN** nothing changes

#### Scenario: Cancel
- **WHEN** the owner reads the preview and presses Cancel
- **THEN** no price on the list has changed

#### Scenario: A tab from before the release
- **WHEN** a tab whose preview can't show a price change imports a file that has one
- **THEN** the price stays, and the row counts as already on the list

### Requirement: Version in the CSV
The CSV export SHALL have a `version` column, last, holding `original` or `reprint` where an entry's owner has said it, and empty otherwise. It SHALL be in English in every language.

#### Scenario: Export and import again
- **WHEN** the owner exports "season one", with JiWoo 107Z as Original at 12 and as RS at 5, and imports the file into an empty unbound sale list
- **THEN** the second list has the same two entries, with their versions, prices and notes

#### Scenario: A bound list
- **WHEN** the owner exports a bound sale list that holds a reprint
- **THEN** the column is there and empty

### Requirement: Version in the Discord format
The Discord format SHALL write "(Original)" or "(RS)" after a collection whose entries have that version, before its quantity, and give each version of a collection its own item. Entries with no version SHALL read as today. The words SHALL be in English in every language, and keep their capitals when the collection is in lower case.

#### Scenario: Both versions
- **WHEN** the owner formats a list with JiWoo 107Z once as Original and twice as RS, with quantities on
- **THEN** the text has "A107Z (Original)" and "A107Z (RS) (x2)"

#### Scenario: No version
- **WHEN** a list holds JiWoo 107Z twice with no version
- **THEN** the text has "A107Z (x2)"

### Requirement: A rule's version in exports
As an addition to Rules in exports, the line of a rule with a version (see `web-want-versions` Version of a rule) in share text, export and the Discord format SHALL carry it after the rule's words and before its prio: "any Binary01 FCO (RS)", "any B107 (Original) (prio JiWoo)". An Any rule's line SHALL stay as it is. The version SHALL be in English in every language.

#### Scenario: Discord format
- **WHEN** "binary hunt" holds the rule First, Binary01, any member, RS, and the owner copies it in the Discord format in Korean
- **THEN** its line reads "any Binary01 FCO (RS)"

#### Scenario: Export
- **WHEN** the owner exports a list with the rule B107, any member, prio JiWoo, Original
- **THEN** the rule's row reads "any B107 (Original) (prio JiWoo)"

### Requirement: The ratio a list goes by
While a have or want list is on Trade in a Swap post, the list SHALL go by the post's ratio, or by none when its owner gave the post none, in place of its own "Ratio for all". It keeps its own number, which SHALL show nowhere and go into no copy or export meanwhile. It SHALL apply again once the list is on Trade in no Swap post. A post that has never said its ratio (see `web-trade-browse` Posts from before the one ratio) SHALL leave the list's own in force.

#### Scenario: In a post with a ratio
- **WHEN** have list "spares" has "Ratio for all" 2 and is on Trade in a Swap post whose ratio is any 3 for 1
- **THEN** its page reads "Any 3 for 1 of yours", and "for 2" shows nowhere

#### Scenario: The post said none
- **WHEN** "spares", with "Ratio for all" 2, is on Trade in a Swap post whose owner removed the ratio
- **THEN** no ratio shows for "spares", on its page or on Trade

#### Scenario: The post is deleted
- **WHEN** the owner deletes that post and "spares" stays on `/list`
- **THEN** "spares" goes by its own "Ratio for all" 2 again, and the post's ratio is gone

#### Scenario: Taken off Trade
- **WHEN** the owner takes that post off Trade
- **THEN** "spares" goes by its own "Ratio for all" 2, and posting the post again brings the post's ratio back

### Requirement: A list's ratio is set on its post
The Edit form of a have or want list on Trade in a Swap post SHALL offer no "Ratio for all". It SHALL show the post's ratio in words, "Any 2 of mine for 1 of theirs", or that the post has none, beside the form's Edit post (see Trade line in the list form). On the list page a post's ratio SHALL show under the list's name as a link to the post, "Any 2 for 1 of yours", to everyone.

#### Scenario: Owner opens Edit
- **WHEN** the owner edits "spares", on Trade in a Swap post at any 2 for 1
- **THEN** the form reads "Any 2 of mine for 1 of theirs", says it is set on the post, and offers Edit post in place of a ratio field

#### Scenario: Visitor on the list page
- **WHEN** a visitor opens the page of "spares"
- **THEN** "Any 2 for 1 of yours" shows under its name, and activating it opens the post

#### Scenario: Post with no ratio
- **WHEN** "spares" is on Trade in a Swap post with no ratio
- **THEN** its page shows no line about a ratio

#### Scenario: In a Sell or Buy post
- **WHEN** want list "binary hunt" is in a Sell post that takes swaps
- **THEN** its Edit form keeps "Ratio for all"

### Requirement: Ratio fields in words
Wherever an owner sets a ratio, it SHALL be a number field inside its sentence, taking 1 to 99: "For any 1 of mine, I get [2]" for a have list, "For any 1 of theirs, I give [2]" for a want list, "For this one, I get [2]" for one have objekt, "For this one, I give [2]" for one wanted, "For one of these, I give [2]" for a rule. For several objekts it SHALL say "each of these". "me:you" SHALL show nowhere.

#### Scenario: One objekt of a have list
- **WHEN** the owner opens Set ratio for Lynn 312Z on "spares"
- **THEN** the dialog reads "For this one, I get [ ]", with an empty field

#### Scenario: Several
- **WHEN** the owner opens Set ratio for three selected objekts of want list "binary hunt"
- **THEN** the dialog reads "For each of these, I give [ ]"

#### Scenario: High-value objekt
- **WHEN** the owner types 20 for Lynn 312Z and saves
- **THEN** Lynn 312Z reads "1:20"

#### Scenario: Too high
- **WHEN** the owner types 120
- **THEN** the field goes back to 99

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches the field
- **THEN** it is read with the whole sentence, as "For this one, I get how many"

### Requirement: Around a ratio field
Each ratio field, and the number a set of a have list wants ("For this set, I get [6]", or "For each set" when it makes several), SHALL have a minus and a plus button that stop at its limits. The minus button SHALL do nothing on an empty field. A ratio of the entry's own SHALL show beside its field as the chip others will see. Where the entry can follow a ratio, an empty field SHALL say which and show it beside the field in a dashed outline, and a filled one SHALL offer to follow it again.

#### Scenario: Follows the post
- **WHEN** the owner opens Set ratio for an objekt that follows its post's 1:2
- **THEN** the field is empty, with "Same as the post, 1:2." under it

#### Scenario: Back to the post
- **WHEN** the owner sets it to 3 and then activates "Use the post's 1:2"
- **THEN** the field is empty and focused, and saving leaves the objekt with no ratio of its own

#### Scenario: Buttons on an empty field
- **WHEN** the owner presses plus twice on an empty field
- **THEN** it reads 1, then 2

### Requirement: What a set's number means
The field for the number a set of a have list wants SHALL show the set's size and that number beside it, "2:3". An empty field SHALL say what the set then wants, as many as it holds or its objekts' own ratios added up, and show it in a dashed outline.

#### Scenario: A set with no number
- **WHEN** the owner opens Edit this set on a set of 2 with no number, whose objekts have no ratio
- **THEN** the field is empty, with "2:2" beside it in a dashed outline and "Empty is an even swap, 2 for 2." under it

#### Scenario: A set with a number
- **WHEN** the owner presses plus until it reads 3
- **THEN** "2:3" shows beside it, and saving labels the set "Set of 2 · wants 3"

#### Scenario: Several sets at once
- **WHEN** the owner groups objekts into three sets with no ratio on any objekt
- **THEN** the field reads "For each set, I get [ ]" with no badge, and "Empty is an even swap for each set." under it

### Requirement: One for one as its own ratio
An objekt or rule SHALL be able to have 1 as its own ratio where it would else follow a ratio, the post's or the list's. It then SHALL be one for one, and show as "1:1". Where there is no ratio to follow, 1 SHALL save as no ratio and show nothing.

#### Scenario: Under a post's ratio
- **WHEN** "spares" is on Trade at any 3 for 1 and the owner gives Lynn 312Z the ratio 1
- **THEN** Lynn 312Z reads "1:1" and goes one for one, and the rest follow the post

#### Scenario: Under a post at 1 for 1
- **WHEN** "spares" is on Trade at any 1 for 1 and Lynn 312Z has its own ratio 1
- **THEN** Lynn 312Z reads "1:1", as any own ratio equal to its post's shows, and stays one for one when the post changes to any 3 for 1

#### Scenario: Nothing to follow
- **WHEN** "spares" is in no post and has no "Ratio for all", and the owner types 1 for Lynn 312Z
- **THEN** Lynn 312Z has no ratio and shows no chip

#### Scenario: The post's ratio goes
- **WHEN** the owner then removes the ratio from the post
- **THEN** Lynn 312Z shows no chip
