## ADDED Requirements

### Requirement: See all of a side
A narrowed strip SHALL end in "See all N", a button that opens the side's All of a list sheet (see Trade card) on its All tab. N SHALL be what that tab counts: loose collections, copies stacked, plus sets. A side with any rule, kept by the filters or not, SHALL read "See all" instead, since rule tiles carry their own counts. With N zero and no rule there SHALL be no button, nor on a strip when N is one, its one objekt shown, and there is no rule.

#### Scenario: A side with matches
- **WHEN** on For you a HAVE strip reads "3 you want" and "See all 27" and the viewer activates "See all 27"
- **THEN** the side's sheet opens on its All tab, which reads "All 27", while the strip's "+N" still opens it on "3 you want"

#### Scenario: A side with no match
- **WHEN** on For you the viewer activates "See all 242" after "Want · none you have"
- **THEN** that want list's sheet opens, not its list page

#### Scenario: A rule beside one objekt
- **WHEN** a want side holds one objekt added by hand and a rule that wants 2,711 others
- **THEN** it reads "See all", and the sheet shows the rule's tile and that objekt

#### Scenario: A rule the filter leaves out
- **WHEN** the viewer, on Browse, filters to season Atom01, and a want list holds an Atom01 objekt and a rule that wants any Divine02 First
- **THEN** the strip shows the Atom01 objekt and "See all", and the sheet shows the Divine02 rule's tile with its whole count

#### Scenario: Only rules, none kept
- **WHEN** a want side holds only rules and the filters keep none of their objekts, and the viewer activates "See all" on its "none match" line
- **THEN** the sheet opens with every rule's tile

### Requirement: Opening a sheet
From a strip's See all, and on Browse while the feed is narrowed, a side's sheet SHALL open on All, whatever matches. A narrowed strip's sheet with no tabs SHALL say that the objekts aren't filtered, except when opened from the strip's See all.

#### Scenario: "+N" on a filtered Browse
- **WHEN** on a filtered Browse the viewer activates "+N" on a side with objekts that match them
- **THEN** the sheet opens on All

### Requirement: See all as a control
The "See all" button SHALL look pressable at rest, underlined and at least 24 px high. Its accessible name SHALL start with its visible text and name the side and the list, or the post in place of a list the post names.

#### Scenario: Screen reader
- **WHEN** a screen reader reaches "See all 27" on the HAVE strip of list "spares"
- **THEN** it announces "See all 27, Have, spares"

### Requirement: A side's none line
A side's "none" line SHALL be plain words followed by a See all button, as See all of a side names it, which opens that sheet. A side with nothing listed has no sheet: its line SHALL link to its list, or be plain text where the post names the list.

#### Scenario: A post-named list with only rules
- **WHEN** a want list the post names holds only rules, none kept by the filters, and the viewer activates "See all" on its "none match" line
- **THEN** its sheet opens with the rules' tiles

### Requirement: Help
The "?" beside Can swap SHALL open "How to read a post": a picture of a post with three numbered marks and one line for each, the two halves of Can swap, and two parts folded away, "Why don't I see someone?" and "All matching rules". The picture SHALL have a text equivalent, and each part SHALL open from a button that says whether it is open, and SHALL scroll into view when it opens, without animation under reduced motion.

#### Scenario: Opened
- **WHEN** the viewer opens the help
- **THEN** the marks say what WTT, WTB and WTS mean, that a solid ring is a match (under Have or Sale the viewer wants it, under Want they have it), and what 2:1 means; Can swap says both, in one post each, make a swap and only one is One way, with the example "You can swap 2"; and both parts are closed

#### Scenario: Why don't I see someone?
- **WHEN** the viewer opens that part
- **THEN** it says that Can swap needs the viewer's Want in one post with their Have or Sell or swap list, that their Have and Sale lists count only when linked to a Cosmo profile, that an objekt no longer owned or not transferable doesn't count, that hidden and blocked people never show, and that Compare with checks only that list and its linked list

#### Scenario: All matching rules
- **WHEN** the viewer opens that part
- **THEN** a table captioned "Your want list is open to" marks which Open to settings of their want lists match a have list, a Sell only sale list and a Sell or swap sale list, each yes or no having its word for screen readers, followed by: the same the other way for their have and sale lists; Sell only and Buying only never count toward Can swap; and the dashed ring line (see `web-trade-near-matches`)

## MODIFIED Requirements

### Requirement: Filters
The feed SHALL offer these filters, each kept in the URL:
- Post type: All, WTT, WTB or WTS (`type`), in one Post type menu at the end of the facet row (see Matches and Compare with). All is the default.
- Artist (`artist`): a row of toggles, All then each artist in the app's artist picker selection, before the other filters. All clears it. More than one artist MAY be on. The row SHALL be hidden when the selection holds one artist.
- Member (`member`), season (`season`), class (`class`), online/offline (`on_offline`) and collection number (`collection`), with the same controls, filter sheet, active chips and Reset as the other collection pages, and the same parameter names and values. The online/offline filter and its chip SHALL be labelled Type, as on every other page, even beside the Post type menu.
- One collection (`slug`, a collection slug): keep posts with that collection on any side.
- On For you only, Can swap (`match`) and Compare with (`list`), after the Post type menu on the same row (see Matches and Compare with). Under Any and Mutual, only posts holding at least one objekt that matches the viewer are kept: the objekts the rings mark (see Narrowing). Each post is judged on its own lists, not on the owner's other lists.

Below `md`, Browse and For you SHALL keep artist, member, season and class on the toolbar and fold collection number and Type into the filter sheet, as the other collection pages do. The sheet's button SHALL read Filters, followed by the number of active filters it holds when there are any; the sheet SHALL hold every collection filter.

The feed SHALL follow the artists selected in the app's artist picker, as Activity does. An `artist` value outside that selection SHALL be ignored. A `slug` link SHALL ignore the artist selection and the `artist` parameter, so a link from the objekt drawer lists every post holding that collection.

**Narrowing.** When a filter is active, each post SHALL show only the objekts related to it. An objekt is related when it passes every active filter:
- the collection filters (the artist selection, `artist`, `member`, `season`, `class`, `on_offline`, `collection`), when together they leave some collection out: its collection passes them;
- `slug`: its collection is that collection;
- Matches Any or Mutual: the objekt matches the viewer, as the rings mark it, against the lists Compare with names. On a have or sale side, its collection is on one of the viewer's compared want lists that can take it. On a want side, its collection is on one of the viewer's compared have or sale lists that is bound to a Cosmo profile and still tradeable by the viewer.

While any of these is active:
- each side SHALL show only its related objekts;
- when the list shows no match count, its label SHALL read its role and the shown stacks, as "HAVE 4". When it shows one (see Trade card), the label SHALL read its role alone, so the strip carries one number;
- after its thumbnails and any "+N" tile, the side SHALL show See all of a side;
- a side with no related objekt SHALL be shown as one muted line under the post's other strip, reading its role, then "none match" on Browse ("WANT · none match") or, on For you, "none you have" on a want side and "none you want" on a have or sale side ("WANT · none you have"), then See all of a side (see A side's none line). It has no thumbnails and no ⇄ mark, and the other strip SHALL take the sides' full width;
- a post with no related objekt on any side SHALL not be listed;
- a person whose posts are all left out SHALL not be listed.

Posts SHALL be shown whole, with no "See all N", when none of these is active: every artist selected, no other filter, no `slug`, and on Browse rather than For you. The Type filter SHALL not narrow sides.

The header sentence SHALL count the person across all of their listed lists, and each list's count SHALL count that whole list (see Matches to the signed-in viewer), whatever is shown and whatever filter is active. Rings SHALL mark matched objekts among those shown, so under Any or Mutual every shown objekt is ringed.

The posts left out SHALL be left out by the server, so every page of the feed holds up to a full page of people. The order is newest bump first on Browse, as Mutual order defines under Mutual, and as the Mutual and One way sections define under Any (see Matches and Compare with). The filters SHALL combine. When no post is listed:
- on For you with a collection filter or `slug` set, under Any or Mutual, it SHALL say that no posts match the filters and offer Reset, which keeps `match` and `list`;
- otherwise on For you, under Any or Mutual, while the feed was narrowed to the viewer's selected artists and the selection leaves some artists out, it SHALL keep the title and the controls the next two cases give, and SHALL say that only the selected artists were checked and where to change them, in place of that nobody matches or can swap. When every list the matches were taken from holds no objekts, it SHALL say that instead;
- otherwise under Any, the feed SHALL say that no posts match the viewer's lists and offer to show all posts on Browse, keeping the filters. With Compare with naming a list it SHALL also offer All my lists and Open list for that list, and otherwise Open your lists (`/list`). When every list the matches were taken from holds no objekts, it SHALL say so instead of that nobody has what they ask for;
- otherwise under Mutual, it SHALL say that no one can swap with the viewer and offer to switch to Any, and with Compare with naming a list, All my lists;
- under Any and Mutual, while Compare with names a list, the message SHALL name it ("No posts match spares", "No one can swap with you for spares");
- with other filters set, it SHALL offer Reset;
- with no filter set while the viewer's selected artists leave some out, it SHALL say that nobody has a post under the selected artists and where to change them (the avatar menu signed in, Settings signed out), since Reset clears no artist selection.

A feed read refused by the rate limit SHALL say so under its error, with Retry.

A filter value that does not parse SHALL be ignored.

#### Scenario: Filters on a phone
- **WHEN** the viewer opens `/trade?member=SeoYeon&on_offline=offline` at 390 px
- **THEN** Artist, Member, Season and Class show on the toolbar, Collection No. and Type do not, the Filters button reads "Filters 1", and the sheet it opens holds every collection filter

#### Scenario: WTS only
- **WHEN** the viewer picks WTS
- **THEN** the URL carries `type=wts` and only sale-list posts are listed

#### Scenario: Split by artist
- **WHEN** the viewer, with tripleS, ARTMS and idntt selected in the artist picker, turns on the ARTMS toggle
- **THEN** the URL carries `artist=artms`, only posts with at least one ARTMS objekt are listed, and each of their sides shows only its ARTMS objekts

#### Scenario: Narrowed side
- **WHEN** the viewer, on Browse, filters to member SeoYeon, and a WTT post's have list holds 27 objekts of which 4 are SeoYeon, and its want list holds 14 of which 1 is SeoYeon
- **THEN** the post shows "HAVE 4" with 4 thumbnails and "See all 27", and "WANT 1" with 1 thumbnail and "See all 14", each opening that side's sheet on All

#### Scenario: Copies count once
- **WHEN** a narrowed have strip holds three copies of one collection and one set, with no match count
- **THEN** its label reads "HAVE 2", counting stacks, not copies: a set once, each version of a want apart, a rule's collections among them. Its "+N" tile counts loose stacks only, never a set or a rule's collections

#### Scenario: Empty side under a filter
- **WHEN** the viewer, on Browse, filters to member SeoYeon, and a WTT post's have side holds SeoYeon objekts but its want side holds none
- **THEN** the post is listed, its have strip takes the sides' full width, and under it one muted line reads "WANT · none match" and "See all 8", with no thumbnails and no ⇄ mark

#### Scenario: Chip counts the whole post
- **WHEN** a post's owner has, across their lists, 3 collections on the viewer's want lists, one of them SeoYeon, and wants none of the viewer's, and the viewer filters to member SeoYeon
- **THEN** the row still reads "They have 3 you want", and only the SeoYeon objekt among the shown thumbnails is ringed

#### Scenario: Only matches narrows the post
- **WHEN** Matches is Any, and a WTT post's have list holds 27 objekts of which 3 are on the viewer's want lists, and its want list holds 14 of which 2 are on the viewer's bound have lists and still owned
- **THEN** the HAVE strip's label reads "HAVE" with the count "3 you want" and those 3 thumbnails, all ringed, and "See all 27", and the WANT strip's reads "WANT" with "2 you have" and those 2, ringed, and "See all 14"

#### Scenario: One-way match under Only matches
- **WHEN** Matches is Any, and a post has 2 objekts the viewer wants but wants nothing the viewer has
- **THEN** the post is listed, its have strip shows the 2 across the sides' width, and under it one muted line reads "WANT · none you have" and "See all 8", with no ⇄ mark

#### Scenario: Only matches judges each post
- **WHEN** Matches is Any, and rin.trades has a have list post holding nothing the viewer wants and a separate want list post asking for 2 collections on the viewer's bound have lists
- **THEN** rin.trades's row holds only the want list post, and its sentence counts rin.trades across both lists

#### Scenario: Only matches with a filter
- **WHEN** Matches is Any and the viewer filters to member SeoYeon, and a post's have side holds 3 objekts the viewer wants, one of them SeoYeon
- **THEN** the have side shows only that SeoYeon objekt, reading "HAVE 1 you want" and "See all 27"

#### Scenario: No filter
- **WHEN** the viewer has every artist selected, no other filter set and no `slug`, on Browse
- **THEN** posts are shown whole, with no "See all N"

#### Scenario: From the objekt drawer
- **WHEN** a signed-in viewer with a want list opens `/trade?slug=atom01-seoyeon-204z`
- **THEN** Browse opens, only posts with SeoYeon 204Z on a have, want or sale side are listed, whatever artists are selected, each shows only its SeoYeon 204Z objekts with "See all N", and a removable chip names the collection

#### Scenario: Selected artists
- **WHEN** the viewer has only tripleS selected in the artist picker and opens `/trade?match=off`
- **THEN** only posts showing at least one tripleS objekt are listed, each side shows only its tripleS objekts, and there is no artist toggle row

#### Scenario: Old facet link
- **WHEN** a signed-out visitor opens `/trade?season=atom01&class=first` from an older link
- **THEN** the filters apply: only posts with an Atom01 First objekt are listed, narrowed to those objekts, and both filters show as active chips

#### Scenario: Only matches
- **WHEN** a signed-in viewer with a want list holding SeoYeon 204Z opens `/trade?matches=1` from an older link
- **THEN** For you opens with Can swap off, a post whose have side holds SeoYeon 204Z stays, showing SeoYeon 204Z and not its other objekts, and a post that matches none of the viewer's lists is no longer listed

#### Scenario: Pages stay full
- **WHEN** only 1 of every 10 posts matches the viewer and Matches is Any
- **THEN** the first page still lists up to a full page of matching posts, in For you's order, and loading more continues from the last one

#### Scenario: Combined with a type
- **WHEN** Matches is Any and the viewer picks WTB
- **THEN** only posts tagged WTB are listed, each asking for a collection the viewer's bound lists can give it: from a sale list, or from a have list where the post also takes swaps

#### Scenario: Nothing matches
- **WHEN** Matches is Any and no post matches the viewer's lists
- **THEN** the feed says no posts match the viewer's lists, with a control that turns Matches off

#### Scenario: Nobody mutual
- **WHEN** Matches is Mutual and no one matches the viewer both ways
- **THEN** the feed says "No one can swap with you", with a control that switches to Any

#### Scenario: Nothing passes the filters
- **WHEN** the viewer, on Browse, filters to a season no post holds
- **THEN** the feed says no posts match the filters, with Reset

#### Scenario: No lists
- **WHEN** a signed-in viewer with no want list and no bound have or sale list opens `/trade?match=any`
- **THEN** there is no Matches control, the matches prompt stands in its place, and every post is listed

#### Scenario: An alert outside the selected artists
- **WHEN** the viewer has only tripleS selected, their want list "binary hunt" also holds HaSeul 302Z of ARTMS, two people list it, and the viewer opens the alert for both matches
- **THEN** For you reads "No posts match binary hunt", then "Only your selected artists are checked here. To check the rest, change Artists in your avatar menu.", and not that nobody on Trade has it

#### Scenario: Can swap outside the selected artists
- **WHEN** the same viewer turns Can swap on and the only person who can swap lists ARTMS objekts
- **THEN** the feed says that only the selected artists are checked, and not that nobody can swap right now

### Requirement: Trade card
Each person in the feed SHALL be one row, a bordered card on the card surface, one row to a line at every width. A row holds:
- **Header**:
  - the avatar;
  - the name, headed as For you heads a partner (see `web-trade-for-you` Partner identity), linking to the profile, with the Discord and X badges the person chose to show, wrapping onto the next line when they don't fit. On Browse, the viewer's own row SHALL carry a muted "You" tag after the name;
  - the reputation line (see `web-verified-trades`), wrapping between its " · " segments rather than truncating, so its full text always shows;
  - for a signed-in viewer on another person's row, the header sentence, from the counts in Matches to the signed-in viewer, with A the "They have" count, B the "You have" count and M the mutual score. A chip, "You can swap M", when M is above zero, on the post M comes from (see Swap chip on its post); any other row has no chip. Under the reputation line, a muted line with "They have A you want" when A is above zero and "You have B they want" when B is above zero. With no count above zero the row SHALL show neither, so a row without them reads as no match. Each number SHALL be in monospace and stand out from the words, and the visible words SHALL be the accessible text;
  - on the reputation line, after it, muted: the number of the person's kept posts ("3 posts"), every post the row holds under the current filters, whether the row shows it or "Show N more" holds it back and when their newest post was last bumped, or last changed if that is later;
  - the ⋯ menu, holding View Trade page, which opens their person page, and Copy link, which copies it (see `web-trade-person-pages`), then Hide, Block and Report for a signed-in viewer who is not the person; a signed-out visitor's menu holds View Trade page and Copy link alone. View Trade page SHALL be left out on the person page itself. Both SHALL be disabled, saying why, for a person with no linked Cosmo profile. The name keeps linking to the profile.
- **Actions**: Message, then Make offer as the primary button, both for the row's lead post (see Message a post's owner and Make offer on a post). An account that doesn't take messages from the viewer shows "Not taking messages" in their place. For a person with no linked Cosmo profile, Make offer shows disabled with its reason. The viewer's own row has no Message or Make offer; on their person and post pages it carries the owner's actions instead (see `web-trade-person-pages` Owner's view).
- **Posts**, under the header: each of the person's kept posts, in this order: the post the mutual score comes from first; then posts with a list count above zero, most matched collections first; then the rest, newest bump first. The first post in this order is the row's lead post. Each post shows:
  - its tags, which say what it takes (see Help);
  - a WTT post with both lists: the HAVE strip and the WANT strip side by side, sharing the width equally, with a ⇄ mark between them;
  - a post with one side (WTS, WTB, or half a pair): that one strip across the width;
  - a side with no related objekt or no entries: the muted line Filters describes, under the other strip, with no ⇄ mark;
  - its lists' descriptions, empty sides' included, in one muted block set off by a rule at its start edge, under all its sides: each clipped to eight lines, keeping the owner's line breaks. A text both lists of a pair share SHALL show once. When two different descriptions show, each SHALL lead with its side's role label in its list type's colour. Under all the sides, never under one strip, so a description never pushes one strip's thumbnails below the other's.
  - a ⋯ menu (see Post menu) holding View post, which opens that post's page, and Copy link, which copies it (see `web-trade-person-pages`), both disabled, saying why, for a person with no linked Cosmo profile. View post SHALL be left out on that post's own page.
- **All lists**: the row SHALL show every post it holds.

**Strip**: a monospace role label in its list type's colour, then " · " and the list's name, truncated to one line, then the list's own count when above zero ("14 you want", "2 you have"), on an outlined chip (see Trade colours); under a narrowing filter the label reads as Filters says. The label SHALL link to the list page, carrying the list's name in its title; the list's description sits under the post's sides (see Posts). The count SHALL sit beside the link, not in it, and activating it SHALL open a popover, "Matched with your lists", naming each of the viewer's lists that count was taken against, with its type and a link to it: on a want list the viewer's have and sale lists, on a have or sale list the viewer's want lists, as Compare with narrows them. Under a want list, it SHALL also name each rule the match went through, "via rule" with the rule's label and how many collections, on Browse as on For you (see Matched through your rules). Under it, one line of thumbnails 2.5rem wide with no caption, ringed objekts first. A strip SHALL never wrap: it shows as many thumbnails as fit its width, and when some don't fit, the last place holds a "+N" tile counting the copies not shown. On a narrowed strip the "+N" tile SHALL count stacks not shown instead (see Filters).

**All of a list.** Activating a strip's "+N" tile SHALL open a sheet of that one list, never of the person's other posts, sliding in from the end side at every width: the viewport less 3rem below `sm`, up to 48rem from `sm` up. Its title is the list's name and its description the list's type. When the list has a description, the sheet SHALL show it in full above the objekts, scrolling with them. It SHALL list the list's objekts in columns that follow its width, one per 112 px and at least three, as the objekt pickers lay theirs out, copies of a collection stacked into one card with their count, those that match the viewer ringed as the strip rings them and first, then newest; a rule's objekts stay on its tile. When any match, two tabs SHALL lead it, "N you want" (on a want list "N you have") and "All N", counting collections, with the matching tab open first (but see Opening a sheet); otherwise it shows the list alone. Every collection of the list SHALL be reachable by scrolling, however many it holds: the objekts load in pages as the viewer nears the end of those shown, and nothing is left for the list page to show. On a sale side, each card SHALL show its price under its art, as the list page shows it: one price when every priced copy of its stack agrees, the lowest and highest ("RM 10–RM 15") when they differ, "QYOP" when no copy is priced and one is QYOP, and otherwise "No price", muted. A card whose copies carry notes SHALL offer them behind the note button beside its price, each distinct note once. A have or want side's cards SHALL show no price or note. The rings follow For you's Compare with, the owner's own list rings nothing, and a signed-out visitor sees no rings or tabs. Every rule of a want side SHALL lead the sheet as a RULE tile counting the whole list, whatever the feed's filters, since its objekt counts leave rules out. When the feed's filters or matching narrowed the strip, the sheet SHALL still show the whole list. The objekts SHALL load only when the sheet opens. Activating an objekt SHALL close the sheet and open the objekt view. The footer SHALL offer Open list, which goes to the list page, and Close. On a post not the viewer's own, it SHALL first offer Message about this post and Make offer on this post, for the same post and under the same rules as its ⋯ menu (see Message a post's owner and Where Make offer on one post shows), each closing the sheet before it opens anything. The footer SHALL wrap rather than scroll sideways.

From `@3xl` of the feed's width, the actions SHALL sit at the header's end and the posts SHALL be indented to start under the name. Narrower, the row SHALL stack: the header, each strip at full width with the ⇄ mark turned to point down, then the actions in one row, Make offer filling the remaining width. The strips SHALL still not wrap, and the page SHALL not scroll sideways. Every row SHALL have the same layout whatever the number of objekts.

#### Scenario: Person with several posts
- **WHEN** nuppotoz has three listed want posts, "WISHLIST" with 3 collections the viewer has, "S24 WISHLIST" and "Atom01 leftovers" with none, at 1280 px
- **THEN** one row shows nuppotoz's header reading "You have 3 they want" and "3 posts", then the WISHLIST strip reading "3 you have", then S24 WISHLIST, then Atom01 leftovers

#### Scenario: Same partner on both tabs
- **WHEN** the viewer sees rin.trades's row on Browse and on For you, and rin.trades has 4 collections the viewer wants and wants 2 of the viewer's
- **THEN** both rows show the name, reputation line and ⋯ in the same order and read "You can swap 2"

#### Scenario: Chip without a mutual score
- **WHEN** a person has 3 collections the viewer wants and wants none of the viewer's
- **THEN** their row reads "They have 3 you want", and a screen reader announces the same words

#### Scenario: Chip for the other way
- **WHEN** a person wants 1 collection on the viewer's bound have lists and has nothing the viewer wants
- **THEN** their row reads "You have 1 they want"

#### Scenario: No match
- **WHEN** a signed-in viewer sees mira's row, whose lists match nothing of the viewer's
- **THEN** the header shows no match sentence, only the post count and time, and no strip shows a count

#### Scenario: Want-only WTT post
- **WHEN** a want list on its own is open to swaps only and on Trade
- **THEN** its post in the person's row shows the WTT tag with "Swaps only, not buying" beside it, and one WANT strip

#### Scenario: Pair has no note
- **WHEN** a WTT post holds a have list and its linked want list
- **THEN** its tag shows with no "Swaps only" note

#### Scenario: Hide from a post
- **WHEN** a signed-in viewer opens the ⋯ menu on rin.trades's row
- **THEN** it offers View Trade page, Copy link, Hide, Block and Report, and Copy link copies `/trade/@rin.trades`

#### Scenario: Copy a post's link from the row
- **WHEN** a visitor chooses Copy link in the ⋯ menu of rin.trades's post anchored on "spares"
- **THEN** `/trade/@rin.trades/<spares slug>` is copied

#### Scenario: Desktop grid
- **WHEN** the viewer opens `/trade` at 1280 px with 10 people loaded
- **THEN** the people sit in 10 rows, one each, and the feed keeps loading more as it scrolls

#### Scenario: Pair side by side
- **WHEN** a person's WTT post holds a have list and its linked want list, at 1280 px
- **THEN** the HAVE strip and the WANT strip sit side by side with ⇄ between them, their labels on one line, under the header

#### Scenario: One row at desktop width
- **WHEN** a post's have side holds 27 objekts and its HAVE strip has room for 6 thumbnails
- **THEN** the strip shows 5 thumbnails and a "+22" tile on one line

#### Scenario: Ringed first
- **WHEN** a have list's first entries match nothing, and its 10th and 12th entries are on the viewer's want lists
- **THEN** its strip shows those 2 ringed thumbnails first, then the rest

#### Scenario: Short side
- **WHEN** a post's want side holds 2 objekts
- **THEN** its WANT strip shows both thumbnails and no "+N" tile, and the strip is as tall as a full one

#### Scenario: Resize
- **WHEN** the viewer widens the window so a strip has room for 3 more thumbnails
- **THEN** the strip shows 3 more and the "+N" count drops by 3

#### Scenario: Which of my lists matched
- **WHEN** a person's HAVE strip reads "2 you want", matched through the viewer's want lists "binary hunt" and "store hunt"
- **THEN** activating "2 you want" opens a popover titled "Matched with your lists" naming both, each tagged Want and linking to its list

#### Scenario: See all of a list
- **WHEN** at 390 px a person's HAVE strip holds 24 collections, 14 of them on the viewer's want lists, and shows 4 thumbnails then "+20"
- **THEN** activating "+20" opens a sheet from the end side titled with that list's name, its objekts in three columns, with tabs "14 you want", open first and all 14 ringed, and "All 24"

#### Scenario: See all of a list on a desktop
- **WHEN** at 1280 px a person's HAVE strip holds 40 collections and shows "+34"
- **THEN** activating "+34" opens a sheet from the end side, 48rem wide, its objekts in six columns, and the feed stays in view beside it

#### Scenario: A very long list
- **WHEN** a person's SALE strip holds 2,834 collections and the viewer opens its "+N"
- **THEN** the sheet reads "All 2,834" or shows no tabs, more objekts load as the viewer scrolls, the last collection can be reached, and no line sends the viewer to the list page for the rest

#### Scenario: Sale prices in the sheet
- **WHEN** a sale list in ringgit holds Lynn SCO three times, priced RM 10, RM 15 and QYOP, JiWoo SCO once at RM 8 with the note "nego", and Kaede SCO once with no price
- **THEN** its sheet shows Lynn SCO as one card with its count 3 and "RM 10–RM 15", JiWoo SCO with "RM 8" and a note button reading "nego", and Kaede SCO with a muted "No price"

#### Scenario: Only QYOP
- **WHEN** every copy of a sale side's Lynn SCO is QYOP
- **THEN** its card in the sheet reads "QYOP"

#### Scenario: No price on a have side
- **WHEN** the viewer opens a have list's "+N"
- **THEN** its cards show no price and no note button

#### Scenario: Descriptions under a pair
- **WHEN** at 1280 px a WTT post's have list "spares" has the description "dm for proofs" and its want list "binary hunt" has a ten-line description
- **THEN** the HAVE and WANT strips' thumbnails start on the same line, and under both strips the post's note block reads "HAVE dm for proofs", then "WANT" with the first eight lines of the other; the "+N" sheet of "binary hunt" shows all ten lines

#### Scenario: Nothing matches
- **WHEN** the viewer opens a strip's "+N" on a list none of whose objekts match them
- **THEN** the sheet shows the list's objekts with no tabs and no rings

#### Scenario: WTS post
- **WHEN** a person's WTS post's sale list holds 19 objekts
- **THEN** one SALE strip runs across the width, its thumbnails showing only their art, with no price caption

#### Scenario: Phone width
- **WHEN** Browse is shown at 390 px
- **THEN** each row stacks its header, its strips at full width with ⇄ pointing down between a pair, and the actions with Make offer filling the row, each strip stays one line ending in "+N", and the page doesn't scroll sideways

#### Scenario: New account on a phone
- **WHEN** at 390 px a person has no completed and no unfinished trades
- **THEN** their reputation shows as a small muted "New" tag, with nothing cut off

#### Scenario: Established account on a phone
- **WHEN** at 390 px a person has 5 verified trades, 50% positive, since March 2025
- **THEN** their row's reputation reads "5 verified · 50%", without "since Mar 2025", and their profile still shows it

#### Scenario: Long line wraps on a phone
- **WHEN** at 390 px a person's header sentence and reputation don't fit one line
- **THEN** each wraps onto further lines between words, and nothing is cut off

#### Scenario: Own post on Browse
- **WHEN** the viewer's have list "spares" is on Trade and they open `/trade`
- **THEN** their row shows "You" after their name, no header sentence, and no Message or Make offer

#### Scenario: One list
- **WHEN** a person's only post is a WTS post holding sale list "duplicates"
- **THEN** its SALE label reads "SALE · duplicates", links to the "duplicates" list page, and the header reads "1 post"

#### Scenario: Two lists
- **WHEN** a WTT post holds have list "spares" and want list "binary hunt"
- **THEN** its HAVE label names and links to "spares", its WANT label names and links to "binary hunt", and the header counts them as one post

#### Scenario: Twitter in the sheet
- **WHEN** rin.trades shows both Discord and Twitter
- **THEN** their row's header shows both badges after the name, as their profile does

#### Scenario: One-way post on For you
- **WHEN** on For you a person has 3 collections the viewer wants on have list "spares" and wants none of the viewer's
- **THEN** the row reads "They have 3 you want", and the spares strip reads "3 you want" with those 3 ringed

#### Scenario: Mutual post on For you
- **WHEN** on For you a person has a mutual score of 2 with the viewer
- **THEN** the post the 2 come from is first, and its chip reads "You can swap 2" in the page's text colour

#### Scenario: View a person's Trade page
- **WHEN** a viewer on Browse chooses View Trade page in the ⋯ menu of rin.trades's row
- **THEN** `/trade/@rin.trades` opens, and activating rin.trades's name on the row still opens their profile

#### Scenario: No View Trade page on the person page
- **WHEN** a viewer opens the ⋯ menu of the row on `/trade/@rin.trades`
- **THEN** it offers Copy link and no View Trade page

#### Scenario: View a post's page
- **WHEN** a visitor chooses View post in the ⋯ menu of rin.trades's post anchored on "spares"
- **THEN** `/trade/@rin.trades/<spares slug>` opens

#### Scenario: Actions in the sheet
- **WHEN** a signed-in user opens "+20" on rin.trades's post "doubles" and activates Make offer on this post in the sheet's footer
- **THEN** the sheet closes and the builder opens as Make offer on this post on "doubles" opens it

#### Scenario: Message from the sheet
- **WHEN** a signed-in user activates Message about this post in the footer of the sheet of rin.trades's post "spares"
- **THEN** the sheet closes and the conversation with rin.trades opens with a post card for "spares"

#### Scenario: Own sheet
- **WHEN** the viewer opens "+N" on one of their own posts
- **THEN** the footer offers Open list and Close only

#### Scenario: Sheet footer on a phone
- **WHEN** at 390 px a signed-in user opens "+N" on another person's post
- **THEN** the footer's four controls wrap onto as many lines as they need, and the sheet doesn't scroll sideways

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

The help beside the controls (see Help) SHALL show Can swap with its two halves and an example, and say that Compare with checks only that list and its linked list.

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
- **THEN** the Filters button, Artist, Member, Season and Class, the Post type menu, Compare with naming spares, the Can swap button (pressed), the help and Reset wrap across the row's lines, no other collection filter shows on the row, the compared-lists line sits under it, and the page doesn't scroll sideways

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

## REMOVED Requirements

### Requirement: Total of a list with rules
**Reason**: the strip's "of N", which counted the collections rules want, is now See all of a side, whose number counts what the sheet's All tab does.
**Migration**: none; rules keep their own tiles and counts.

### Requirement: Tag help
**Reason**: the four tables are replaced by the picture and the two folded parts (see Help).
**Migration**: none.
