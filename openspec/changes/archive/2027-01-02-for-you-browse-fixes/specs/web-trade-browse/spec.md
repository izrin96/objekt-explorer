# Spec Delta

## ADDED Requirements

### Requirement: Reset filter shows while it can act
On Browse and For you, Reset filter SHALL show on the filter row only while a filter it clears is set. Can swap and Compare with are not such filters. The filter sheet SHALL keep its own Reset, disabled while there is nothing to reset. When a press on Reset takes the button away while it has focus, focus SHALL move to the first control on the row.

#### Scenario: Nothing to reset
- **WHEN** a signed-in viewer opens `/trade/for-you` at 1280 px in English with no filter set
- **THEN** no Reset filter shows, and the filter row takes one line

#### Scenario: A filter is set
- **WHEN** the viewer picks member SeoYeon
- **THEN** Reset filter shows last on the row, and pressing it clears the member and takes the button away

#### Scenario: Only matching is set
- **WHEN** the viewer opens `/trade/for-you?match=mutual&list=spares`
- **THEN** no Reset filter shows

#### Scenario: Reset with the keyboard
- **WHEN** the viewer moves focus to Reset filter and presses Enter
- **THEN** the button goes away and the first control on the filter row has focus

### Requirement: For you opens before its list is ready
Opened by address, by an outside link or by a reload, For you SHALL show its title, tabs, controls and placeholder rows without waiting for the list, as it does when opened from the tabs. The list SHALL take the place of the placeholder rows when it is ready, and the controls SHALL work meanwhile. The list SHALL be read once for such an opening, and again only when it has not come after 15 seconds.

#### Scenario: A slow list
- **WHEN** a signed-in viewer reloads `/trade/for-you` and the list takes 5 seconds
- **THEN** the tabs, the controls and placeholder rows show well before those 5 seconds are over, and the list then takes the rows' place

#### Scenario: A filter in the address
- **WHEN** the viewer opens `/trade/for-you?member=SeoYeon` by link
- **THEN** the Member filter shows as set beside the placeholder rows, and the list that follows is filtered

#### Scenario: The list can't be read
- **WHEN** the read fails or is refused by the rate limit
- **THEN** the error stands in place of the placeholder rows with Retry, and a refusal by the rate limit says so

#### Scenario: A change before the list arrives
- **WHEN** the viewer turns on Can swap while the placeholder rows still show
- **THEN** the placeholder rows stay until the list for Can swap is ready, and the earlier list never shows

#### Scenario: The connection drops before the list
- **WHEN** the page shows its placeholder rows and its response breaks off before the list has come, also when the viewer leaves For you and comes back meanwhile
- **THEN** 15 seconds after the page can be used, it reads the list itself, and shows it, or the error with Retry

### Requirement: The Can swap number moves nothing
Until the number on Can swap is known, the button SHALL hold room for two digits. At 1280 px and at 390 px wide, in every language, the number's arrival SHALL move neither the controls after the button onto another line nor the list.

#### Scenario: The number arrives after the list
- **WHEN** the viewer opens `/trade/for-you` at 1280 px in English, and 53 people can swap with them
- **THEN** the button comes to read "Can swap 53", and the first person's row stays where it first showed

#### Scenario: Another list to compare
- **WHEN** the viewer picks another list in Compare with
- **THEN** the button holds the same room until the number for that list is known

#### Scenario: The number can't be read
- **WHEN** the count fails
- **THEN** the button reads Can swap with no number

### Requirement: A changed list says it is loading
On Browse and For you, while the rows for a changed filter, post type, Can swap or Compare with load and the earlier rows still show, those rows SHALL be dimmed and take neither presses nor focus. A spinner SHALL show over their top without moving them, and a screen reader SHALL hear that the list is loading. All of it SHALL end when the new rows, an empty state or an error takes their place.

#### Scenario: Turn on Can swap
- **WHEN** the viewer presses Can swap and the new rows take 3 seconds
- **THEN** the earlier rows stay dimmed where they were with a spinner over their top, and "Loading" is announced

#### Scenario: A press on an old row
- **WHEN** the viewer presses Make offer on a dimmed row
- **THEN** nothing opens

#### Scenario: Keyboard
- **WHEN** the viewer tabs on from the filter row while the earlier rows are dimmed
- **THEN** focus skips the dimmed rows

#### Scenario: The new rows arrive
- **WHEN** the new rows are ready
- **THEN** the spinner goes away and the rows can be pressed and focused

### Requirement: Your posts folds what is not on Trade
On Browse, the control that shows or hides the viewer's posts SHALL show and hide the Not on Trade section with them, below the posts on Trade. While some posts are not on Trade, the row SHALL say how many, as "6 not on Trade", whether they are shown or hidden. A viewer with no post on Trade SHALL have the same count and control on the row that says so.

#### Scenario: One control for both
- **WHEN** a viewer with 4 listed posts, 5 posts not yet posted and 1 taken off Trade shows their posts and then hides them
- **THEN** showing lists the 4 posts and, below them, the 6 under Not on Trade, and hiding takes all of them away

#### Scenario: Hidden on a phone
- **WHEN** that viewer opens `/trade` at 390 px with the posts hidden
- **THEN** the row reads 4 listed and 6 not on Trade, and the filters follow it directly

#### Scenario: None off Trade
- **WHEN** every post of the viewer's is on Trade and none is waiting to be posted
- **THEN** the row says nothing about posts not on Trade

#### Scenario: Nothing on Trade
- **WHEN** the viewer has no post on Trade and 3 taken off Trade
- **THEN** the row says they have no posts on Trade, reads 3 not on Trade, and can show or hide the 3

### Requirement: Posts not on Trade don't open Your posts
With no choice saved in this browser, a post not on Trade SHALL NOT by itself make Your posts start shown while the viewer has a post on Trade. When none of their posts is on Trade and some are not, Your posts SHALL start shown. A saved choice SHALL win in both cases.

#### Scenario: An unfinished post
- **WHEN** the viewer has 4 listed posts, none idle, and 1 not yet posted, and has never shown or hidden them
- **THEN** Your posts starts hidden, and the row reads 1 not on Trade

#### Scenario: An idle post as well
- **WHEN** one of those 4 posts is idle
- **THEN** Your posts starts shown, with the 4 posts and the 1 under Not on Trade

#### Scenario: Nothing on Trade starts shown
- **WHEN** the viewer has only 1 post, not yet posted, and has never shown or hidden their posts
- **THEN** it is listed under Not on Trade with Continue

#### Scenario: Hidden before
- **WHEN** the viewer hid their posts and later takes all of them off Trade
- **THEN** they stay hidden in this browser, and the row counts them

## MODIFIED Requirements

### Requirement: Matches and Compare with
For you (`/trade/for-you`) SHALL list the same people as Browse, in the same rows and with the same Post type menu and facets, narrowed by matching. It SHALL carry a toggle button labelled Can swap, pressed or not (see Layout for where it sits). Not pressed is Any, the default; pressed is Mutual, which the viewer sees named Can swap, never Mutual; the URL keeps `match=mutual`:
- **Any**: only posts holding at least one objekt that matches the viewer are kept, judged on each post's own lists (see Filters), and only people with a kept post are listed, in two sections (see Any order).
- **Mutual**: only people whose mutual score is above zero, as the person's header sentence computes it (see Matches to the signed-in viewer). Of those people's posts, only those holding a match are kept, as under Any.

**Who sees it.** For you SHALL require a signed-in viewer, and matches only one with at least one list that takes part in Trade (a want list, or a have or sale list bound to a Cosmo profile):
- a signed-out visitor opening it SHALL be sent to `/login`, and back to the same For you address after signing in;
- a signed-in viewer without such a list SHALL see, in place of the feed, that nothing can match yet and why, and the feed SHALL not be read for them. With no have, sale or want list it says to make a want list, or a have list bound to a Cosmo profile. With have or sale lists and no linked Cosmo profile it names those lists and offers Link a Cosmo profile. With a linked profile it names them and says that a list's profile is set when it's made, so to copy one as a new bound list from Lists. Each offers New want list, which makes the page a feed once the list is saved.

**Post type menu.** On Browse and For you, the post type SHALL be one menu labelled Post type, offering All, WTT, WTB and WTS, each tag as the badge posts carry, then spelled out ("Want to trade"). Closed, with a tag picked, it SHALL read its label and that badge. It replaces the Type tabs, so the controls beside it never move. Mutual is a swap between two people, and a WTB or WTS post is one-way money, so Mutual SHALL list WTT posts only: the menu SHALL read WTT with every other option disabled, a `type` in the URL or in a request SHALL be ignored, by the server as well as the page, and turning Can swap on SHALL drop it from the URL. Who counts as Mutual is unchanged (see Matches to the signed-in viewer).

**Default and URL.** The option SHALL live in the URL as `match`, with the values `any` and `mutual`. With no `match`, or a value that does not parse, Any SHALL apply. Browse's `type`, `slug` and facet parameters SHALL carry the same meaning on For you.

**Mutual order.** Under Mutual the feed SHALL list people best match first:
1. the mutual score;
2. then the sum of both counts;
3. then the most recent change to any of the person's matched lists.

Each person SHALL be one row holding their kept posts (see Trade card). Every Mutual person SHALL be listed, with no cap beyond the 1000 candidates matching reads, and idle posts SHALL not be listed (see Order and idle posts). The feed SHALL load 12 people at a time and continue after the last person it showed. When the ranking is worked out again between two loads, a person already shown SHALL not be listed again, and a person who only moved within the ranking since SHALL still be listed, at the place earlier loads saw them. A person who leaves Mutual between two loads MAY go unlisted until the feed is opened again.

**Any order.** Under Any the feed SHALL list two sections, in this order:
1. **Mutual**: exactly the people Mutual lists for the same filters and Compare with choice, in Mutual order. Each row SHALL hold all of the person's kept posts, in the Trade card's order. A person Mutual ranks who has no kept WTT post SHALL be listed under One way instead. With WTB or WTS picked in the Post type menu there is no Mutual section, since Mutual lists WTT posts only. With a one-way list in Compare with there is no Mutual section either, since Mutual can't use that list and Any lists only posts it matches; "Can swap N" still counts what turning on Mutual would list (see Mutual N).
2. **One way**: every other person Any keeps. People SHALL be listed most matches first, by the sum of both counts and then the most recent change to any of their matched lists, among the people matching ranks (at most its 1000 candidates). After them comes anyone else Any keeps, by their newest bump. A person SHALL be listed in one section only.

Each section SHALL open with a heading, Can swap (for Mutual) or One way, with no count, over its first row. A section with no people SHALL have no heading. Under Can swap there SHALL be no section heading. The feed SHALL load 12 people at a time across the sections, continuing after the last person it showed, and SHALL not list a person twice when the ranking is worked out again between two loads. The empty states of Filters are unchanged.

**Description.** Under the tabs, For you's description SHALL read "People who match your lists, best match first." Below `md`, neither tab SHALL show its description.

**Mutual N.** The Can swap button SHALL read "Can swap N", pressed or not, N being how many people Mutual lists for the current Compare with choice: people with at least one matching WTT post, with no artist or collection filter applied, so N stays put while the viewer filters. A one-way list, which Mutual can't use, counts as All my lists:
- a count of zero SHALL show the label with no number;
- a count above 99 SHALL read "99+";
- N SHALL be in monospace, and the accessible name SHALL include it;
- N MAY be up to 5 minutes behind the people Mutual lists.

**Compare with.** For you SHALL always show a Compare with control. It offers All my lists and each of the viewer's have, sale and want lists that take part in Trade, each option tagged with its list type. A linked pair SHALL be one option naming both, its have or sale list first ("spares ⇄ binary hunt"), since naming either half compares the two; it stands for the pair whichever half `list` names, and picking it names the have or sale list. It SHALL live in the URL as `list`, a list slug.
- A named list SHALL compare together with its linked list, both ways.
- A list with no link (a sale list, or a have or want list whose linked list doesn't take part) SHALL compare one way. It SHALL be offered under Any and disabled under Mutual, and switching to Mutual while it is selected SHALL reset Compare with to All my lists.
- A disabled option SHALL carry the short muted reason "Compares one way".
- The Post type SHALL never disable a list, and the Post type menu SHALL never disable an option because of the picked list. Every Post type holds posts that any of the viewer's lists can match: a Sell post open to swaps (tagged WTS and WTT) rings every want list on its sale side, Buying only included, and its want side matches the viewer's have lists; a Sell or Swap post that would also pay (tagged WTB) matches the viewer's sale lists. Mutual alone disables, and it fixes the type to WTT.
- Changing the Post type SHALL keep Compare with. Turning on Mutual with a one-way list selected SHALL reset it to All my lists.
- A `list` that is not one of the viewer's lists that take part, or that Mutual can't use, SHALL read as All my lists: in the menu, the compared-lists line and the feed request, which SHALL not send it. The URL is left as it is until the next change.
- The compared lists SHALL replace the viewer's lists everywhere matching shows on For you: the header sentences, the list counts, the rings, Any and Mutual.
- While Compare with names a list, one line under the controls SHALL say what is compared: the named list with its linked list, or the named list alone and which way it compares. With All my lists, no line SHALL show.

The help beside the controls SHALL describe the mutual score as what the two people can swap, the smaller of the two swap counts, with sale lists never counting toward it, and describe Compare with as one list plus its linked list, a list with no link comparing one way.

**Old Browse links.** `/trade` SHALL no longer take `match` or `list`:
- `/trade?match=any`, `/trade?match=mutual` or `/trade?matches=1` SHALL redirect to `/trade/for-you` with the same option (`matches=1` becomes `match=any`), keeping `list` and the filters;
- `/trade?match=off` SHALL drop `match` and `list` and stay on Browse;
- on a viewer who can't use For you, the redirected address then sends them on as Who sees it says.

**Layout.** On every width, Compare with, the Can swap button and the help SHALL follow the Post type menu in that order, and Reset SHALL come last; from `md` up they sit on the facet row after a divider. Below `md`, the Filters button, the Artist, Member, Season and Class facets, the Post type menu, Compare with, the Can swap button, the help and Reset SHALL sit in that order in one row that wraps onto further lines when it doesn't fit, so the page doesn't scroll sideways. The DOM order SHALL match the visual order, so keyboard order follows it. The compared-lists line SHALL sit under the row. There SHALL be no separate Matching button or sheet. A change SHALL apply at once.

#### Scenario: Default is Any
- **WHEN** a signed-in viewer with want list "binary hunt" opens `/trade/for-you` with no parameters
- **THEN** Can swap is off, Compare with reads All my lists with no compared-lists line under it, and only posts holding an objekt that matches the viewer's lists are listed, narrowed and ringed

#### Scenario: Turn matching off
- **WHEN** the viewer on For you wants every post
- **THEN** For you offers only the Can swap button, and the viewer activates the Browse tab instead

#### Scenario: Old Browse link
- **WHEN** a signed-in viewer with a want list opens `/trade?match=mutual&list=spares` from an older link
- **THEN** the browser is at `/trade/for-you?match=mutual&list=spares`

#### Scenario: Old Only matches link
- **WHEN** a signed-in viewer with a want list opens `/trade?matches=1`
- **THEN** the browser is at `/trade/for-you?match=any`

#### Scenario: Old Off link
- **WHEN** a signed-in viewer opens `/trade?match=off&list=spares`
- **THEN** the browser is at `/trade` and every post is listed

#### Scenario: Mutual ranks people
- **WHEN** the viewer turns on Can swap, and rin.trades has a mutual score of 3 with two posts and kaede.k has a mutual score of 1 with one post bumped more recently than either
- **THEN** the URL carries `match=mutual`, rin.trades's row is listed first holding both posts, and kaede.k's row follows

#### Scenario: Sale-only person under Mutual
- **WHEN** jinsoul.blue matches the viewer both ways only through sale lists, against want lists open to swaps or buying
- **THEN** jinsoul.blue is listed under Any in the One way section, is not listed under Can swap, and is not counted in Mutual N

#### Scenario: Sale-only person against a swaps-only want list
- **WHEN** jinsoul.blue's only match in one direction is a sale list against a want list open to swaps only
- **THEN** that direction counts 0, and jinsoul.blue's posts are listed under Any if they match the other way, and not under Mutual

#### Scenario: Type under Mutual
- **WHEN** under Any the viewer picks WTS in the Post type menu and then turns on Can swap
- **THEN** the menu reads WTT with All, WTB and WTS disabled, the URL no longer carries `type`, only WTT posts are listed, and the button stays where it was

#### Scenario: More under Mutual
- **WHEN** 20 people are mutual with the viewer and the viewer scrolls past the first 12 rows
- **THEN** the feed loads the remaining 8 in the same order, without repeating a person

#### Scenario: Compare one pair
- **WHEN** under Mutual the viewer picks "spares ⇄ binary hunt", have list "spares" linked to want list "binary hunt"
- **THEN** the URL carries `list=spares`, the line reads "What you have: spares. What you want: binary hunt.", header sentences, list counts and rings count only those two lists, and the button counts the mutual people for them

#### Scenario: A link naming the want half
- **WHEN** a want-list alert opens `/trade/for-you?match=any&list=binary-hunt`, and "binary hunt" is linked to have list "spares"
- **THEN** Compare with reads "spares ⇄ binary hunt", and both lists are compared

#### Scenario: Lone list under Mutual
- **WHEN** under Any the viewer picks sale list "duplicates" and then turns on Can swap
- **THEN** Compare with resets to All my lists, and "duplicates" is offered disabled

#### Scenario: Post type disables no list
- **WHEN** on For you the viewer picks Post type WTS, and has a lone have list, a sale list, a lone Buying only want list and a have and want pair
- **THEN** Compare with offers all of them enabled, with no reason beside any

#### Scenario: Switching Post type keeps the list
- **WHEN** under Any the viewer has picked a lone want list "bulk buys" set to Buying only and then picks Post type WTB
- **THEN** Compare with still reads "bulk buys" and the URL keeps `list=bulk-buys`

#### Scenario: Old link with a list Mutual can't use
- **WHEN** the viewer opens `/trade/for-you?match=mutual&list=binary-hunt` and "binary-hunt" is a lone want list
- **THEN** Compare with reads All my lists, no compared-lists line shows, and the feed is requested without that list

#### Scenario: Mutual count ignores Post type
- **WHEN** the viewer has picked WTB and a have list
- **THEN** the Can swap count is the one for that list, as under All

#### Scenario: Mutual only switch last
- **WHEN** the viewer opens For you at 1280 px
- **THEN** the Can swap button sits right after Compare with and before the help, with the divider between Post type and Compare with

#### Scenario: Mutual count
- **WHEN** 4 people match the viewer mutually with all lists compared
- **THEN** the button reads "Can swap 4", the tab reads "For you", and a screen reader announces the count

#### Scenario: Mutual count ignores filters
- **WHEN** the button reads "Can swap 4", Can swap is pressed, and the viewer filters to member SeoYeon, which only 1 of those people's matching posts holds
- **THEN** the button still reads "Can swap 4", and the feed lists that 1 person

#### Scenario: Foreign list slug
- **WHEN** the URL's `list` is the slug of another account's list
- **THEN** all of the viewer's lists are compared and Compare with shows All my lists

#### Scenario: Signed out
- **WHEN** a visitor without a session opens `/trade/for-you?match=mutual`
- **THEN** the browser is at `/login`, and after signing in with a want list they land on `/trade/for-you?match=mutual`

#### Scenario: No list that can match
- **WHEN** a signed-in viewer whose only list is a have list not bound to a Cosmo profile opens `/trade/for-you?list=spares&member=SeoYeon`
- **THEN** the page stays at that address and shows "Nothing to match yet", naming "spares" as not bound to a Cosmo profile, with New want list and Open your lists

#### Scenario: Phone
- **WHEN** the viewer opens `/trade/for-you?match=mutual&list=spares` at 390 px
- **THEN** the Filters button, Artist, Member, Season and Class, the Post type menu, Compare with naming spares, the Can swap button (pressed) and the help wrap across the row's lines, no Reset shows since no filter is set, no other collection filter shows on the row, the compared-lists line sits under it, and the page doesn't scroll sideways

#### Scenario: Two sections under Any
- **WHEN** the viewer opens `/trade/for-you`, rin.trades is mutual with one WTT post and one WTS post, and sodalove matches them one way
- **THEN** the feed opens with the heading Can swap over rin.trades's row, holding both posts in the Trade card's order, then the heading One way over sodalove's row

#### Scenario: Mutual only through a sale list
- **WHEN** under Any, jinsoul.blue is mutual with the viewer only through a sale list and a want list, and has no WTT post
- **THEN** jinsoul.blue's row is listed under One way, not Can swap

#### Scenario: Most matches first
- **WHEN** under Any, sodalove's one-way counts add up to 7 and hyhedgehog's to 1, and hyhedgehog bumped more recently
- **THEN** sodalove's row is listed above hyhedgehog's in One way

#### Scenario: Past the ranked people
- **WHEN** under Any, more people match the viewer than matching ranks, and the viewer scrolls past every ranked person
- **THEN** the feed goes on with the other matching people, newest bump first, without repeating a person

#### Scenario: Nobody mutual under Any
- **WHEN** under Any no one matches the viewer both ways, and some posts match one way
- **THEN** the feed shows no Can swap heading and opens with the One way heading

#### Scenario: Headings under Mutual only
- **WHEN** the viewer turns on Can swap
- **THEN** the feed lists the Mutual people with no section heading

### Requirement: Reset on Browse
On Browse, Reset, when it shows, SHALL come last on the filter row, after the Post type menu, at every width and in the keyboard order.

#### Scenario: Browse at 1440 px
- **WHEN** a visitor opens Browse at 1440 px with a filter set
- **THEN** the row reads the facets, Version, the Post type menu, then Reset

### Requirement: Where the Version filter sits

From `md` up, the Version dropdown SHALL sit on the filter row, after the facets and before the Post type menu. Below `md` it SHALL sit in the filter sheet, and the Filters button's count SHALL include it. It SHALL show when a selected artist has reprints, when `slug` is set, or when a version is chosen, and otherwise SHALL be hidden.

#### Scenario: Desktop

- **WHEN** a visitor with tripleS selected opens Browse at 1280 px with a filter set
- **THEN** the row reads the facets, Version, the Post type menu, then Reset

#### Scenario: Phone

- **WHEN** a viewer opens For you at 390 px, chooses RS in Filters and closes the sheet
- **THEN** the button reads "Filters 1", the chip "Version: RS" shows, and the page doesn't scroll sideways

#### Scenario: No artist with reprints

- **WHEN** a viewer has only idntt selected and opens Browse
- **THEN** no Version dropdown shows, on the row or in the sheet

#### Scenario: A link for that viewer

- **WHEN** the same viewer opens `/trade?version=reprint`
- **THEN** the dropdown shows RS, the feed says that no post fits the filters, and Reset lists every post with an idntt objekt

### Requirement: Your posts and Post a list
A signed-in viewer's posts SHALL be summarised above the feed in one row: the title Your posts, how many of them are listed, how many are idle, how many have nothing left (see Posts nobody can see), when the next bump is allowed while it is not and no trade block applies, the one Bump control (see Bump), disabled until then, a Copy link control, a New post control that opens the post composer, and a control that shows or hides the posts. The row SHALL show on Browse; For you and a signed-out visitor SHALL keep a New post control above the feed in its place. Shown, each entry SHALL be one post and show:
- its tags, its kind (Swap, Sell or Buy), its name when it has one, and its label (see Post label and Names on Trade posts);
- each side with its role: Offering for a have side, Looking for for a want side, Selling for a sale side; a side held by one of the viewer's lists, as a post that follows a list holds it, also names that list, linking to its list page;
- the option it carries: "Would also pay" on a Swap post that would, "Also on Market" on a Sell post;
- whether the post is listed, idle, out of objekts or hidden (see Posts nobody can see), and when it was last changed;
- a menu with Edit post, View post, Copy link, Take off Trade and Delete post (see Delete post).

The row's Copy link SHALL copy the viewer's person page (see `web-trade-person-pages`), `/trade/@<their handle>`, and each entry's menu SHALL also hold Copy link, copying that post's page, `/trade/@<their handle>/<anchor slug>`; each confirms with "Link copied" and the copied address. The row's Copy link SHALL be disabled while none of the posts is listed, the viewer is under a trade block, or the viewer has no linked Cosmo profile and so no handle, staying focusable and saying which reason applies. An entry's View post SHALL open that post's page in the same tab. An entry's View post and Copy link SHALL each be disabled in the same way while that post is idle or has nothing left, or for the same block or missing profile.

With no choice saved in this browser, the posts SHALL start shown when one is idle or has nothing left, or when the only ones are not on Trade, and hidden otherwise. Showing or hiding them SHALL be remembered in this browser, and that choice SHALL win over the default. With none on Trade, the row SHALL say so, with New post. A signed-out visitor activating New post SHALL be sent to `/login?redirect=/trade`.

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
