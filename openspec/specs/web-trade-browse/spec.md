# web-trade-browse Specification

## Purpose
The public Trade Browse feed on `apps/web` at `/trade`: posts by people who put their have, want or sale lists on Trade, kept fresh by Bump and current ownership, with matches to the signed-in viewer marked.

## Requirements

### Requirement: Posts from lists on Trade
`/trade` SHALL hold one post per list its owner put on Trade through the post composer, the only way any list goes on Trade (see `web-lists`). A have or sale list SHALL appear only while it is bound to a Cosmo profile; a want list needs no profile. A have list, or a sale list open to swaps, and the want list linked to it SHALL form one post when both are on Trade. When only one of the pair is on Trade, the post SHALL hold only that list. The feed SHALL list each person's posts together in one row (see Trade card). The page SHALL be open to signed-out visitors.

Each post SHALL carry one, two or three tags:
- WTT for a have list, alone or paired with its want list, which is open to swaps (a pair can't be Buying only, see `web-lists`), and for a want list on its own open to swaps (Swaps only, or Swaps or buying);
- WTB for a post whose want list is open to buying: a want list on its own set to Buying only or Swaps or buying, or a pair whose want list is open to buying;
- WTT for a sale list open to swaps, alone or paired with its want list;
- WTS for a sale list.

A post with more than one tag SHALL show them all, WTT before WTB, and on a sale post WTS first, and SHALL be listed under each in the Post type menu. Mutual SHALL count a post that carries WTT as a WTT post.

#### Scenario: Trades-only want list
- **WHEN** a want list on its own is open to swaps only, whether or not it is linked to a have list that is off Trade
- **THEN** its post is tagged WTT only and listed under WTT, not WTB

#### Scenario: Buying-only want list
- **WHEN** a want list on its own is set to Buying only
- **THEN** its post is tagged WTB only and listed under WTB

#### Scenario: Want list open to swaps or buying
- **WHEN** a want list on its own is open to swaps or buying, and its owner is Mutual with the viewer
- **THEN** its post is tagged WTT and WTB, listed under both WTT and WTB, and listed by Mutual, which listed it under neither before this change

#### Scenario: Have list linked to a buying-only want list
- **WHEN** the user tries to pair have list "spares" with want list "store hunt", which is set to Buying only
- **THEN** the pair is refused, so no WTT post holds a want side that matches sale lists only

#### Scenario: Pair saved before the pair rule
- **WHEN** have list "spares" is on Trade and linked to want list "store hunt", which was set to Buying only before a pair had to take swaps, and is on Trade
- **THEN** the feed shows one post tagged WTT and WTB holding both sides, and the Want side matches sale lists only

#### Scenario: Pair that would also pay
- **WHEN** have list "spares" is on Trade and linked to want list "binary hunt", which is open to swaps or buying and on Trade
- **THEN** the feed shows one post tagged WTT and WTB holding both sides, listed under WTT and under WTB, and Mutual lists it as a WTT post

Each post SHALL show:
- the owner, headed the way For you heads a partner (the Cosmo nickname of the list's bound address, the shortened address when it has none, and, for a list bound to no address, the account's default profile, else the account's display name; see `web-cosmo-link`), with the avatar;
- its tags, and each list's name and description;
- up to 11 objekts per side on a post with two sides, and up to 20 on a post with one side, with the number of further objekts;
- on a WTS post, each objekt's price in the list's currency, or QYOP;
- when the post was last bumped, or last changed if that is later.

Each list in a post SHALL link to its list page.

#### Scenario: Linked pair is one post
- **WHEN** have list "spares" is linked to want list "binary hunt", open to swaps only, and both are on Trade
- **THEN** the feed shows one WTT post holding a Have side from Spares and a Want side from Binary hunt

#### Scenario: Half a pair
- **WHEN** "spares" is on Trade and its linked want list is not
- **THEN** the feed shows a WTT post with only the Have side

#### Scenario: Sale list on Market
- **WHEN** the owner posts a sale list bound to a Cosmo profile as a Sell post
- **THEN** the feed shows it as a WTS post

#### Scenario: Not on Trade
- **WHEN** a have list is in no post
- **THEN** it does not appear on `/trade`, and For you does not match it

#### Scenario: Discoverable before launch
- **WHEN** a want list was discoverable before Browse launched and was last changed 3 days before launch
- **THEN** at launch it appears on `/trade` with its time showing that change, ordered as if bumped then

#### Scenario: Long-untouched before launch
- **WHEN** a want list was discoverable before Browse launched and was last changed 60 days before launch
- **THEN** at launch it is idle: it is not listed on `/trade` and does not count toward its owner's matches until its owner bumps or changes it

#### Scenario: One side gets more
- **WHEN** a WTS post's sale list holds 30 objekts, and a WTT pair's have and want lists hold 30 each
- **THEN** the WTS post sends 20 objekts and a count of 10 more, and the pair sends 11 per side and a count of 19 more on each

#### Scenario: Want list with no profile
- **WHEN** a want list filed under no profile is on Trade, and its owner's default profile is "rin.alt"
- **THEN** its post is headed "rin.alt", the name the owner's chat partners see

#### Scenario: Sell or swap post
- **WHEN** sale list "binary sale", open to swaps, is on Trade on its own
- **THEN** its post is tagged WTS then WTT, listed under both in the Post type menu, shows prices, and Mutual counts it as a WTT post

#### Scenario: Sale and want pair
- **WHEN** "binary sale", open to swaps, is linked to want list "binary hunt" and both are on Trade
- **THEN** the feed shows one post tagged WTS and WTT holding a Sale side with prices and a Want side

#### Scenario: Sale pair that would also pay
- **WHEN** "binary sale", open to swaps, is linked to want list "binary hunt", which is open to swaps or buying, and both are on Trade
- **THEN** the feed shows one post tagged WTS, WTT and WTB holding a Sale side with prices and a Want side, listed under each of the three in the Post type menu

### Requirement: Only what is still owned
A have or sale entry SHALL be left out of a post when its owner can no longer trade it, by the same rule For you uses:
- an entry for a specific objekt is left out unless one of the owner's linked Cosmo addresses holds it and it is transferable;
- an entry for a collection is left out unless one of those addresses holds a transferable copy.

The side's further-objekts count SHALL exclude entries left out this way. A post left with no entries on any side SHALL not be listed.

#### Scenario: Sold objekt
- **WHEN** a WTS post's sale list still lists an objekt that the owner's addresses no longer hold
- **THEN** that objekt is not shown and not counted in the post

#### Scenario: Nothing left
- **WHEN** every entry of a have-only post is no longer owned
- **THEN** the post is not listed

### Requirement: Order and idle posts
The feed SHALL list people, one row each. On Browse, people SHALL be ordered by the newest bump among their listed posts, newest first. On For you, Mutual orders people best match first and Any lists its Mutual and One way sections in their own order (see Matches and Compare with). Within a row, posts SHALL be ordered as Trade card says. Turning Show on Trade on SHALL count as a bump of that list, unless its owner bumped in the last 24 hours, in which case the list takes that bump's time, so neither switching a list off and on nor posting a new list skips the bump limit. Editing a list or its entries SHALL not move its post.

A post SHALL be idle when 30 days have passed since its last bump and since the last change to any of its lists or their entries. An idle post SHALL not be listed until it is bumped or changed, under every option, and its lists SHALL not count toward its owner's matches (see Matches to the signed-in viewer). A person with no listed post SHALL not be listed. The feed SHALL load more people as the viewer scrolls, 12 at a time, each row holding all of that person's posts the feed keeps.

The order SHALL be worked out once, when the feed opens, for its filters, Compare with choice and option, and SHALL hold while the viewer scrolls, for up to an hour. Loading more SHALL continue in that order, so no person is skipped or listed twice when a ranking or a bump changes between loads. A person in that order who no longer has a post the feed keeps SHALL be left out when their place is reached. A person who posts, bumps or starts matching after the feed opened SHALL be listed once the feed is opened again. Past the hour, loading more SHALL go on from the last person shown in the order as it stands then.

#### Scenario: Edit does not jump the queue
- **WHEN** an owner adds an entry to a list on Trade that was bumped 3 days ago
- **THEN** the owner's row keeps its place, and the list's time shows the change

#### Scenario: Idle post drops out
- **WHEN** a post was last bumped 31 days ago and none of its lists changed since
- **THEN** it is not listed on `/trade`

#### Scenario: Idle list does not count
- **WHEN** rin.trades's have list holds 3 collections the viewer wants but is idle, and rin.trades's listed want list asks for 1 collection on the viewer's bound have list
- **THEN** rin.trades's row reads "You have 1 they want", shows only the want list, and rin.trades is not listed under Mutual

#### Scenario: Idle under Mutual
- **WHEN** kaede.k would match the viewer mutually, but kaede.k's only post is idle
- **THEN** kaede.k is not listed under Mutual and is not counted in Mutual N

#### Scenario: Person ordered by their newest post
- **WHEN** rin.trades bumped a have list yesterday and a want list 10 days ago, and sodalove's only post was bumped 3 days ago
- **THEN** on Browse rin.trades's row, holding both lists, is listed above sodalove's

#### Scenario: Browse stays in bump order
- **WHEN** a signed-in viewer opens `/trade`, and a person matching them 5 ways last bumped before a person matching them none
- **THEN** the person matching none is listed first

#### Scenario: Twelve people a page
- **WHEN** 30 people have listed posts and the viewer scrolls past the first 12 rows
- **THEN** the feed loads the next 12 people, each with all of their listed posts, and no person is listed twice

#### Scenario: A match in an older post
- **WHEN** rin.trades has 26 listed posts, all bumped at the same time, and the one collection they have that the viewer wants sits in the first one they posted
- **THEN** rin.trades's row holds all 26 posts, the matching post leads the row with that objekt ringed, and the row reads "They have 1 you want"

#### Scenario: Bump while scrolling
- **WHEN** the viewer has loaded the first 12 people on Browse, and sodalove, who sits further down, bumps a post
- **THEN** sodalove is still listed at the place the feed opened with, once, and moves to the top only when the feed is opened again

#### Scenario: Leaves Mutual while scrolling
- **WHEN** under Any the viewer has loaded the first 12 people, and kaede.k, ranked lower in the Mutual section, stops being Mutual but still matches one way
- **THEN** kaede.k is still listed once, at the place the feed opened with

#### Scenario: Sold out before their place
- **WHEN** rin.trades is in the order the feed opened with, and sells the only objekt their posts held before the viewer reaches their place
- **THEN** rin.trades is not listed, and the page still fills with the people after them

#### Scenario: New poster waits for a reload
- **WHEN** mina.swaps puts a list on Trade after the viewer opened the feed
- **THEN** loading more does not list mina.swaps, and opening the feed again does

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
- when the list shows no match count, its label SHALL read its role and the shown count, as "HAVE 4". When it shows one (see Trade card), the label SHALL read its role alone, so the strip carries one number;
- after its thumbnails and any "+N" tile, the side SHALL show "of N", N being the side's total, linking to its list;
- a side with no related objekt SHALL be shown as one muted line under the post's other strip, reading its role and total, then "none match" on Browse ("WANT 8 · none match") or, on For you, "none you have" on a want side and "none you want" on a have or sale side ("WANT 242 · none you have"). The line SHALL link to its list. It has no thumbnails, no "of N" and no ⇄ mark, and the other strip SHALL take the sides' full width;
- a post with no related objekt on any side SHALL not be listed;
- a person whose posts are all left out SHALL not be listed.

Posts SHALL be shown whole, with no "of N", when none of these is active: every artist selected, no other filter, no `slug`, and on Browse rather than For you. The Type filter SHALL not narrow sides.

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
- **THEN** the post shows "HAVE 4" with 4 thumbnails and "of 27", and "WANT 1" with 1 thumbnail and "of 14", each "of" linking to its list

#### Scenario: Empty side under a filter
- **WHEN** the viewer, on Browse, filters to member SeoYeon, and a WTT post's have side holds SeoYeon objekts but its want side holds none
- **THEN** the post is listed, its have strip takes the sides' full width, and under it one muted line reads "WANT 8 · none match", with no thumbnails and no ⇄ mark

#### Scenario: Chip counts the whole post
- **WHEN** a post's owner has, across their lists, 3 collections on the viewer's want lists, one of them SeoYeon, and wants none of the viewer's, and the viewer filters to member SeoYeon
- **THEN** the row still reads "They have 3 you want", and only the SeoYeon objekt among the shown thumbnails is ringed

#### Scenario: Only matches narrows the post
- **WHEN** Matches is Any, and a WTT post's have list holds 27 objekts of which 3 are on the viewer's want lists, and its want list holds 14 of which 2 are on the viewer's bound have lists and still owned
- **THEN** the HAVE strip's label reads "HAVE" with the count "3 you want" and those 3 thumbnails, all ringed, and "of 27", and the WANT strip's reads "WANT" with "2 you have" and those 2, ringed, and "of 14"

#### Scenario: One-way match under Only matches
- **WHEN** Matches is Any, and a post has 2 objekts the viewer wants but wants nothing the viewer has
- **THEN** the post is listed, its have strip shows the 2 across the sides' width, and under it one muted line reads "WANT 8 · none you have", with no ⇄ mark

#### Scenario: Only matches judges each post
- **WHEN** Matches is Any, and rin.trades has a have list post holding nothing the viewer wants and a separate want list post asking for 2 collections on the viewer's bound have lists
- **THEN** rin.trades's row holds only the want list post, and its sentence counts rin.trades across both lists

#### Scenario: Only matches with a filter
- **WHEN** Matches is Any and the viewer filters to member SeoYeon, and a post's have side holds 3 objekts the viewer wants, one of them SeoYeon
- **THEN** the have side shows only that SeoYeon objekt, reading "HAVE 1 you want" and "of 27"

#### Scenario: No filter
- **WHEN** the viewer has every artist selected, no other filter set and no `slug`, on Browse
- **THEN** posts are shown whole, with no "of N"

#### Scenario: From the objekt drawer
- **WHEN** a signed-in viewer with a want list opens `/trade?slug=atom01-seoyeon-204z`
- **THEN** Browse opens, only posts with SeoYeon 204Z on a have, want or sale side are listed, whatever artists are selected, each shows only its SeoYeon 204Z objekts with "of N" linking to its list, and a removable chip names the collection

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

### Requirement: Matches to the signed-in viewer
For a signed-in viewer, each person's row on Browse and on For you SHALL show that person's counts. They are taken across all of the person's listed have, sale and want lists (on Trade, not idle), with the rules and ownership check of `web-trade-for-you`. They are counted against the viewer's lists, or, on For you, against the lists Compare with names:
- "They have N you want": collections on the person's have or sale lists that are on one of the viewer's want lists that can take them. A have list, and a sale list open to swaps, count against a want list open to swaps (Swaps only, or Swaps or buying); every sale list counts against a want list open to buying (Swaps or buying, or Buying only).
- "You have N they want": collections on the person's want lists that are on one of the viewer's have or sale lists that is bound to a Cosmo profile and still tradeable by the viewer. A have list, and a sale list open to swaps, count for a want list open to swaps; every sale list counts for a want list open to buying.
- The mutual score: what the person and the viewer can swap within one post on each side. A post here is a linked pair: a have list, or a sale list open to swaps, and the want list linked to it, posted or not on the viewer's side. For each pairing of one of the viewer's posts with one of the person's posts there are two swap counts: the collections on the person's post's have list, or sale list open to swaps, that are on the viewer's post's want list when it is open to swaps (Swaps only, or Swaps or buying); and the collections on the person's post's want list, when it is open to swaps, that are on the viewer's post's have list, or sale list open to swaps, bound to a Cosmo profile and still tradeable by the viewer. A pairing scores the smaller of the two, and the person's mutual score is the highest score of any pairing. A list with no link, the person's or the viewer's, SHALL never count toward the mutual score, though it counts toward the two counts above. A sale list set to Sell only, the person's or the viewer's, SHALL never count toward the mutual score either: a sale is not a swap, so a person matched only through such lists is one way. A want list set to buying only never counts toward it.

The counts show once, in the row's header sentence (see Trade card). Each list in the row SHALL also show its own count, by the same rules, taken on that list alone: on a have or sale list the collections the viewer wants ("14 you want"), on a want list the collections the viewer has ("2 you have"). Matched objekts SHALL be marked with a ring, judged on the list's own objekts. There SHALL be no match chip beside the name and no All matches control; each list's count opens its own popover of matched lists (see Trade card).

A person with a mutual score of zero SHALL read as one way, with no mark beside the name, whatever directions their counts run: whether the swaps cross posts, run through lists with no link, or one or both directions run only through sale lists set to Sell only or want lists set to buying only.

Matching SHALL use the viewer's have lists bound to a Cosmo profile, not everything their wallet holds, so an objekt the viewer keeps off their have lists never counts as offered.

**Matches prompt.** Browse has no Matches control. Beside its Post type menu:
- a signed-out visitor SHALL see one line inviting them to sign in to see which posts match their lists, with a Sign in link to `/login?redirect=/trade/for-you`;
- a signed-in viewer SHALL see no line there, whether or not they have a list that can match.

Browse SHALL list the viewer's own row, so they can see where a bump put them, with no header sentence and no list counts or rings. For you SHALL never list it. People the viewer hid SHALL be left out of both (see `web-trade-for-you` Hide a partner).

#### Scenario: Default
- **WHEN** a signed-in viewer with a want list opens `/trade` with no parameters
- **THEN** every person with a listed post is listed, with header sentences, list counts and rings, and no Matches or Compare with control shows

#### Scenario: Own post on Browse
- **WHEN** the viewer bumps and opens `/trade`
- **THEN** their row is listed at the top of Browse with no header sentence, and it is not listed on `/trade/for-you`

#### Scenario: Held but not on a have list
- **WHEN** the viewer holds SeoYeon 204Z but it is on none of their have lists, and a person's want list wants it
- **THEN** SeoYeon 204Z is not ringed or counted on that list or in that person's sentence

#### Scenario: Counts sit on their list
- **WHEN** nuppotoz has want lists "S24 WISHLIST", holding nothing the viewer has, and "WISHLIST", holding 3 collections on the viewer's bound have lists
- **THEN** nuppotoz's row reads "You have 3 they want", the WISHLIST strip reads "3 you have" with those 3 ringed and listed first, and the S24 WISHLIST strip shows no count

#### Scenario: Which lists matched
- **WHEN** a person's want list asks for two collections that are on the viewer's have list "spares"
- **THEN** that want list's strip reads "2 you have" with both ringed, and no popover or control names the viewer's lists

#### Scenario: Unlinked lists, one person
- **WHEN** rin.trades has a have list holding 1 collection the viewer wants and a separate want list, not linked to it, asking for 2 collections on the viewer's bound have lists, none of these on sale lists
- **THEN** rin.trades's row reads "They have 1 you want" and "You have 2 they want" with no Can swap mark, the have list reads "1 you want", the want list "2 you have", and rin.trades is listed under One way

#### Scenario: Swaps across the viewer's posts
- **WHEN** the viewer's post P1 pairs have list "jiwoo spares" with want list "doubles hunt", their post P2 pairs have list "yooyeon spares" with want list "hyerin and kaede", and mina.k's post holds 2 collections on "doubles hunt" and wants 1 collection on "yooyeon spares"
- **THEN** mina.k's row reads "They have 2 you want" and "You have 1 they want" with no Can swap mark, and mina.k is listed under One way, not Can swap

#### Scenario: A rule inside one post
- **WHEN** the viewer's post P1 pairs "jiwoo spares" with "doubles hunt", whose rule wants every Double, and rae.s's post holds a Double and wants a collection on "jiwoo spares"
- **THEN** rae.s's row reads "You can swap 1", and rae.s is listed under Can swap

#### Scenario: The viewer's unlinked want list
- **WHEN** the viewer's want list "wishlist" has no link, sora.p's post holds 1 collection on "wishlist" and wants 1 collection on the viewer's have list "jiwoo spares", whose post pairs it with "doubles hunt", which wants nothing sora.p has
- **THEN** sora.p's row reads "They have 1 you want" and "You have 1 they want" with no Can swap mark, and sora.p is listed under One way

#### Scenario: The person's posts are counted one at a time
- **WHEN** the viewer's single post pairs "spares" with "binary hunt", and rin.trades has two posts: the first holds 2 collections on "binary hunt" and wants nothing of the viewer's, the second holds nothing the viewer wants and wants 1 collection on "spares"
- **THEN** rin.trades has no Can swap mark and is listed under One way

#### Scenario: A sale list never makes a person mutual
- **WHEN** jinsoul.blue's sale list, set to Sell only, holds 3 collections on the viewer's want lists (open to swaps or buying), jinsoul.blue has no have list, and their want list asks for 1 collection on the viewer's bound have list
- **THEN** jinsoul.blue's row reads "You have 1 they want", the sale list reads "3 you want", and jinsoul.blue is listed under One way, not Mutual

#### Scenario: Sale listings aren't mutual
- **WHEN** jinsoul.blue's sale list, set to Sell only, holds 3 collections on the viewer's want list, which is open to swaps only, and their want list asks for 1 collection on the viewer's bound have list
- **THEN** the sale list does not count, so jinsoul.blue's row reads "You have 1 they want", the sale list shows no count, and jinsoul.blue is not listed under Mutual

#### Scenario: The viewer's sale list against their want list
- **WHEN** the viewer's sale list, set to Sell only, holds a collection that rin.trades's want list asks for, and rin.trades has a have list holding a collection the viewer wants
- **THEN** rin.trades is not Mutual through it, whatever that want list is open to; when it is open to buying, the collection counts in rin.trades's "You have N they want"

#### Scenario: A buying-only want list ignores have lists
- **WHEN** rin.trades's have list holds 2 collections on the viewer's want list, which is set to Buying only, and rin.trades has no sale list
- **THEN** rin.trades's row does not count them, rings none of those objekts, and rin.trades is not listed under Mutual

#### Scenario: Chips follow Compare with
- **WHEN** on For you, Compare with names have list "spares" linked to want list "binary hunt", and rin.trades has 2 collections on "binary hunt" and 1 on another of the viewer's want lists, and wants nothing of the viewer's
- **THEN** rin.trades's row reads "They have 2 you want", not 3

#### Scenario: Mutual partner
- **WHEN** the viewer opens `/trade?person=<rin.trades's id>` and rin.trades has 4 listed posts
- **THEN** the browser is at `/trade/@rin.trades`, showing rin.trades's row with all 4 posts

#### Scenario: Banner on a shared link
- **WHEN** a signed-in viewer opens `/trade?person=<nuppotoz's id>`
- **THEN** no banner shows on the feed: the browser is at nuppotoz's person page

#### Scenario: Signed-out banner
- **WHEN** a visitor without a session opens `/trade?person=<id>` for someone with listed posts
- **THEN** the browser is at that person's page, showing their row with no counts

#### Scenario: Person link to someone hidden
- **WHEN** the viewer opens `/trade?person=<id>` for a person they hid
- **THEN** the browser is at that person's page, which says they have nothing on Trade right now

#### Scenario: Person outside the artist selection
- **WHEN** a visitor with only ARTMS selected opens `/trade?person=<id>` for someone whose posts hold only tripleS objekts
- **THEN** the browser is at that person's page, showing every post

#### Scenario: Person with nothing listed
- **WHEN** a visitor opens `/trade?person=<id>` for someone whose posts are all idle
- **THEN** the browser is at that person's page, which says they have nothing on Trade right now

#### Scenario: Old link
- **WHEN** the viewer opens `/trade?match=mutual` from an older link
- **THEN** the browser is at `/trade/for-you?match=mutual` and Can swap is on

#### Scenario: Signed out
- **WHEN** a visitor without a session opens `/trade`
- **THEN** rows are listed with no header sentence, no list counts and no rings, and a line beside the Post type menu invites them to sign in to see matches, linking to `/login?redirect=/trade/for-you`

#### Scenario: No list that can match
- **WHEN** a signed-in viewer whose only list is a have list not bound to a Cosmo profile opens `/trade`
- **THEN** no line shows beside the Post type menu, and the For you tab still shows (see Matches and Compare with, Who sees it)

#### Scenario: Hidden partner
- **WHEN** the viewer hid rin.trades
- **THEN** rin.trades's row is not listed on Browse or For you for that viewer

#### Scenario: A have list and a want list both ways make a swap
- **WHEN** rin.trades's have list holds 2 collections on the viewer's want list open to swaps or buying, rin.trades's want list (open to swaps), linked to that have list, asks for 3 collections on the viewer's bound have list, which is linked to that want list, and rin.trades's sale list, set to Sell only, holds 4 more collections the viewer wants
- **THEN** rin.trades's row reads "You can swap 2", and rin.trades is listed under Mutual

#### Scenario: A sale list open to swaps makes a swap
- **WHEN** jinsoul.blue's sale list, open to swaps, holds 3 collections on the viewer's want list open to swaps only, and jinsoul.blue's want list (open to swaps), linked to that sale list, asks for 2 collections on the viewer's bound have list, which is linked to that want list
- **THEN** jinsoul.blue's row reads "You can swap 2", the sale list reads "3 you want", and jinsoul.blue is listed under Mutual

### Requirement: Bump
A person with posts on Trade SHALL be able to bump once every 24 hours. A bump SHALL bump every one of their posts on Trade at once: it moves their row to the top of Browse and brings back every idle post. A bump within 24 hours of the person's last bump SHALL be refused, and the control SHALL show when the next bump is allowed. The last bump SHALL count a list turned on as a bump (see Order and idle posts), and a post since taken off Trade while it is still a post. It SHALL not count a want list that has since left every post, because it was unpaired while off Trade or the have or sale list it was paired with was deleted while it was off Trade. Only the signed-in person SHALL be able to bump their own posts.

#### Scenario: Bump moves the row up
- **WHEN** the owner, last bumped 26 hours ago, bumps
- **THEN** other viewers see their row first on `/trade` on their next load, and the Bump control shows the next bump in 24 hours

#### Scenario: Bump brings back every idle post
- **WHEN** the owner has three posts, two of them idle, and bumps
- **THEN** all three posts are listed, each bumped just now

#### Scenario: Too soon
- **WHEN** the owner, last bumped 3 hours ago, tries to bump
- **THEN** the bump is refused and their row keeps its place

#### Scenario: Off and on again
- **WHEN** the owner turns Show on Trade off and back on for a list, having bumped 3 hours ago
- **THEN** the list keeps the bump time from 3 hours ago

#### Scenario: New list within a day of a bump
- **WHEN** the owner bumped 3 hours ago and turns Show on Trade on for want list "binary hunt"
- **THEN** the list takes the bump time from 3 hours ago, and the owner's row keeps its place

#### Scenario: A bump whose post has ended
- **WHEN** the owner bumped 3 hours ago with one post, have list "spares" with want list "wants", then took it off Trade and deleted "spares", and now posts want list "binary hunt"
- **THEN** "binary hunt" takes the time it was posted as its bump, and the next bump is allowed 24 hours after that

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

### Requirement: Trade tabs
`/trade`, `/trade/for-you` and `/trade/mine` SHALL share a tab bar, marking the current one. It reads Browse, For you and My trades. For you SHALL be shown to every signed-in viewer, whose lists can match or not (see Matches and Compare with, Who sees it); for a signed-out visitor the bar reads Browse and My trades. For a signed-out visitor, My trades SHALL lead to `/login?redirect=/trade/mine`. The Trade item in the primary navigation SHALL open Browse. A trade's own page, `/trade/mine/$tradeId`, SHALL show neither the Trade page title nor the tab bar; its breadcrumb leads back (see `web-verified-trades`, Trade page header).

For a signed-in user, My trades SHALL carry a count after its label, in monospace: the open offers waiting on the user plus every running trade, whichever group it stands in:
- zero SHALL show nothing;
- above 99 SHALL read "99+";
- the tab's accessible name SHALL include it.

The count SHALL be read when the tab bar loads and when the user moves between Trade tabs. Browse and For you SHALL carry no count: For you lists every match, so a number on it would read as a match count (see Matches and Compare with for Mutual N).

#### Scenario: Switch tabs
- **WHEN** a signed-in user with a want list on `/trade` activates For you
- **THEN** the browser is at `/trade/for-you` and For you is marked current

#### Scenario: My trades signed out
- **WHEN** a signed-out visitor activates My trades
- **THEN** the browser is at `/login?redirect=/trade/mine`

#### Scenario: Counts
- **WHEN** a signed-in user has 1 offer waiting on them, 1 trade in progress and 4 mutual people
- **THEN** the tabs read "Browse", "For you" and "My trades 2", and a screen reader announces the count

#### Scenario: Nothing waiting
- **WHEN** the user has no open offer to answer, no trade in progress and no mutual person
- **THEN** My trades shows no count

#### Scenario: No list that can match
- **WHEN** a signed-in user whose only list is a have list not bound to a Cosmo profile opens `/trade`
- **THEN** the tabs read Browse, For you and My trades

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/trade`
- **THEN** the tabs read Browse and My trades, no tab shows a count, and no count is requested

#### Scenario: A trade's own page
- **WHEN** the user opens `/trade/mine/88`
- **THEN** no Trade page title or tab bar shows, and the page starts with its breadcrumb

### Requirement: Freshness
Show on Trade changes and bumps SHALL show on every viewer's next load of `/trade`. Changes to entries SHALL appear within 1 minute.

#### Scenario: Someone else posts
- **WHEN** another user turns Show on Trade on for a list
- **THEN** a viewer reloading `/trade` sees the post

#### Scenario: Entry added
- **WHEN** an owner adds an objekt to a list on Trade
- **THEN** viewers see it in the post within 1 minute

### Requirement: Message a post's owner
Each person's row not the viewer's own SHALL offer Message, under the rules in `web-chat`. Message SHALL open the conversation with the person, adding a post card for the row's lead post (see Trade card), never an objekt card. When the viewer has matches with the person, as the row's header sentence shows, the post card SHALL carry the match; otherwise it SHALL carry none. Each post of such a row SHALL also offer Message about this post, in its ⋯ menu and its "+N" sheet's footer: it opens the same conversation with a post card for that post instead of the lead post, carrying the match when one of that post's strips counts a match and none otherwise. A person who doesn't take messages from the viewer SHALL show "Not taking messages" in place of Message and Make offer, and their posts SHALL offer no Message about this post.

#### Scenario: From a post
- **WHEN** a signed-in user with a linked address and no matches with rin.trades activates Message on rin.trades's row, whose lead post is a WTT post
- **THEN** the conversation with rin.trades opens in the Inbox, with a post card for that WTT post attached, and no objekt card

#### Scenario: From a post with matches
- **WHEN** a signed-in user whose row for mina reads "You can swap 2" activates Message on it
- **THEN** the conversation opens with a post card for mina's lead post, carrying the match, attached

#### Scenario: About one post
- **WHEN** a signed-in user chooses Message about this post in the ⋯ menu of rin.trades's WTS post "spares", which is not rin.trades's lead post and counts no match
- **THEN** the conversation with rin.trades opens with a post card for "spares", carrying no match, and no card for the lead post

#### Scenario: About one post with a match
- **WHEN** a signed-in user chooses Message about this post on mina's post "extras", whose HAVE strip reads "2 you want"
- **THEN** the conversation opens with a post card for "extras", carrying the match

#### Scenario: Not taking messages
- **WHEN** a row shows "Not taking messages"
- **THEN** no post of that row offers Message about this post, in its menu or its "+N" sheet

### Requirement: Blocks and trade blocks
The feed SHALL leave out, for each viewer:
- posts by accounts the viewer blocked;
- posts by accounts that blocked the viewer;
- posts by any account under an active trade block or ban.

The drawer's On Trade counts SHALL leave out trade-blocked and banned accounts. Each person's row not the viewer's SHALL offer Block and Report… in its ⋯ menu (see Trade card).

#### Scenario: Trade-blocked owner
- **WHEN** rin.trades is under a trade block
- **THEN** no viewer sees rin.trades's posts on `/trade`

### Requirement: Make offer on a post
Each row that shows Message SHALL also offer Make offer. It opens the offer builder for the person, addressed to the row's lead post's own list: the have list of a pair, or the post's only list. You get SHALL ask from one of the person's have and sale lists on Trade, the post chosen under Offer on, which opens on the post the row's matches came from, else the row's lead post when it is a have or sale list, else the person's first such list (see `web-trade-offers` Choosing the post and Where Offer on opens); when they have none, You get asks for nothing.

The builder SHALL open with the viewer's matches with the person already added, chosen from those the row counts under the current Compare with list by the rule the row's chip follows (see `web-trade-offers` Matches added when the builder opens), and with none when the row has no match. Add SHALL open the full picker.

A person with no linked Cosmo profile has no Trade handle and so no offer page (see `web-trade-person-pages` Trade handle), and an offer to them could never be accepted. For them, Make offer SHALL show disabled, staying focusable, and say that offers need a linked Cosmo profile, which they have not linked yet; activating it SHALL say the same. It SHALL never be left out without a reason while Message shows.

#### Scenario: From a WTT post
- **WHEN** a user activates Make offer on rin.trades's row, whose lead post is the have list "doubles" with the most matches, and rin.trades also has the sale list "spares" on Trade
- **THEN** the builder opens addressed to rin.trades, Offer on reads "doubles" and offers "spares", and You get's picker lists the entries of "doubles" only

#### Scenario: WTB post
- **WHEN** a user activates Make offer on a row whose only post is a WTB post wanting HaSeul 302Z open to swaps, and holds a sendable copy of it on a have list
- **THEN** the builder opens with that copy under You give and the line "Added 1 you give from your match", You give's picker lists the copy as picked, and You get's picker asks from the one of the person's have and sale lists chosen under Offer on, or has no Add button when they have none

#### Scenario: Row with no match
- **WHEN** a user activates Make offer on a row with no header sentence, since nothing matches
- **THEN** the builder opens with nothing under You give or You get

#### Scenario: Person with no Cosmo profile
- **WHEN** a signed-in user sees the row of hana, whose account links no Cosmo profile and whose only post is a want list
- **THEN** the row shows Message and a disabled Make offer, and focusing or activating Make offer says that offers need a linked Cosmo profile, which hana hasn't linked yet

### Requirement: Owner reputation on posts
Each post SHALL show its owner's reputation line (see `web-verified-trades`) beside the owner's name.

#### Scenario: Post byline
- **WHEN** a viewer sees nakyoung.cards's post
- **THEN** the byline shows nakyoung.cards's verified count and positive share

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
  - its tags, which say what it takes (see Tag help);
  - a WTT post with both lists: the HAVE strip and the WANT strip side by side, sharing the width equally, with a ⇄ mark between them;
  - a post with one side (WTS, WTB, or half a pair): that one strip across the width;
  - a side with no related objekt or no entries: the muted line Filters describes, under the other strip, with no ⇄ mark;
  - its lists' descriptions, empty sides' included, in one muted block set off by a rule at its start edge, under all its sides: each clipped to eight lines, keeping the owner's line breaks. A text both lists of a pair share SHALL show once. When two different descriptions show, each SHALL lead with its side's role label in its list type's colour. Under all the sides, never under one strip, so a description never pushes one strip's thumbnails below the other's.
  - a ⋯ menu (see Post menu) holding View post, which opens that post's page, and Copy link, which copies it (see `web-trade-person-pages`), both disabled, saying why, for a person with no linked Cosmo profile. View post SHALL be left out on that post's own page.
- **All lists**: the row SHALL show every post it holds.

**Strip**: a monospace role label in its list type's colour, then " · " and the list's name, truncated to one line, then the list's own count when above zero ("14 you want", "2 you have"), on an outlined chip (see Trade colours); under a narrowing filter the label reads as Filters says. The label SHALL link to the list page, carrying the list's name in its title; the list's description sits under the post's sides (see Posts). The count SHALL sit beside the link, not in it, and activating it SHALL open a popover, "Matched with your lists", naming each of the viewer's lists that count was taken against, with its type and a link to it: on a want list the viewer's have and sale lists, on a have or sale list the viewer's want lists, as Compare with narrows them. Under a want list, it SHALL also name each rule the match went through, "via rule" with the rule's label and how many collections, on Browse as on For you (see Matched through your rules). Under it, one line of thumbnails 2.5rem wide with no caption, ringed objekts first. A strip SHALL never wrap: it shows as many thumbnails as fit its width, and when some don't fit, the last place holds a "+N" tile counting the copies not shown. On a narrowed strip that shows its count chip, which counts collections, the "+N" tile SHALL count the collections not shown instead, as its sheet's All tab does, and "of N" all the collections the list wants or offers, those its rules want included, so the count is never above it.

**All of a list.** Activating a strip's "+N" tile SHALL open a sheet of that one list, never of the person's other posts, sliding in from the end side at every width: the viewport less 3rem below `sm`, up to 48rem from `sm` up. Its title is the list's name and its description the list's type. When the list has a description, the sheet SHALL show it in full above the objekts, scrolling with them. It SHALL list the list's objekts in columns that follow its width, one per 112 px and at least three, as the objekt pickers lay theirs out, copies of a collection stacked into one card with their count, those that match the viewer ringed as the strip rings them and first, then newest; a rule's objekts stay on its tile. When any match, two tabs SHALL lead it, "N you want" (on a want list "N you have") and "All N", counting collections, with the matching tab open first; otherwise it shows the list alone. Every collection of the list SHALL be reachable by scrolling, however many it holds: the objekts load in pages as the viewer nears the end of those shown, and nothing is left for the list page to show. On a sale side, each card SHALL show its price under its art, as the list page shows it: one price when every priced copy of its stack agrees, the lowest and highest ("RM 10–RM 15") when they differ, "QYOP" when no copy is priced and one is QYOP, and otherwise "No price", muted. A card whose copies carry notes SHALL offer them behind the note button beside its price, each distinct note once. A have or want side's cards SHALL show no price or note. The rings follow For you's Compare with, the owner's own list rings nothing, and a signed-out visitor sees no rings or tabs. A want side's rules SHALL lead the sheet as the strip's RULE tiles, since its objekt counts leave them out. When the feed's filters or matching narrowed the strip, the sheet SHALL still show the whole list of objekts and say that those aren't filtered; the RULE tiles keep the strip's counts, except as A match count shows once says. The objekts SHALL load only when the sheet opens. Activating an objekt SHALL close the sheet and open the objekt view. The footer SHALL offer Open list, which goes to the list page, and Close. On a post not the viewer's own, it SHALL first offer Message about this post and Make offer on this post, for the same post and under the same rules as its ⋯ menu (see Message a post's owner and Where Make offer on one post shows), each closing the sheet before it opens anything. The footer SHALL wrap rather than scroll sideways.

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

### Requirement: Trade colours
Trade rows on Browse and For you SHALL colour their type marks (see `web-lists` List type colours):
- post tags, list badges and strip role labels take their list type's colour;
- the "You can swap N" chip, a list's count chip and a rule's "N you have" take the page's text colour, as a matched card's ring does, the swap chip with the stronger edge;
- the numbers of the counts under the name stay neutral.

Rows, buttons, avatars and backgrounds SHALL stay neutral.

#### Scenario: A WTS post
- **WHEN** the viewer sees a person whose only post is a WTS post holding 3 collections on the viewer's want lists, and who wants none of the viewer's
- **THEN** the WTS tag and SALE label are rose, the header reads "They have 3 you want" with a neutral number and no chip, and the SALE strip's chip reads "3 you want"

#### Scenario: Mutual partner
- **WHEN** rin.trades's row reads "You can swap 2", with 14 collections on have list "spares" and 2 the viewer has on want list "binary hunt"
- **THEN** the "You can swap 2" chip and the count chips are in the page's text colour, the HAVE label is teal and the WANT label amber, and the chips read "14 you want" and "2 you have"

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

### Requirement: Post composer
New post SHALL open the post composer, a page of its own (see Composer page), where the viewer picks what the post is for: Swap (WTT), Sell (WTS) or Buy (WTB), as one choice. Then they fill its sides, picking no list:
- Swap: a Has side, a Wants side, or both, and "I'd also pay for what I'm looking for", available only once Wants holds something;
- Sell: a Selling side, and "Also open to swaps"; with it ticked, optionally a Wants side for what the viewer would swap for, and "I'd also pay", available only once Wants holds something;
- Buy: a Wants side.

Each side is filled through Add objekts, Copy from a list… and, on Wants, Add rule (see Sides without lists). Post SHALL stay disabled until a side of the kind holds something or has been started. Before posting, the composer SHALL show the tags the post will carry.

#### Scenario: Swap with both lists
- **WHEN** the viewer picks Swap, adds Lynn SCO #12 to Has and the rule CC366 to Wants, leaves "also pay" off and posts
- **THEN** one WTT post holds both sides, both are on Trade, Wants is open to swaps only, and the post is named by the viewer's next label

#### Scenario: Swap that would also pay
- **WHEN** the viewer picks Swap, adds the rule CC366 to Wants and ticks "also pay"
- **THEN** the composer shows WTT and WTB, "also pay" says the post also shows as WTB so sellers find it, and posting saves Wants open to swaps or buying

#### Scenario: Also pay needs a want list
- **WHEN** the viewer picks Swap and adds objekts only to Has
- **THEN** "also pay" is disabled and says to fill Wants first

#### Scenario: Buy post
- **WHEN** the viewer picks Buy, adds two collections to Wants and posts
- **THEN** the post is on Trade, its Wants set to Buying only, and it is tagged WTB

#### Scenario: Sell post
- **WHEN** the viewer picks Sell, enters currency USD, adds two objekts to Selling and posts
- **THEN** the post is on Trade and on Market, tagged WTS

#### Scenario: Nothing picked
- **WHEN** the viewer picks Swap and adds nothing
- **THEN** Post is disabled

#### Scenario: Signed out
- **WHEN** a signed-out visitor activates New post
- **THEN** the browser is at `/login?redirect=/trade`

#### Scenario: Sell, open to swaps
- **WHEN** the viewer picks Sell, adds objekts to Selling, ticks "Also open to swaps" and posts
- **THEN** the composer showed WTS and WTT before posting, and the post is on Trade and on Market, open to swaps

#### Scenario: Sell with a want list
- **WHEN** the viewer also adds the rule CC366 to Wants and posts
- **THEN** one post holds both sides, and Wants is open to swaps only

#### Scenario: A want list needs swaps
- **WHEN** the viewer picks Sell with "Also open to swaps" off
- **THEN** no Wants side shows, and "Also open to swaps" shows unticked

#### Scenario: Back to Sell only
- **WHEN** the viewer edits that post, unticks "Also open to swaps", confirms and saves
- **THEN** the Wants side and its rule are deleted, and the post is Sell only

#### Scenario: Sell with a want list that would also pay
- **WHEN** the viewer picks Sell, adds objekts to Selling, ticks "Also open to swaps", adds the rule CC366 to Wants and ticks "also pay"
- **THEN** the composer shows WTS, WTT and WTB, and posting saves Wants open to swaps or buying

#### Scenario: Also pay on Sell needs a want list
- **WHEN** the viewer picks Sell, ticks "Also open to swaps" and adds nothing to Wants
- **THEN** "also pay" is disabled and says to fill Wants first

#### Scenario: Removing the want list clears also pay
- **WHEN** the viewer had ticked "also pay" on Sell, then unticks "Also open to swaps"
- **THEN** "also pay" is off, and the composer shows the tags without WTB

#### Scenario: Kind and lists on one page
- **WHEN** the viewer activates New post
- **THEN** the composer page shows the Swap, Sell and Buy choice and, once one is picked, its sides, with no second step

### Requirement: Composer list rules
A side SHALL hold what the composer adds to it (see Sides without lists) or follow one of the viewer's lists (see Follow a list in the composer); no other list is picked. A list SHALL be in at most one post on Trade at a time, and a post's sides SHALL hold two different lists. Posting SHALL count as a bump of each side it puts on Trade (see Bump).

#### Scenario: List in another post
- **WHEN** want list "store hunt" is in the viewer's Buy post `#P-002` on Trade and they start a Swap post
- **THEN** Follow a list… on Wants lists "store hunt" disabled with "On Trade in your post `#P-002`", and Copy from a list… on Wants offers it as a source, leaving it in its Buy post

#### Scenario: Unbound have list
- **WHEN** the viewer copies their have list "loose", filed under no Cosmo profile, into Has
- **THEN** Has takes only the copies its profile holds of what "loose" lists, and "loose" stays off Trade

#### Scenario: Posting bumps
- **WHEN** the viewer, who last bumped 3 days ago, posts a new Buy post
- **THEN** Your posts shows the post bumped just now

### Requirement: Unpair in the composer
Saving a post, new or edited, in a kind that would not keep the pair of a list it follows SHALL ask the viewer to unpair the two before saving: they can unpair and keep the list in the post, or go back to a kind that keeps the pair. A side holding its own objekts is never paired with another post's list.

#### Scenario: Paired list for a Buy post
- **WHEN** the viewer's Swap post holds only want list "binary hunt", which is paired with have list "spares", off Trade, and they switch it to Buy
- **THEN** the composer says the two are paired for swaps and a Buy post doesn't swap, and Save stays disabled until they unpair them or switch back

#### Scenario: Unpair and use it
- **WHEN** the viewer chooses Unpair and use it, then saves
- **THEN** "spares" is no longer linked to "binary hunt", and "binary hunt" is on Trade set to Buying only

#### Scenario: Paired list for a Swap post
- **WHEN** the viewer edits their Swap post holding "spares" and "binary hunt" and saves it as a Swap post
- **THEN** no prompt shows, and the two stay paired in the post

#### Scenario: Following a paired list on a new post
- **WHEN** the viewer picks Buy on New post and follows want list "binary hunt", paired with "spares" off Trade
- **THEN** the composer asks to unpair them before Post, as on Edit post

### Requirement: Edit and take off a post
Edit post SHALL open the composer on any post's kind, name and sides, each side switchable between its own objekts and a list (see Switching a side). Saving SHALL apply the choice. A side the edit removes SHALL leave the post: a followed list leaves Trade, stays the viewer's and is unlinked from the half that stays; an own side is deleted with its objekts and rules. Take off Trade SHALL take every side off Trade, matching and Market, keeping the post and its label for Post again. Deleting one list of a pair SHALL leave a one-list Swap post.

#### Scenario: Take a Swap post off Trade
- **WHEN** the viewer takes their Swap post holding "spares" and "binary hunt" off Trade
- **THEN** both lists leave `/trade` and For you, and they stay paired

#### Scenario: Post it again
- **WHEN** the viewer takes Swap post `#P-007`, made in the composer, off Trade, then chooses Post again on it under Not on Trade in Your posts and posts
- **THEN** the composer opened on Swap with both sides as they were, and `#P-007` is back on Trade

#### Scenario: Drop the have list in Edit post
- **WHEN** the viewer edits the Swap post holding "spares" and "binary hunt", switches it to Buy and saves
- **THEN** "spares" leaves Trade and is no longer linked, and the post holds only "binary hunt"

#### Scenario: Remove a side of a new post
- **WHEN** the viewer edits Swap post `#P-007`, switches it to Buy, confirms removing Has and saves
- **THEN** the Has side's objekts are deleted, and `#P-007` is a Buy post

#### Scenario: Delete half a pair
- **WHEN** the viewer deletes have list "spares", which is in a Swap post with "binary hunt"
- **THEN** the post stays on Trade as a Swap post holding only "binary hunt"

#### Scenario: Name an older post
- **WHEN** the viewer opens Edit post on their Swap post `#P-003`, made before posts could be made without lists, types "Old binary" and saves
- **THEN** the post reads "Old binary" beside `#P-003`, its lists, their names and its bump unchanged

### Requirement: Tag help
The matching help (the ? beside Mutual only) SHALL be tables only, with no bulleted sentences, in four sections: Post tags, What matches your want list, What counts toward Mutual, and Good to know. A yes or no cell SHALL show a mark, with its word for screen readers.

#### Scenario: Post tags
- **WHEN** the viewer opens the matching help
- **THEN** the tag table describes WTT as a Swap post, WTB as a Buy post or a Swap or Sell post that would also pay, and WTS as a Sell post, each with what it matches, and notes that a Swap post that would also pay carries WTT and WTB. WTT matches the viewer's want lists open to swaps, their have lists and their sale lists open to swaps; WTB matches their sale lists; WTS matches their want lists open to buying and, on a Sell or swap post, those open to swaps

#### Scenario: Open to grid
- **WHEN** the viewer reads What matches your want list
- **THEN** their have list is marked for Swaps only and Swaps or buying and not for Buying only, their sale list for Swaps or buying and Buying only and not for Swaps only, their sale list open to swaps for all three, and a note says it works the same the other way

#### Scenario: Mutual table
- **WHEN** the viewer reads What counts toward Mutual
- **THEN** a have list against the want list linked to it, open to swaps, is marked yes, a sale list open to swaps against the want list linked to it, open to swaps, is marked yes, have and want lists on different posts or with no link are marked no, a sale list set to Sell only on either side and a want list set to Buying only are marked no, and a note says the score is the smaller of the two sides

#### Scenario: Good to know
- **WHEN** the viewer reads Good to know
- **THEN** labelled rows say that a post is a have or sale list and the want list linked to it, that all of a person's lists count toward one-way matches while Can swap counts inside one post of each person, what Compare with narrows to, that only objekts still owned and transferable count, that hidden and blocked people never show, and that a want list's rule counts like the objekts it covers, once per collection, and shows on a post as one small stack of cards with how many of the viewer's it takes, and no bulleted sentences follow

### Requirement: Rules on a post
A post whose want list holds rules SHALL show each rule in its Want strip as one tile, above the strip's thumbnails and as tall: a small stack of cards (see Cards in a rule's stack), then the rule's name with one muted line under it (see Name of a rule on a post). The tile SHALL have no box and no RULE badge. Its text SHALL wrap in full, never cut. Activating a tile the viewer has objekts for SHALL list them; any other tile SHALL not be a control.

#### Scenario: Rule tile
- **WHEN** jinsoul.blue's WTT post wants the rule CC366, any member, with 24 objekts, and the viewer's bound have list holds Lynn CC366 and Nien CC366
- **THEN** the Want strip starts with one tile reading "Any CC366" and "tripleS · 24 objekts", its front card ringed, beside the strip's "2 you have", and no card per member

#### Scenario: Only a rule
- **WHEN** a post's want list holds the rule SoHyun and Xinyu, any season, any class, and nothing else
- **THEN** its Want side shows that stack with "Any SoHyun or Xinyu" beside it, and the words "any season" and "any class" appear nowhere on the post

#### Scenario: Many members on a phone
- **WHEN** a rule names 8 members and the post is shown at 390 px
- **THEN** all 8 names are readable, wrapped beside the stack, and the page does not scroll sideways

### Requirement: Rule counts on a post
For a signed-in viewer, each rule tile SHALL, only when N is above zero, read (see A match count shows once) "N you have" in place of how many objekts the rule wants, and carry the match ring on its front card. N is the rule's objekts on the viewer's bound have lists, still owned, by the rules of Matches to the signed-in viewer. A tile whose N is zero SHALL show no such count and no ring. A rule's objekts SHALL count in the person's header sentence, the list's count and Can swap like objekts added by hand.

#### Scenario: Counted like objekts
- **WHEN** that post's want list also holds the 3rd edition rule, of which the viewer has 2, and Kotone CC302, which the viewer has, and jinsoul.blue has 4 the viewer wants
- **THEN** the row reads "You can swap 4 · They have 4 you want · You have 5 they want"

#### Scenario: Signed out
- **WHEN** a visitor without a session sees the post
- **THEN** the rule tiles show their names and how many objekts each rule wants, with no "you have" count and no ring

#### Scenario: Zero you have
- **WHEN** a signed-in viewer's bound have lists hold none of the objekts a rule tile covers
- **THEN** the tile shows its stack, name and how many objekts the rule wants, with no "0 you have" and no ring

### Requirement: Post menu
Each post on a person's row, on Browse, For you and the person and post pages, SHALL carry a ⋯ menu: a ghost icon button in a column of its own at the post's top end, never inside a strip's label. Its accessible name SHALL be "More actions for the post {list}", where `{list}` is the post's own list (the have list of a pair). On another person's post, the menu SHALL offer Make offer on this post and Message about this post first, then Show all of {list} for each strip, which opens that strip's "+N" sheet whether or not it has the tile, then View post and Copy link, then, for a signed-in viewer, Report this post…, which opens the report dialog for the post's owner naming that post (see `web-moderation` Reports with a Trade post attached). On the viewer's own post it SHALL offer Edit post first, then Show all of {list} for each strip, then View post, Copy link and Take off Trade (see Owner actions on a post).

#### Scenario: Menu on a WTT post
- **WHEN** a signed-in user opens the ⋯ menu of rin.trades's post with the have list "doubles" and the want list "wants", on a row that also has the post "spares"
- **THEN** its button is named "More actions for the post doubles", and it offers Make offer on this post, Message about this post, Show all of doubles, Show all of wants, View post, Copy link and Report this post…

#### Scenario: Show all without a "+N" tile
- **WHEN** a strip shows all of its 5 objekts, so it has no "+N" tile, and the user chooses its Show all
- **THEN** the sheet of that list opens as the "+N" tile would open it, and closing it returns focus to the menu's button

#### Scenario: Phone
- **WHEN** a row is shown at 390 px
- **THEN** each post's ⋯ button stays inside the post in its own column, its target at least 24 px, and the strips stay one line without the page scrolling sideways

#### Scenario: Report this post
- **WHEN** a signed-in user chooses Report this post… on rin.trades's post "doubles"
- **THEN** the report dialog for rin.trades opens with a line saying the post "doubles" goes with the report, and closing it returns focus to the menu's button

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens the ⋯ menu of rin.trades's post "doubles"
- **THEN** it offers no Report this post…

### Requirement: Make offer on one post
Make offer on this post SHALL go through the same sign-in gate as the row's Make offer (see `web-trade-offers` Matches of one post). It SHALL add the post's matches only when one of its strips counts a match, and otherwise open the builder empty, with no status line. It SHALL not mark which picks it added.

#### Scenario: Signed out
- **WHEN** a signed-out visitor chooses Make offer on this post
- **THEN** they are asked to sign in, as the row's Make offer asks, and no builder opens

#### Scenario: Post with no match
- **WHEN** a user chooses Make offer on this post on a post whose strips count no match
- **THEN** the builder opens empty, addressed to that post's list, with no status line

### Requirement: Where Make offer on one post shows
Make offer on this post and Message about this post SHALL be left out on the viewer's own posts and on a row that shows "Not taking messages"; the menu then offers Show all, View post and Copy link, on another person's post for a signed-in viewer also Report this post…, and on the viewer's own posts also the owner's actions. For a person with no linked Cosmo profile, Make offer on this post SHALL show disabled with its reason as a second line, as on the row (see Make offer on a post), and Message about this post SHALL still show.

#### Scenario: One post on the row
- **WHEN** a user opens the ⋯ menu on mina.swaps's row, whose only post is the have list "extras"
- **THEN** it offers Make offer on this post, Message about this post and Show all of extras, as on a row of several posts

#### Scenario: Sell-only post
- **WHEN** a user opens the ⋯ menu of a WTS post on a Sell only sale list
- **THEN** it offers Make offer on this post and Show all, as on any other post

#### Scenario: Not taking messages
- **WHEN** the row shows "Not taking messages" to a signed-in viewer
- **THEN** each post's menu offers Show all, View post, Copy link and Report this post…

#### Scenario: Own post
- **WHEN** the viewer opens the ⋯ menu on one of their own posts
- **THEN** it offers Edit post, Show all, View post, Copy link and Take off Trade

#### Scenario: No Cosmo profile
- **WHEN** a signed-in user opens the ⋯ menu of a post by hana, whose account links no Cosmo profile
- **THEN** it offers Message about this post, a disabled Make offer on this post whose second line says hana hasn't linked a Cosmo profile, Show all, View post and Copy link disabled with their reason, and Report this post…

### Requirement: Ratio on post tiles
An objekt tile or rule tile of a Trade post SHALL show its own ratio as a chip ("1:2" on a have side, "2:1" on a want side) on Browse, For you and the full side list, when the side swaps: a have list, or a want list open to swaps. A tile that follows the post's ratio SHALL carry none; one that follows its list's SHALL show that. On an objekt tile the chip SHALL lie over the card's bottom-end corner, its words the tile's hover tooltip and accessible name. It SHALL change no count or ring.

#### Scenario: Have tile
- **WHEN** jinsoul.blue's WTT post holds Lynn SCO with ratio 2 on its have list
- **THEN** that tile shows "1:2", named "Lynn SCO for 2 of yours", and the row's counts are as without it

#### Scenario: Full side list
- **WHEN** the viewer opens Show all of that post's have side and points at Lynn SCO
- **THEN** its card shows "1:2" over its bottom-end corner and the tooltip "Lynn SCO for 2 of yours"

#### Scenario: Rule tile
- **WHEN** the post's want list holds the rule "any Cream02 SCO" with ratio 2
- **THEN** that rule tile shows "2:1", named "2 of mine for one of these"

#### Scenario: Post with a ratio
- **WHEN** a post at any 3 for 1 holds Lynn SCO with its own ratio 10 and SeoYeon 204Z with none
- **THEN** Lynn SCO's tile shows "1:10", SeoYeon 204Z's shows no chip, and Lynn SCO is not 1 for 10 on top of 3 for 1

### Requirement: Ratio chips on special tiles
A want list set to Buying only SHALL show no ratio chips. A tile that folds several copies of one collection SHALL show the highest ratio among those that carry one.

#### Scenario: Buying only
- **WHEN** a WTB post's want list, set to Buying only, holds an entry with ratio 2
- **THEN** its tile shows no ratio chip

#### Scenario: Folded copies
- **WHEN** a have side holds two copies of Lynn SCO, one with ratio 2 and one with ratio 3, shown as one tile
- **THEN** the tile shows "1:3"

#### Scenario: One copy follows the post
- **WHEN** a have side of a post at any 3 for 1 holds two copies of Lynn SCO, one with its own ratio 10 and one with none, shown as one tile
- **THEN** the tile shows "1:10"

### Requirement: Composer page
The composer SHALL be the page `/trade/new`: Edit post opens it with `edit` naming the post, titled Edit post; Continue and Post again open it on that post's kind and sides. Posting SHALL return where the viewer came from, or Browse. A signed-out visitor SHALL sign in and come back. An `edit` naming no post of the viewer's SHALL open a new post saying so. A link naming one of the viewer's lists SHALL open a new post with that side following it. A side deleted meanwhile SHALL empty, with a notice.

#### Scenario: From the list page
- **WHEN** the viewer activates Edit post on the Trade line of want list "binary hunt", in their Swap post with "spares"
- **THEN** `/trade/new` opens on Edit post for that post, and after Save the viewer is back on "binary hunt"

#### Scenario: Edit post
- **WHEN** the viewer activates Edit post on their Buy post `#P-002`
- **THEN** the page reads Edit post, starts on Buy with its Wants side, and saving updates that post

#### Scenario: Signed out
- **WHEN** a signed-out visitor opens `/trade/new`
- **THEN** the browser is at `/login?redirect=/trade/new`

#### Scenario: Old edit link
- **WHEN** the viewer opens Edit post from a link to a post they have since taken apart
- **THEN** the page reads New post and says that post is no longer on Trade or no longer theirs

#### Scenario: Old Post it link
- **WHEN** the viewer opens a link from before posts were made without lists that picks their have list "spares" for a Swap post
- **THEN** New post opens on Swap with Has following "spares", and nothing is saved until Post

#### Scenario: Picked list deleted
- **WHEN** the viewer has started Has on New post, deletes that post from Your posts in another tab and comes back
- **THEN** Has is empty, and a notice says a side was deleted

#### Scenario: Followed list deleted
- **WHEN** Has follows "spares" on New post and the viewer deletes "spares" on `/list` in another tab, then comes back
- **THEN** Has is empty, and a notice says a side was deleted

### Requirement: Leaving the composer
Beside Post, the composer SHALL offer Cancel, returning where the viewer came from, or Browse. Leaving with a kind, option, name, description or side changed SHALL first ask "Leave without posting?" (Edit post: "Leave without saving?"): the kind, options, name, description and followed lists are lost, while objekts, rules and side settings are saved; a post not yet posted waits in Your posts, or, with no side of its own, nothing is saved. Where something the viewer set is lost while the rest is kept, the dialog SHALL say both: what stays and what is lost. The button that leaves reads Leave, and is not in the colour of a destructive action. Keep editing stays. Post, Save, Take off Trade and Delete post leave without asking.

After Save on Edit post, or Take off Trade, a return to the edited post's own page SHALL go instead to the page of the post's new anchor list, or to Browse when the post is off Trade, since the old page would say the post is gone.

#### Scenario: Cancel with changed picks
- **WHEN** the viewer opened `/trade/new` from Browse, picks Swap, adds two objekts to Has and activates Cancel
- **THEN** a dialog asks "Leave without posting?" and says its objekts and rules stay in Your posts while the name, description and other choices are lost, and Leave returns to Browse, where Your posts lists it as Not posted yet

#### Scenario: Cancel with nothing changed
- **WHEN** the viewer opens Edit post and activates Cancel without changing anything
- **THEN** the page they came from opens without a dialog

#### Scenario: New anchor
- **WHEN** the viewer opened Edit post from `/trade/@rin/spares` on the Swap post holding "spares" and "binary hunt", switches it to Buy and saves
- **THEN** the browser is at `/trade/@rin/<binary hunt slug>`

#### Scenario: Leave with only followed sides
- **WHEN** the viewer picks Buy on New post, follows "store hunt" on Wants and activates Cancel
- **THEN** the dialog says nothing of the post is saved and the lists stay as they are, and after Leave Your posts lists nothing new

#### Scenario: Leave with a typed name
- **WHEN** the viewer opens Edit post, types a name and activates Cancel
- **THEN** a dialog asks "Leave without saving?", and Leave leaves the post's name as it was

### Requirement: Take off Trade on Edit post
Edit post SHALL offer Take off Trade beside its title. It takes the post off Trade as Your posts' Take off Trade does, with Undo on its toast, and leaves the composer.

#### Scenario: Take off from the composer
- **WHEN** the viewer activates Take off Trade on Edit post of their Swap post "spares"
- **THEN** the post leaves Trade, a toast offers Undo, and the viewer is back where they came from

### Requirement: What Trade leaves out, in the preview
Under a picked have or sale side, the preview SHALL say how many of its objekts Trade will leave out because the viewer's linked profiles no longer own them or they can't be transferred (see Only what is still owned), or that none of them will show, in the lines of Why a side's objekts won't show is said once. It SHALL say nothing on a want side, or when every objekt will show. Post SHALL stay available.

#### Scenario: Some sold
- **WHEN** have list "spares" holds 30 objekts and the viewer has since sent 4 of them away
- **THEN** under "spares" the preview reads "4 no longer yours, so they won't show on Trade."

### Requirement: Trade block in the composer
A viewer under a trade block SHALL see a warning at the top of the composer that the block hides their posts from Trade, whether or not they have a post yet.

#### Scenario: Blocked poster
- **WHEN** a viewer with a trade block and one post opens Edit post
- **THEN** the composer warns that the trade block hides their posts from Trade

#### Scenario: Blocked, first post
- **WHEN** a viewer with a trade block and no post opens New post
- **THEN** the composer shows the same warning

### Requirement: Composer page layout
On a wide screen the composer page SHALL hold a narrow settings column with the post's preview beside it. Below that width, the preview SHALL follow the settings and Post SHALL stay in reach at the bottom.

#### Scenario: Phone
- **WHEN** the viewer opens the page at 390 px
- **THEN** the preview sits below the settings, and Post is reachable without scrolling back up

### Requirement: Post preview
The composer SHALL show the post as Trade will show it: its tags, Has (Selling for a sale side) and Wants, each side that holds something with an Add objekts tile and up to 22 objekt thumbnails followed by "+N", and the Wants side's rules. A side held by one of the viewer's lists SHALL show that list's name; a side the composer made shows its role alone. The number of objekts SHALL follow the name, and SHALL not show when it is 0. "+N" SHALL open every objekt of that side in the All objekts sheet (see All objekts sheet in the composer). The preview SHALL follow every change as it happens.

#### Scenario: Preview follows picks
- **WHEN** the viewer picks Swap, adds 30 objekts to Has and the rule CC366 to Wants
- **THEN** the preview shows WTT, Has with 22 thumbnails and "+8", and Wants with the CC366 rule

#### Scenario: All objekts
- **WHEN** the viewer activates "+8"
- **THEN** a sheet rising from the bottom, as tall as Add objekts', shows all 30 objekts of Has

#### Scenario: Only a rule
- **WHEN** Wants holds the rule Any JinSoul and no objekt added by hand
- **THEN** its heading reads "Want" with no number, and the rule shows under it with how many objekts it covers

### Requirement: Rules in the composer
The Wants side of the preview SHALL list its rules and offer Add rule, which SHALL open the list page's rule form in a side sheet. Adding a rule SHALL save it to the side at once, close the sheet and keep the composer's choices; leaving the composer SHALL keep the rule. Each listed rule SHALL carry a menu of the list page's rule actions: See objekts, which opens what the rule covers in a side sheet as the list page's grid shows it, held ones faded and loading a page at a time; Edit rule, which opens the list page's rule form for that rule in a side sheet; Turn into objekts; and Delete rule. Turn into objekts and Delete rule ask first as the list page does. Each change SHALL save at once and keep the choices. Closing a sheet SHALL return focus to the rule's menu button.

#### Scenario: Add a rule while posting
- **WHEN** the viewer picks Swap, activates Add rule on Wants and adds the rule CC366, any member
- **THEN** the sheet closes, the kind and sides are as before, and Wants lists the CC366 rule

#### Scenario: Leave without posting
- **WHEN** the viewer adds a rule to Wants on New post, then leaves without posting
- **THEN** the post waits in Your posts as Not posted yet with the rule, and nothing is on Trade

#### Scenario: Delete a rule while posting
- **WHEN** the viewer chooses Delete rule in the CC366 rule's menu and confirms
- **THEN** the rule leaves Wants, and the kind and sides are as before

#### Scenario: Edit a rule while posting
- **WHEN** the viewer chooses Edit rule in the CC366 rule's menu, adds SeoYeon as a priority member and saves
- **THEN** the sheet closes, and the rule on Wants carries SeoYeon

#### Scenario: Turn a rule into objekts while posting
- **WHEN** the viewer chooses Turn into objekts in the CC366 rule's menu and confirms
- **THEN** the rule leaves Wants, and its collections show there as objekts

#### Scenario: See a rule's objekts
- **WHEN** the viewer chooses See objekts in the CC366 rule's menu
- **THEN** a side sheet titled with the rule lists the collections it covers, the ones the viewer holds faded

#### Scenario: Rule limit
- **WHEN** Wants already holds 20 rules and the viewer adds another
- **THEN** it is refused with the same message as on the list page, and the composer keeps its choices

### Requirement: Edit list in the composer
A side following one of the viewer's lists, on any post, SHALL offer Edit list in the side's menu (see Side menu in the composer), opening the list's edit form with no Trade line (see `web-lists` Trade line in the list form). Saving SHALL apply to the list at once, keep the composer's choices and survive leaving; a rename shows in the preview. A refused save SHALL say why and keep the input. Closing the form SHALL return focus to the menu's button. A side of the post's own SHALL offer no Edit list: its settings sit beside the kind.

#### Scenario: Rename while posting
- **WHEN** the viewer edits their Swap post holding "spares" and "binary hunt", activates Edit list on Has and saves the name "spares 2"
- **THEN** the form closes, Has reads "spares 2", and the kind and options are as before

#### Scenario: No Trade line
- **WHEN** the viewer activates Edit list on want list "binary hunt", which is in their Swap post
- **THEN** the form shows no Trade line and offers neither Edit post nor Post this list

#### Scenario: Leave without posting
- **WHEN** the viewer changes the description of "binary hunt" through Edit list, then leaves without saving
- **THEN** "binary hunt" keeps the new description, and its Trade state is as before

#### Scenario: Cancel
- **WHEN** the viewer opens Edit list on "spares" and cancels the form
- **THEN** "spares" is unchanged, the choices are as before, and focus is on the side's menu button

#### Scenario: A side the composer made
- **WHEN** the viewer has started Has on New post
- **THEN** Has shows its role and count, and no Edit list

#### Scenario: A followed side on New post
- **WHEN** the viewer follows "spares" on Has on New post
- **THEN** Has shows "spares" with Edit list in its menu, in place of its profile and Hide serials

### Requirement: Add objekts in the composer
Every side of the preview SHALL offer Add objekts, as the first of its thumbnails or, on a side that holds nothing, as a button with its name (see A side that holds nothing), opening a page-wide sheet from the bottom where the viewer ticks several objekts or collections. Adding SHALL save them to the side at once, skipping what is already on it, then close the sheet, keep the composer's choices and show them on the side; leaving keeps them. A refused add SHALL say why and keep the sheet open with its ticks.

#### Scenario: Add while posting
- **WHEN** the viewer picks Swap, activates Has's Add objekts tile, ticks Lynn SCO #12 and Lynn SCO #30 and adds them
- **THEN** the sheet closes, the kind is as before, and Has shows the tile followed by both objekts

#### Scenario: Already on the list
- **WHEN** the viewer ticks Lynn SCO and SeoYeon 204Z in Add objekts on Wants, adds Lynn SCO to that side in another tab, and then activates Add
- **THEN** Wants holds Lynn SCO once and SeoYeon 204Z once

#### Scenario: Leave without posting
- **WHEN** the viewer adds objekts to Has on New post, then leaves without posting
- **THEN** the post waits in Your posts as Not posted yet with them, and nothing is on Trade

#### Scenario: Nothing ticked
- **WHEN** the viewer opens Add objekts and ticks nothing
- **THEN** Add is disabled

### Requirement: Ticked tray
Beside the sheet's grid, a Ticked tray SHALL show how many are ticked and one thumbnail for each ticked collection, reading "×{count}" when more than one of its copies is ticked, untickable there, with Clear, disabled while nothing is ticked, and Cancel and Add with the count. Unticking a thumbnail SHALL untick every ticked copy of its collection. Unticking or clearing SHALL keep focus in the tray: on the next thumbnail, else its heading. Below the width where the tray fits beside the grid, one row under the grid SHALL hold the count, which opens the tray, a sale list's price and note, and Add, leaving the grid the rest of the sheet.

#### Scenario: Untick from the tray
- **WHEN** the viewer has ticked one copy each of three collections and removes one from the tray
- **THEN** the tray and Add show two, and that collection is unticked in the grid

#### Scenario: Clear
- **WHEN** the viewer activates Clear
- **THEN** nothing is ticked, Clear and Add are disabled, and focus is on the tray's heading

#### Scenario: Untick by keyboard
- **WHEN** a keyboard user unticks the first of three thumbnails from the tray
- **THEN** focus moves to the untick control of the next thumbnail

#### Scenario: Phone
- **WHEN** the viewer opens Add objekts on sale list "binary sale" on a phone and ticks two objekts
- **THEN** the row under the grid shows 2, Price & note and Add 2, and the sheet's close button stands in for Cancel

#### Scenario: Several copies of one collection
- **WHEN** the viewer picks SeoYeon 204Z #537, #812 and #904 in its serial dialog
- **THEN** the tray shows one SeoYeon 204Z thumbnail reading "×3", Add reads "Add 3", and unticking that thumbnail unticks all three and leaves the tile reading "Choose from 5 serials"

### Requirement: What Add objekts offers
For a have or sale list, Add objekts SHALL offer what the Cosmo profile the list is bound to holds, one tile per collection, less what its switches leave out. For a want list it SHALL offer every collection of the artists the viewer has selected, less what Hide ones I have leaves out. Both SHALL search and filter like the offer picker, a have or sale list also sort. For a sale list it SHALL also take an optional price, QYOP and note for what it adds; an objekt already on the list keeps its own.

#### Scenario: Have list offers its profile's holdings
- **WHEN** have list "spares" is bound to "rin" and the viewer opens Add objekts on it
- **THEN** the sheet shows the objekts "rin" holds and none from the viewer's other profiles

#### Scenario: Want list offers the catalogue
- **WHEN** the viewer has selected tripleS, opens Add objekts on want list "binary hunt" with Hide ones I have off, and searches "204Z"
- **THEN** the sheet shows every tripleS collection numbered 204Z, whether or not the viewer owns one

#### Scenario: Sale price on add
- **WHEN** the viewer opens Add objekts on sale list "binary sale", ticks two objekts, enters price 5 in the tray and adds them
- **THEN** both are on "binary sale" priced 5

#### Scenario: Profile holds nothing
- **WHEN** the profile "spares" is bound to holds no objekts, and Only extras is off
- **THEN** the sheet says the profile holds no objekts

### Requirement: Add objekts on Edit post
When a side is already on Trade, which only a side of the post being edited can be, Add objekts SHALL say so and that what it adds shows there straight away. A side started during the edit SHALL get no such note.

#### Scenario: List already on Trade
- **WHEN** the viewer edits their Swap post `#P-004` and opens Add objekts on Has
- **THEN** the sheet says Has is on Trade and added objekts show there straight away

#### Scenario: List picked during the edit
- **WHEN** the viewer edits their Buy post `#P-002`, switches it to Swap and opens Add objekts on the empty Has
- **THEN** the sheet has no on-Trade note

### Requirement: Objekt menu in the composer
Each objekt thumbnail of a picked side of the preview SHALL open a menu of the list page's entry actions for that objekt: Add to list… on every side, Set price on a sale list with a currency, Set ratio on a side that swaps, Set count on Wants (see `web-lists` Set count), and Remove from list on every side. Each SHALL open the list page's own dialog, Remove asking first; Add to list… offers the lists the list page's does, a bound list's objekts also going to that profile's other bound lists. A save SHALL apply to the list at once and keep the composer's picks, also when the viewer leaves without posting. A refused save SHALL say why and keep the dialog open.

#### Scenario: Remove while posting
- **WHEN** the viewer picks Swap with have list "spares" holding Lynn SCO #12 and Lynn SCO #30, opens the menu of Lynn SCO #12, chooses Remove from list and confirms
- **THEN** Lynn SCO #12 leaves "spares" and the Has side, Swap and both lists are as before, and focus is on Lynn SCO #30

#### Scenario: Price a sale objekt
- **WHEN** the viewer picks Sell with sale list "binary sale" in MYR, opens the menu of Lynn SCO #12, chooses Set price, enters 5 and saves
- **THEN** Lynn SCO #12 on "binary sale" is priced MYR 5, the picks are as before, and Set price on it opens with 5

#### Scenario: What each side offers
- **WHEN** the viewer opens the menu of an objekt on a sale list, on a Swap post's have list, and on a Buy post's want list
- **THEN** the sale objekt offers Add to list…, Set price and Remove from list, the have objekt Add to list…, Set ratio and Remove from list, and the Buy want objekt Add to list…, Set count and Remove from list

#### Scenario: From the "+N" sheet
- **WHEN** "spares" holds 30 objekts, the viewer opens "+8", and taps Lynn SCO #30 in the sheet
- **THEN** no menu opens, and Lynn SCO #30 is ticked (see Select several objekts in the composer)

#### Scenario: Post already on Trade
- **WHEN** the viewer edits their Sell post of "binary sale" and removes Lynn SCO #12 from it in the composer, then leaves without saving the post
- **THEN** Lynn SCO #12 is gone from "binary sale" and from the live post at once, as with Add objekts

#### Scenario: Want several copies
- **WHEN** the viewer opens the menu of Kim Lip 201A on Wants, chooses Set count, enters 3 and saves
- **THEN** its thumbnail shows 3, the picks are as before, and focus is on that thumbnail

### Requirement: Prices in the composer's "+N" sheet
On a sale list with a currency, the All objekts sheet SHALL show each objekt's price and note under its card, outside the control that ticks it: the price is plain text, and the note opens from its own button without ticking the card. A price changes through Set price on the ticked objekts. The preview's thumbnails SHALL show no price.

#### Scenario: Prices in the "+N" sheet
- **WHEN** "binary sale" in MYR holds 30 objekts, Lynn SCO #12 priced MYR 5 with a note, and the viewer opens "+8"
- **THEN** Lynn SCO #12's card shows MYR 5 and a note button under it, and opening the note leaves the card unticked

#### Scenario: Reprice one objekt
- **WHEN** the viewer ticks only Lynn SCO #12 in that sheet, chooses Set price, enters 6 and saves
- **THEN** Lynn SCO #12 shows MYR 6 under its card and stays ticked

### Requirement: Select several objekts in the composer
Each picked side with at least one objekt SHALL offer Select by its list's name, its word on the button, opening the same All objekts sheet as "+N", whatever the side holds. In that sheet a tap on a card SHALL tick or untick it; no card opens a menu, and there is no select mode to enter or leave. Ticks SHALL stay within one sheet, so they never hold objekts of two lists, and SHALL clear when it closes. Only Set price under a count of objekts with no price SHALL open the sheet with some ticked (see Objekts for sale with no price). An objekt that leaves the list SHALL leave the ticks; other saves SHALL keep them.

#### Scenario: Select on a short list
- **WHEN** have list "spares" holds 5 objekts, so its side has no "+N", and the viewer chooses Select by "spares"
- **THEN** the All objekts sheet of "spares" opens with its 5 objekts, none ticked

#### Scenario: Remove several at once
- **WHEN** the viewer picks Swap with have list "spares" holding 5 objekts, chooses Select by "spares", ticks 3 of them, chooses Remove 3 and confirms
- **THEN** those 3 leave "spares", the sheet shows the other 2 with none ticked, and the picks are as before

#### Scenario: Price several sale objekts
- **WHEN** the viewer picks Sell with sale list "binary sale" in MYR, ticks 4 objekts in its sheet and sets their price to 5
- **THEN** all 4 are priced MYR 5 on "binary sale" and stay ticked

#### Scenario: What the bar offers
- **WHEN** the viewer ticks objekts on a Buy post's want list
- **THEN** the sheet offers Set count, Add to another list and Remove, and no Set price or Set ratio

#### Scenario: Closing clears the ticks
- **WHEN** the viewer ticks 2 objekts, closes the sheet and opens "+8" again
- **THEN** nothing is ticked

### Requirement: Focus after an objekt action
After a remove from a preview thumbnail's menu, focus SHALL move to the next thumbnail, else the side's Add objekts. Saving a price, ratio or want count, or cancelling a dialog, opened from that menu SHALL return focus to the thumbnail. In the All objekts sheet, closing an action's dialog SHALL return focus to the control that opened it: the column's button, the phone row's Remove, or the Change menu's button. After a remove there, focus SHALL go to the sheet's title.

#### Scenario: Remove the last objekt
- **WHEN** "spares" holds only Lynn SCO #30 and the viewer removes it from its menu
- **THEN** the Has side shows its buttons with their names, and focus is on Add objekts

#### Scenario: The next objekt moves up a row
- **WHEN** the preview shows 6 thumbnails a row and the viewer removes the last thumbnail of the first row from its menu
- **THEN** focus is on the thumbnail that moved up into that row

#### Scenario: Cancel
- **WHEN** the viewer chooses Remove from list on Lynn SCO #12 and cancels
- **THEN** "spares" is unchanged and focus is on the thumbnail of Lynn SCO #12

#### Scenario: Remove in the sheet
- **WHEN** the viewer ticks 2 objekts in the All objekts sheet, chooses Remove 2 and confirms
- **THEN** both leave "spares", and focus is on the sheet's title

#### Scenario: Price from the phone row
- **WHEN** at 390 px the viewer ticks 2 objekts of "binary sale", chooses Set price from Change and saves
- **THEN** focus is on the Change button

### Requirement: All objekts sheet in the composer
The composer's All objekts sheet SHALL rise from the bottom at Add objekts' size: 88% of the viewport's height, and below `sm` all but its top 3rem. Its title SHALL read "All of {list}". Its description SHALL give the list's count. Add objekts' filter bar SHALL filter the list's objekts. Each card SHALL show its name and serial, in the list's order, and on a side that swaps the chip of its own ratio.

#### Scenario: Opens like Add objekts
- **WHEN** have list "spares" holds 30 objekts, Lynn SCO alone with its own ratio 2, and the viewer activates its "+8" at 1280 px
- **THEN** a sheet rises from the bottom as tall as Add objekts', titled "All of spares", saying "30 on this list", with the filter bar over a grid of all 30 objekts, each named with its serial, and "1:2" on Lynn SCO alone

#### Scenario: Filter
- **WHEN** the viewer searches "Lynn" in the sheet's filter bar
- **THEN** the grid shows only the Lynn objekts of "spares", and clearing the search shows all 30 again

#### Scenario: Nothing matches
- **WHEN** no objekt of "spares" matches the filters
- **THEN** the grid says "Nothing matches these filters"

#### Scenario: Emptied from the sheet
- **WHEN** the viewer ticks every objekt of "spares" in the sheet and removes them
- **THEN** the sheet stays open, says "Nothing on this list yet", and its Add objekts button still works

#### Scenario: Entries fail to load
- **WHEN** the list's objekts fail to load
- **THEN** the sheet shows the error with Retry in place of the grid

### Requirement: Add objekts from All objekts
The All objekts sheet SHALL offer Add objekts in its header, which SHALL replace the sheet with that list's Add objekts sheet, at the same size and without closing, and move focus to its title. Adding, Cancel or closing it SHALL close the sheet and return focus to the control that opened All objekts. Closing All objekts SHALL return focus to that control, or to the side's Add objekts when that control is no longer on the page.

#### Scenario: Add from the sheet
- **WHEN** the viewer opens "+8" on "spares", activates Add objekts, ticks Lynn SCO #40 and adds it
- **THEN** the Add objekts sheet replaced All objekts without closing, "spares" holds 31 objekts, the sheet closes, and focus is on the "+9" tile

#### Scenario: The opener is gone
- **WHEN** "spares" holds 23 objekts, the viewer opens "+1", ticks 2, removes them and closes the sheet
- **THEN** the "+N" tile is gone, and focus is on the Has side's Add objekts tile

### Requirement: Ticked column in All objekts
From the `md` width, a 16rem column beside the grid SHALL hold Add objekts' Ticked tray, with Tick all beside Clear. Under the tray it SHALL offer Set ratio on a side that swaps, Set count on Wants, Set price on a sale list with a currency, Add to another list, and Remove with the count, in that order. Each SHALL be disabled while nothing is ticked, act on every ticked objekt, and open the list page's own dialog, applying to the list at once and keeping the composer's picks.

#### Scenario: Column on a sale side
- **WHEN** the viewer opens All objekts of sale list "binary sale" in MYR at 1280 px and ticks 3 objekts
- **THEN** the column shows "Ticked 3" with the three, then Set price, Add to another list and "Remove 3", and no Set ratio

#### Scenario: Nothing ticked
- **WHEN** the viewer opens All objekts and ticks nothing
- **THEN** Clear and every action in the column are disabled, and the tray says "Tap cards to tick them."

#### Scenario: Untick from the tray
- **WHEN** the viewer has ticked three objekts and removes one from the tray
- **THEN** the tray and Remove show two, that objekt is unticked in the grid, and focus is on the next ticked objekt's untick control

### Requirement: Tick all in All objekts
Tick all SHALL tick every objekt of the list. While a filter is on it SHALL read Tick shown and tick only the objekts the filter shows. Once all it would tick are ticked it SHALL read Untick all, or Untick shown, and untick them. It SHALL be disabled while the grid shows no objekt. Ticks SHALL survive a filter change: the tray keeps showing ticked objekts the filter hides, and the actions apply to them too.

#### Scenario: Tick shown
- **WHEN** "spares" holds 30 objekts, 4 of them Lynn, and the viewer filters to Lynn and activates Tick shown
- **THEN** those 4 are ticked, the button reads Untick shown, and the other 26 are not ticked

#### Scenario: Ticks survive the filter
- **WHEN** the viewer ticks 2 Lynn objekts, then changes the filter to SeoYeon and ticks 1
- **THEN** the tray shows all 3, and Remove reads "Remove 3"

### Requirement: All objekts on a phone
Below the `md` width, one row under the grid SHALL hold the ticked count, which opens the tray in a popover; a Change menu holding Set ratio, Set count, Set price and Add to another list as the side offers them; and Remove with the count, as the column's reads. Change and Remove SHALL be disabled while nothing is ticked. The row's controls SHALL keep their places as the count changes. The sheet's description SHALL be for screen readers only, as Add objekts' is.

#### Scenario: Phone
- **WHEN** at 390 px the viewer opens All objekts of have list "spares" and ticks 2 objekts
- **THEN** the row under the grid shows 2, Change and "Remove 2", and Change offers Set ratio and Add to another list

### Requirement: Accessible ticking in All objekts
Each card SHALL be one control named by its objekt and serial ("Lynn SCO #12"), read as pressed while ticked, and ticked by a tap, Enter or Space. A change in the ticked count SHALL be announced politely at every width. Disabled actions SHALL be left out of the tab order. From `md` the column SHALL follow the grid in tab order.

#### Scenario: Tick by keyboard
- **WHEN** a screen reader user moves to Lynn SCO #12 in the sheet and presses Space
- **THEN** it is read as "Lynn SCO #12", pressed, and "1 ticked" is announced

### Requirement: Owner actions on a post
On the viewer's own post, on Browse, For you and the person and post pages, the ⋯ menu SHALL offer Edit post and Take off Trade, each acting as in Your posts (see Edit and take off a post). Edit post SHALL return to the page it was chosen on. Bump SHALL stay a control of the person, not of a post, since one bump bumps every post: it shows in the Your posts row and the owner's person and post pages (see `web-trade-person-pages` Owner's view), never in a post's menu.

#### Scenario: Edit from Browse
- **WHEN** the viewer chooses Edit post in the ⋯ menu of their own post "spares" on `/trade`
- **THEN** the post composer opens on that post, and Post returns to `/trade`

#### Scenario: Take off from a post page
- **WHEN** the owner chooses Take off Trade in the ⋯ menu of their post on `/trade/@<their handle>/<spares slug>`
- **THEN** the post leaves Trade with the same Undo toast Your posts shows, and the page says the post is no longer on Trade

#### Scenario: No Bump in a post's menu
- **WHEN** the viewer opens the ⋯ menu of their own post
- **THEN** it offers no Bump

### Requirement: Make offer for one objekt of a post
An objekt opened from a have or sale strip of another person's post, or from that strip's "+N" sheet, SHALL show a line in the objekt view offering Make offer for this objekt (named as Buying words on an objekt of a sale post says) wherever that post's menu offers an enabled Make offer on this post. It opens the offer builder asking for that collection from that strip's list (see `web-trade-offers` Ask for one objekt of a post). A near match keeps its own line instead.

#### Scenario: From a have strip
- **WHEN** a signed-in user opens SeoYeon 204Z from the HAVE strip of rin.trades's post "doubles" and activates Make offer for this objekt
- **THEN** the objekt view closes and rin.trades's offer page opens addressed to "doubles", asking for SeoYeon 204Z from "doubles"

#### Scenario: From the sheet
- **WHEN** a signed-in user opens an objekt from the "+N" sheet of rin.trades's sale list "spares"
- **THEN** the objekt view offers "Buy for {price}" or "Name your price", asking from "spares"

#### Scenario: Want strip
- **WHEN** a user opens an objekt from the WANT strip of another person's post
- **THEN** the objekt view shows no Make offer for this objekt

#### Scenario: Own post, closed or no profile
- **WHEN** the objekt comes from the viewer's own post, from a row that shows "Not taking messages", or from a post of a person with no linked Cosmo profile
- **THEN** the objekt view shows no Make offer for this objekt

#### Scenario: Near match
- **WHEN** the objekt is a near match on that strip
- **THEN** the objekt view shows the near match's line with its own Make offer with it, and no second line

#### Scenario: Signed out
- **WHEN** a signed-out visitor activates Make offer for this objekt
- **THEN** they are asked to sign in, as the row's Make offer asks, and no builder opens

### Requirement: Sides without lists
A side SHALL hold objekts and rules of its own, in a list made for that post alone that no list page or list menu shows (see `web-lists` A post's own lists), unless it follows a list. Its first Add objekts, Copy from a list… or Add rule SHALL make it; until then the side offers those and Follow a list…, and holds nothing. A kind or "Also open to swaps" change that drops a side holding objekts or rules SHALL ask first; on a post not yet posted they are deleted at once.

#### Scenario: First add makes the side
- **WHEN** the viewer picks Swap on New post and adds Lynn SCO #12 to Has
- **THEN** Has holds Lynn SCO #12, and no new list shows on `/list` or in the My lists menu

#### Scenario: Kind change drops a filled side
- **WHEN** the viewer has added three objekts to Has and switches to Buy
- **THEN** the composer asks to remove Has and its 3 objekts; Remove deletes them and shows Buy, and Cancel keeps Swap

#### Scenario: Kind change with an empty side
- **WHEN** the viewer picks Swap, adds nothing and switches to Sell
- **THEN** the composer shows Sell without asking

#### Scenario: Kind change drops a followed side
- **WHEN** Has follows "spares" and the viewer switches to Buy
- **THEN** the composer shows Buy without asking, and "spares" is unchanged

### Requirement: Side settings in the composer
Each side SHALL show its settings beside the kind, under its name in the preview: Has and Selling their Cosmo profile (a choice only with several, default first, fixed once started) and Hide serials; Selling also its currency, needed before the side starts and filled in from the start with the one of the viewer's newest sale list, else the one chosen in Settings; Wants "Remove objekts I get in a trade", on at first. A side's setting SHALL save at once once the side is started. With no linked Cosmo profile, Has and Selling SHALL show none, nor a heading unless it follows a list.

#### Scenario: Two profiles
- **WHEN** the viewer with Cosmo profiles "rin" and "lynn" picks Swap, chooses "lynn" for Has and opens Add objekts
- **THEN** the sheet offers what "lynn" holds, and once something is added the profile shows as "lynn" with no choice

#### Scenario: Also open to swaps is the post's
- **WHEN** the viewer ticks "Also open to swaps" on Edit post and leaves without saving
- **THEN** the post stays Sell only

#### Scenario: Currency filled in
- **WHEN** a viewer whose newest sale list is in MYR picks Sell
- **THEN** the currency reads MYR as a typed value, and Add objekts on Selling is enabled

#### Scenario: No sale list yet
- **WHEN** a viewer with no sale list, who chose EUR in Settings, picks Sell
- **THEN** the currency reads EUR, and they can type another

#### Scenario: Currency first
- **WHEN** the viewer picks Sell and empties the currency
- **THEN** Add objekts and Copy from a list… on Selling are disabled, saying to enter a currency first

#### Scenario: Hide serials on a filled side
- **WHEN** Has holds objekts and the viewer ticks Hide serials
- **THEN** the setting is saved at once, and the post shows Has's copies as counts once posted

#### Scenario: No Cosmo profile
- **WHEN** a viewer with no linked Cosmo profile picks Sell
- **THEN** nothing is headed Sale beside the kind, and the preview's Sale side has Add objekts disabled with "Link a Cosmo profile first.", a link to linking one, said nowhere else

### Requirement: Description in the composer
The composer SHALL offer an optional description while the post's lead side (Selling, else Has, else Wants) is its own, saved with Post or Save, never at once, and shown under the post's sides on Trade. While the lead side follows a list, the composer SHALL say in the field's place which list the description comes from, with Edit list beside it (see Edit list beside the description note).

#### Scenario: Post with a description
- **WHEN** the viewer writes "cc366 only, no damaged copies" and posts
- **THEN** the post shows that text under its sides on Trade

#### Scenario: Edit keeps it
- **WHEN** the viewer opens Edit post on that post
- **THEN** the description field holds the text, and saving without touching it keeps it

#### Scenario: A new lead keeps it
- **WHEN** the viewer switches a Swap post with a description to Buy and saves without touching the description
- **THEN** the post still shows the description

#### Scenario: Post again shows it
- **WHEN** the viewer chooses Post again on a post taken off Trade
- **THEN** the description field holds the post's description

#### Scenario: Leave without posting
- **WHEN** the viewer changes the description of a posted post and leaves without saving
- **THEN** the post keeps its old description

#### Scenario: The lead side follows a list
- **WHEN** Has follows "spares" on a new Swap post and Wants is its own
- **THEN** no description field shows, and a note says the description comes from "spares", with Edit list beside it

### Requirement: Copy from a list into a side
Copy from a list… on a side SHALL open a dialog offering the viewer's own lists of every type, each with its type, lists in a post included. Picking one SHALL say how many objekts or collections and how many rules Copy will add, how many it leaves out and how many are already there, before Copy; each count that is 0 SHALL be left out, and when nothing would be added it SHALL say so. The message after Copy SHALL count the same way. Copy SHALL add them to the side, skipping what the side already holds and keeping its settings. On Wants, a collection that a source not bound to a profile holds several times SHALL come along with that want count, up to 20 (see `web-lists` Want count), and a collection already there SHALL keep its own. Prices SHALL carry only from a sale list to Selling, ratios only between lists of one type, and rules only from a want list to Wants.

#### Scenario: Fill Has from a have list
- **WHEN** the viewer opens Copy from a list… on Has, picks have list "spares" holding 12 copies bound to the same profile, and copies
- **THEN** Has holds the 12 copies, "spares" is unchanged, and the dialog had said 12 would be added

#### Scenario: Copying twice
- **WHEN** the viewer copies want list "binary hunt", which holds a rule, into Wants twice
- **THEN** Wants holds the rule once, the second time the dialog said nothing would be added, and it never offered Wants' own list as the source

#### Scenario: What the side already holds
- **WHEN** Wants holds Lynn SCO and the viewer copies want list "binary hunt", which holds Lynn SCO and SeoYeon 204Z
- **THEN** the dialog says 1 will be added, and Wants holds Lynn SCO with the count it had and SeoYeon 204Z once

#### Scenario: Rules come along
- **WHEN** the viewer copies want list "binary hunt", which holds the rule CC366, into Wants
- **THEN** Wants holds the CC366 rule and its collections

#### Scenario: Past the rule limit
- **WHEN** Wants holds 15 rules and the source holds 6
- **THEN** Copy is refused with the rule limit's message, and Wants is unchanged

#### Scenario: Not held by the side's profile
- **WHEN** the viewer copies have list "lynn spares", bound to "lynn", into a Has side on "rin"
- **THEN** the dialog counts what "rin" holds of it as added and the rest as left out, and Copy adds only what "rin" holds

#### Scenario: No lists
- **WHEN** a viewer who owns no list opens a side
- **THEN** it offers no Copy from a list…

#### Scenario: Want counts come along
- **WHEN** want list "binary hunt" wants Kim Lip 201A 3 times and the viewer copies it into a Wants side without Kim Lip 201A
- **THEN** Wants wants Kim Lip 201A 3 times

#### Scenario: A list of rules only
- **WHEN** the viewer picks want list "jinsoul", which holds one rule covering 317 objekts and nothing added by hand, for an empty Wants
- **THEN** the dialog reads "Adds 1 rule", with no other count, and after Copy Wants holds the rule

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

### Requirement: Labels on Trade posts
Every post on Trade SHALL show, after its tags, its name when it has one, then its label in monospace, muted (see Names on Trade posts). A side held by one of its owner's lists SHALL keep that list's name beside its role, linking to the list page. A side of the post's own SHALL show its role alone and link to no list page; its All of a list sheet and the menu's Show all item SHALL name the role, and the sheet the post's name and label.

#### Scenario: An existing post
- **WHEN** a visitor sees rin.trades's Swap post `#P-003` holding have list "spares" and want list "wants"
- **THEN** it reads WTT, `#P-003`, then HAVE · spares and WANT · wants, each name linking to its list page

#### Scenario: A post made without lists
- **WHEN** a visitor sees rin.trades's Swap post `#P-007`, made in the composer
- **THEN** it reads WTT, `#P-007`, then HAVE and WANT with their counts, and no strip label links to a list page

#### Scenario: Show all on a post made without lists
- **WHEN** the visitor opens that post's ⋯ menu and chooses Show all for Have
- **THEN** the item reads "Show all: Have", and the sheet is titled with Have and `#P-007`

#### Scenario: A named post
- **WHEN** a visitor sees rin.trades's Swap post `#P-022`, made in the composer and named "Spare SeoYeons"
- **THEN** it reads WTT, "Spare SeoYeons", then `#P-022` muted, and Show all for Have opens a sheet titled Have · Spare SeoYeons `#P-022`

#### Scenario: A named post that follows a list
- **WHEN** a visitor sees rin.trades's Swap post `#P-003`, named "Old binary", whose Has follows "spares" and whose Wants is its own
- **THEN** it reads WTT, "Old binary", `#P-003`, then HAVE · spares linking to its list page, and WANT with its count

### Requirement: Not on Trade in Your posts
Your posts SHALL list under Not on Trade each post not yet posted, as Not posted yet with how much each of its own sides holds, and each post with every side off Trade, by its name and label, whatever its sides hold. A followed side SHALL read Follows and the list's name. Each SHALL offer Continue, or Post again, which opens the composer on its kind and sides, and Delete post. Nothing SHALL delete them on its own.

#### Scenario: A post not yet posted
- **WHEN** the viewer added 3 objekts to Has on New post and left without posting
- **THEN** Your posts lists, under Not on Trade, "Not posted yet" with Has 3, Continue and Delete post

#### Scenario: Continue
- **WHEN** the viewer chooses Continue on it
- **THEN** the composer opens on Swap with Has holding the 3 objekts

#### Scenario: Taken off Trade
- **WHEN** the viewer takes `#P-007`, made in the composer, off Trade
- **THEN** Your posts lists `#P-007` under Not on Trade with Post again and Delete post

#### Scenario: Only posts not yet posted
- **WHEN** the viewer has no post on Trade and one post not yet posted
- **THEN** the row says they have no posts on Trade, offers New post, and lists the one under Not on Trade

#### Scenario: A post that follows lists, taken off
- **WHEN** the viewer takes Swap post `#P-003`, which follows "spares" and "binary hunt", off Trade
- **THEN** Not on Trade lists `#P-003` with Follows spares and Follows binary hunt, Post again and Delete post

#### Scenario: Post again on a post that follows a list
- **WHEN** the viewer chooses Post again on that post and posts
- **THEN** the composer opened on Swap with both sides following their lists, and `#P-003` is back on Trade

### Requirement: Delete post
Edit post, and Your posts' menu and Not on Trade items, SHALL offer Delete post on every post, posted or not. It SHALL ask first, saying what goes and what stays, then delete the post: it leaves Trade, Market, matching and Your posts, its label is not used again, its own sides' objekts and rules are deleted, and each list it follows stays the viewer's, off Trade and no longer paired by the post.

#### Scenario: Delete from Edit post
- **WHEN** the viewer opens Edit post on `#P-007`, chooses Delete post and confirms
- **THEN** `#P-007` leaves Trade and Your posts, and the viewer is back where they came from

#### Scenario: Delete a post not yet posted
- **WHEN** the viewer chooses Delete post on a post under Not on Trade and confirms
- **THEN** it leaves Your posts, and its objekts and rules are gone

#### Scenario: An existing post
- **WHEN** the viewer deletes their Swap post `#P-003`, which follows "spares" and "binary hunt"
- **THEN** `#P-003` leaves Trade and Your posts, and "spares" and "binary hunt" stay on `/list` with their objekts, no longer paired

#### Scenario: A post with a followed side and its own
- **WHEN** the viewer deletes Swap post `#P-009`, whose Has follows "spares" and whose Wants is its own with a rule
- **THEN** the dialog says the post's own objekts and rules are deleted and "spares" stays; after it, Wants and its rule are gone and "spares" is off Trade on `/list`

#### Scenario: The label after a delete
- **WHEN** the viewer deletes `#P-003`, then follows "spares" in a new post and posts
- **THEN** the new post takes the viewer's next label, not `#P-003`

### Requirement: Add objekts leaves out what can't be transferred
On a have or sale side, Add objekts SHALL show Not transferable on a copy that can't be transferred, on its tile when the tile stands for it alone and on its row in the serial dialog, and SHALL not let it be ticked. A tile for several copies SHALL count such copies on a line of their own. The side SHALL not take such a copy whatever is sent (see `web-lists` Bound lists take transferable copies only).

#### Scenario: A gridded copy in the grid
- **WHEN** the viewer opens Add objekts on have side "spares", bound to "rin", which holds SeoYeon 204Z #7 that can't be transferred and no other SeoYeon 204Z
- **THEN** the SeoYeon 204Z tile reads "#7" and Not transferable, and activating it ticks nothing and leaves Add as it was

#### Scenario: Want side
- **WHEN** the viewer opens Add objekts on a want side
- **THEN** no collection has a Not transferable mark, and every one not yet on the list can be ticked

#### Scenario: A gridded copy among several
- **WHEN** "rin" holds SeoYeon 204Z #7, which can't be transferred, and #31 and #90
- **THEN** the tile reads "Choose from 2 serials" and "1 not transferable", and in its serial dialog the row for #7 reads Not transferable and can't be checked

### Requirement: Remove what can't be transferred, in the preview
Under a have or sale side holding objekts that can't be transferred, the preview SHALL offer Remove, whose accessible name is "Remove 3 that can't be transferred" with their count. It SHALL open the remove confirmation for exactly those entries and remove only them; entries left out only because the profile no longer owns them SHALL stay; they have their own Remove (see Remove what is no longer owned, in the preview). Closing the confirmation without removing SHALL return focus to Remove.

#### Scenario: A post's own have side
- **WHEN** the Has of the viewer's post `#P-007`, a post-only list, holds 12 objekts of which 3 can't be transferred, and the viewer activates Remove beside "3 not transferable, so they won't show on Trade." and confirms
- **THEN** those 3 leave the side, the other 9 stay, and the note under the side no longer counts them

#### Scenario: Cancel
- **WHEN** the viewer cancels the confirmation, by Cancel or Escape
- **THEN** focus is on Remove

#### Scenario: Only objekts no longer owned
- **WHEN** a side's left-out objekts are all ones the viewer's linked profiles no longer own, and every other one can be transferred
- **THEN** one line says how many are no longer the viewer's, with the Remove for those alone

### Requirement: Edit post Save

On Edit post, Save SHALL stay disabled while the post has nothing to store. Touching the name or the description SHALL enable it, even when the old text is typed back. The kind, the options, the lists and Open to other offers SHALL enable it only while they differ from the stored post. A side started for the post SHALL enable it. Objekts, rules, ratios and side settings added to a list the post already has are saved at once and SHALL NOT enable it. A new post is not held back by this rule.

#### Scenario: Edit post opened and not touched

- **WHEN** the owner opens Edit post and changes nothing
- **THEN** Save is disabled

#### Scenario: Name typed back

- **WHEN** the owner renames the post and then types the old name back
- **THEN** Save stays enabled

#### Scenario: Option put back

- **WHEN** the owner turns on "I'd also pay" and then turns it off again, with nothing else changed
- **THEN** Save is disabled again

#### Scenario: Side started

- **WHEN** the owner starts a Has side on a Buy post
- **THEN** Save is enabled and stores the side

#### Scenario: Objekt added to a list of the post

- **WHEN** the owner adds an objekt to a list the post already has and changes nothing else
- **THEN** the objekt is saved at once and Save stays disabled

### Requirement: Post name
The composer SHALL offer an optional name for every post, new or edited, posts made before posts could be made without lists included, saved with Post or Save, never at once. A name SHALL be one line of at most 60 characters; spaces at its ends are dropped, and an empty field saves no name. Clearing the field and saving SHALL remove the name. Names need not be unique, and every viewer sees them.

#### Scenario: Name a new post
- **WHEN** the viewer types "Spare SeoYeons" as the name of a new Swap post and posts
- **THEN** the post reads "Spare SeoYeons" beside its label on Trade and in Your posts

#### Scenario: Too long
- **WHEN** the viewer types a 61st character into the name
- **THEN** the field holds 60 characters and says names hold up to 60

#### Scenario: One line
- **WHEN** the viewer pastes "Spare\nSeoYeons" into the name
- **THEN** the field holds "Spare SeoYeons"

#### Scenario: Clear a name
- **WHEN** the viewer empties the name on Edit post of "Spare SeoYeons" `#P-022` and saves
- **THEN** the post reads `#P-022` alone

#### Scenario: Post again keeps it
- **WHEN** the viewer chooses Post again on "Spare SeoYeons" `#P-022`, taken off Trade
- **THEN** the name field holds "Spare SeoYeons", and posting keeps it

#### Scenario: Two posts with one name
- **WHEN** the viewer names two posts "Spares"
- **THEN** both save, and they read "Spares" `#P-004` and "Spares" `#P-009`

### Requirement: Names on Trade posts
Wherever a post's label shows, the post's name SHALL show with it when the post has one, before the label: post blocks on Browse, For you and the person and post pages, Your posts and its Not on Trade items, the post's ⋯ menu's accessible name, the sheet of a side of the post's own, the composer's reasons naming another post, and chat post cards (see `web-chat`). In Offer on's choices in the offer builder the name SHALL follow the label, and Offer on when closed SHALL show the name alone. A post without a name SHALL show its label alone, as before. Where a post is named through its lead list's name, the label SHALL stay.

#### Scenario: Menu name
- **WHEN** a screen reader user reaches the ⋯ menu of "Spare SeoYeons" `#P-022`
- **THEN** it is announced as more actions for the post "Spare SeoYeons" `#P-022`

#### Scenario: Unnamed post
- **WHEN** a visitor sees rin.trades's unnamed post `#P-007`
- **THEN** it reads its tags and `#P-007`, as before

#### Scenario: Offer on keeps the label
- **WHEN** kaede.k makes an offer on "Spare SeoYeons" `#P-022`, made in the composer
- **THEN** its choice in Offer on's menu reads `#P-022` Spare SeoYeons, and Offer on when closed reads "Spare SeoYeons"

### Requirement: Follow a list in the composer
Each side SHALL offer Follow a list… while the viewer has a list of that side's type (have for Has, sale for Selling, want for Wants). It SHALL list those lists; one that cannot go on Trade, or is on Trade in another post with itself or its pair, SHALL stay listed, disabled with its reason. A followed side SHALL be the list: it shows the list's name and what it holds, and what the viewer adds to or removes from the list shows on the post at once.

#### Scenario: Follow a have list
- **WHEN** the viewer picks Swap on New post, chooses Follow a list… on Has and picks have list "spares", bound to a Cosmo profile
- **THEN** Has reads Follows spares with its objekts, and after Post the post's Has side is "spares"

#### Scenario: The list changes later
- **WHEN** the viewer adds SeoYeon 204Z to "spares" on its list page after posting
- **THEN** the post's Has side shows SeoYeon 204Z on the next load, with no edit of the post

#### Scenario: Adding from the composer
- **WHEN** Has follows "spares" and the viewer adds Lynn SCO #12 through Has's Add objekts
- **THEN** "spares" holds Lynn SCO #12 on its list page too

#### Scenario: Unbound list
- **WHEN** the viewer opens Follow a list… on Has and owns have list "loose", filed under no Cosmo profile
- **THEN** "loose" is listed disabled, saying a have list needs a Cosmo profile to go on Trade

#### Scenario: Only lists of the side's type
- **WHEN** the viewer opens Follow a list… on Wants
- **THEN** only their want lists are listed, and none of the lists their posts made for themselves

#### Scenario: No list to follow
- **WHEN** the viewer owns no want list
- **THEN** Wants offers no Follow a list…

#### Scenario: Follow in place of an own side
- **WHEN** Has holds 3 objekts of its own on New post and the viewer follows "spares" on Has
- **THEN** the composer asks to remove Has and its 3 objekts first; Remove deletes them and Has follows "spares", and Cancel keeps Has as it was

#### Scenario: Two composer tabs follow one list
- **WHEN** the viewer follows "spares" on Has in two New post tabs and adds a rule to Wants in each
- **THEN** each tab's Wants holds only its own rule

### Requirement: Switching a side
A followed side SHALL offer Stop following, which asks first: Keep a copy makes the side the post's own, holding a copy of what the list holds then, rules included for a want list; Start empty leaves the side empty. The list SHALL stay as it is either way, and on Edit post it SHALL leave the post at Save. Following another list SHALL replace the followed one.

#### Scenario: Keep a copy
- **WHEN** Has follows "spares", holding 12 copies, and the viewer chooses Stop following, then Keep a copy
- **THEN** Has holds the 12 copies as its own, and "spares" is unchanged

#### Scenario: Start empty
- **WHEN** the viewer chooses Stop following, then Start empty
- **THEN** Has is empty, offering Add objekts, Copy from a list… and Follow a list…

#### Scenario: Stop following on Edit post
- **WHEN** the viewer edits Swap post `#P-003`, stops following "spares" on Has with Keep a copy, and saves
- **THEN** `#P-003`'s Has is its own copy, and "spares" is off Trade on `/list`

#### Scenario: Follow another list
- **WHEN** the viewer edits Swap post `#P-003`, whose Has follows "spares", follows "spares 2" on Has and saves
- **THEN** Has is "spares 2", and "spares" is off Trade and no longer paired

### Requirement: A followed list's earlier post
When a list the viewer follows was in a post now off Trade, Follow a list… SHALL say so, naming that post, and posting SHALL bring that post back: its label, its name and whatever it held on its other side unless the composer replaces it. A deleted post SHALL never come back.

#### Scenario: Brought back
- **WHEN** the viewer took Buy post "Store run" `#P-004`, following "store hunt", off Trade, then follows "store hunt" on Wants in a new Buy post
- **THEN** the dialog says "store hunt" was the post "Store run" `#P-004` and posting brings it back, and after Post `#P-004` "Store run" is on Trade

### Requirement: Not on Trade says what it stops
Under its heading, Your posts' Not on Trade section SHALL say that its posts don't show on Trade and that what a post holds itself sends the viewer no match alerts (see `web-notifications` Alerts leave out a post's lists off Trade). When any of its items follows a list, the line SHALL instead say that objekts and rules added to a post itself send no match alerts and that a list a post follows still does.

#### Scenario: Posts made in the composer
- **WHEN** the viewer has `#P-017`, taken off Trade, and a post not yet posted, both made in the composer
- **THEN** under Not on Trade it reads "These posts don't show on Trade or send you match alerts."

#### Scenario: A post that follows a list
- **WHEN** the viewer has taken off Trade `#P-003`, which follows "spares" and "binary hunt"
- **THEN** under Not on Trade it reads "These posts don't show on Trade. Objekts and rules added to a post itself don't send you match alerts; a list a post follows still does."

#### Scenario: Nothing under Not on Trade
- **WHEN** every post of the viewer's is on Trade and none is waiting to be posted
- **THEN** no Not on Trade section and no such line shows

### Requirement: Copies stacked in Add objekts
On a have or sale side, Add objekts SHALL show one tile per collection, standing for every copy of it the sheet shows, and a page SHALL end where a collection ends, so no collection's copies are split across pages. A tile standing for exactly one copy SHALL show its serial and tick or untick that copy at once. A tile standing for more than one SHALL open the serial dialog over the sheet (see Serial dialog in Add objekts).

#### Scenario: Several copies
- **WHEN** have list "spares" is bound to "rin", which holds SeoYeon 204Z #537, #612, #812, #904 and #1200, none on "spares", and the viewer opens Add objekts on it
- **THEN** SeoYeon 204Z is one tile reading "Choose from 5 serials", and choosing it opens its serial dialog

#### Scenario: One copy
- **WHEN** "rin" holds HyeRin 301Z #1203 and no other HyeRin 301Z, and the viewer chooses its tile
- **THEN** the tile reads "#1203", #1203 is ticked with a check on the card, and choosing the tile again unticks it

#### Scenario: A large collection is never split
- **WHEN** "rin" holds 150 copies of HeeJin 101Z and one copy each of 120 other collections
- **THEN** HeeJin 101Z's tile reads "Choose from 150 serials" as soon as it shows, and loading more never adds copies to it

### Requirement: What a stacked tile reads in Add objekts
A tile standing for several copies SHALL read "Choose from {count} serials", counting copies that can be added, then "{picked} of {count} picked", or "All {count} picked", plus "{count} on this list" and "{count} not transferable" for the rest. A tile with nothing to add SHALL read "On this list" or "Not transferable" when all its copies share that reason, else both counts, stay focusable, and do nothing when chosen.

#### Scenario: Some copies ticked
- **WHEN** the viewer picks #537 and #812 of the five SeoYeon 204Z in its serial dialog
- **THEN** the tile reads "2 of 5 picked", and after the viewer picks the other three it reads "All 5 picked"

#### Scenario: Nothing left to add
- **WHEN** "rin" holds Kaede 301Z #9, #40 and #77, and all three are on "spares"
- **THEN** the Kaede 301Z tile reads "On this list", and choosing it opens nothing and leaves Add as it was

### Requirement: Serial dialog in Add objekts
The serial dialog SHALL be a modal over the sheet, titled with the collection, its artist and season under it. It SHALL list each copy of that collection the sheet shows as a checkbox row in ascending serial order, with its serial and any "On this list" or "Not transferable" mark, such a row unable to be checked. It SHALL open with the sheet's ticks of those copies checked and focus on the first row that can be checked. It SHALL take no ratio or price and set no limit.

#### Scenario: Opening
- **WHEN** the viewer chooses the SeoYeon 204Z tile, whose five copies "rin" holds
- **THEN** the dialog is titled "SeoYeon 204Z", reads "tripleS · Binary01", lists #537 to #1200 in ascending order, and focus is on the first row

#### Scenario: Reopening
- **WHEN** the viewer has ticked SeoYeon 204Z #537 and #904 and chooses its tile again
- **THEN** the dialog opens with #537 and #904 checked

### Requirement: Select all and Clear in Add objekts
The serial dialog SHALL offer "Select all", which checks every row that can be checked and is disabled once each is, and "Clear", which unchecks every row and is disabled while none is checked.

#### Scenario: Select all
- **WHEN** #537 of the five SeoYeon 204Z is on "spares" and the viewer chooses "Select all"
- **THEN** the other four rows are checked, #537 stays unchecked reading "On this list", and "Select all" is disabled

#### Scenario: Clear
- **WHEN** the dialog has two rows checked and the viewer chooses "Clear"
- **THEN** nothing is checked and "Clear" is disabled

### Requirement: Confirming or leaving the serial dialog in Add objekts
The serial dialog's footer SHALL read "{picked} of {count} picked", with Cancel and a confirm button reading "Pick 1 copy" or "Pick {count} copies"; with nothing checked, "Remove all" when the collection had ticks, else a disabled "Pick copies". Confirming SHALL set the sheet's ticks of those copies, close the dialog and put focus on its tile; leaving any other way SHALL drop what changed in the dialog. Escape SHALL close only the dialog. Enter SHALL never confirm: Space checks a row.

#### Scenario: Confirm
- **WHEN** the viewer checks #537 and #812 and chooses "Pick 2 copies"
- **THEN** the dialog closes, focus is on the SeoYeon 204Z tile, which reads "2 of 5 picked", and the tray and Add count the two

#### Scenario: Remove all
- **WHEN** the viewer opens the dialog with #537 and #812 ticked, unchecks both, and chooses "Remove all"
- **THEN** SeoYeon 204Z has no ticks, and its tile reads "Choose from 5 serials"

#### Scenario: Dismissed
- **WHEN** the viewer checks #904 and then presses Escape, chooses Cancel or Close, or clicks outside the dialog
- **THEN** the dialog closes without #904, the sheet stays open, and focus is on the tile that opened it

#### Scenario: Escape with the dialog open
- **WHEN** the serial dialog is open over the sheet and the viewer presses Escape once
- **THEN** only the dialog closes

### Requirement: Copies already on the list in Add objekts
On a have or sale side, a copy the list already holds SHALL read "On this list", on its tile when the tile stands for it alone and on its row in the serial dialog, and SHALL not be tickable, as the list stands when the sheet loads its holdings.

#### Scenario: One of several on the list
- **WHEN** "spares" holds SeoYeon 204Z #537, and "rin" holds #537 and #812
- **THEN** the tile reads "Choose from 1 serial" and "1 on this list", and in its serial dialog the row for #537 reads "On this list" and can't be checked

#### Scenario: A single copy on the list
- **WHEN** "spares" holds HyeRin 301Z #1203, the only HyeRin 301Z "rin" holds
- **THEN** the tile reads "#1203" and "On this list", and choosing it ticks nothing

### Requirement: Sort in Add objekts
On a have or sale side, Add objekts SHALL offer Sort, labelled "Sort by", reading "Newest received" (collections by their most recently received copy, newest first) until the viewer picks "Collection No." (ordered as `web-trade-offers` Collection number order). Changing Sort, the search or a filter SHALL show the first page again and keep every tick. A want side SHALL show no Sort.

#### Scenario: Collection No.
- **WHEN** "rin" holds HeeJin 110Z received today, JiWoo 207Z received yesterday and SeoYeon 101Z received last month, and the viewer picks "Collection No." in Add objekts on "spares"
- **THEN** the tiles read SeoYeon 101Z, HeeJin 110Z, JiWoo 207Z, where they read HeeJin 110Z, JiWoo 207Z, SeoYeon 101Z under "Newest received"

#### Scenario: Ticks survive Sort
- **WHEN** the viewer has ticked HyeRin 301Z #1203 and SeoYeon 204Z #537 and changes Sort
- **THEN** the sheet shows its first page in the new order, and both stay ticked and counted in the tray

#### Scenario: No Sort on a want side
- **WHEN** the viewer opens Add objekts on want list "binary hunt"
- **THEN** the filter bar has no Sort and no Hide not transferable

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

### Requirement: Open to other offers on a post
A post's Want SHALL hold the item "Open to other offers", which its owner keeps or removes, for every post kind, with or without a want list. The composer SHALL not let it be removed from a post that takes swaps while Wants holds nothing (see Open to other offers stays while a swap post wants nothing). With it the post is open: an offer on it MAY give any objekt. Without it the post is closed: gives SHALL be collections on its want list, and with no want list it takes only a top-up (see `web-trade-offers` Recipients who take only what they want). A save that does not send the item, as from an older tab, SHALL keep the stored state.

#### Scenario: Older tab
- **WHEN** a composer tab opened before the item existed saves an edit of a closed post
- **THEN** the post stays closed

### Requirement: Open to other offers in the composer
The composer's preview SHALL show the item on the post's Want, with Remove except as Open to other offers stays while a swap post wants nothing says; once it is removed, a line saying the post takes only what's on Want (with no want list, or Wants empty: no objekts in offers, only a top-up) and a button Add "Open to other offers". A post kind with no Wants side, Sell without "Also open to swaps", SHALL show a Want holding only the item. While the item shows with Remove, a line SHALL say what it does: that people can also offer objekts that aren't on Want, or, where the post has no Wants side or Wants is empty, that people can offer objekts, not only money. On a Buy post the poster pays, so with Wants empty or not the line SHALL say that people can also offer objekts that aren't on Want, and the removed item's line that the post takes only what's on Want; while Wants is still loading it SHALL be read as holding something. It is not a switch, and the settings column SHALL hold nothing about it.

#### Scenario: New post
- **WHEN** the viewer opens New post and picks Swap
- **THEN** Wants holds "Open to other offers" with no Remove, and a line says to add objekts to Wants to take only those, or to make a Sell post to take only money

#### Scenario: Removed
- **WHEN** the viewer adds objekts to Has and a rule to Wants on New post, removes "Open to other offers" and posts
- **THEN** offers on that post can give only collections the Wants side holds, and the viewer's other posts keep their own state

#### Scenario: Edit keeps it
- **WHEN** the viewer opens Edit post on that post
- **THEN** Wants shows the line that the post takes only what's on Want and Add "Open to other offers", and saving without touching it keeps the post closed

#### Scenario: Added back
- **WHEN** the viewer chooses Add "Open to other offers" on that post and saves
- **THEN** the post is open, and offers on it may give any objekt

#### Scenario: Sell without a Want
- **WHEN** the viewer picks Sell without "Also open to swaps" and removes "Open to other offers"
- **THEN** the preview's Want says the post will take no objekts in offers, only a top-up, and Post stays enabled

#### Scenario: What it does
- **WHEN** the viewer picks Swap and adds an objekt to Wants
- **THEN** under "Open to other offers" a line says people can also offer objekts that aren't on Want, and a screen reader reads it with the item

#### Scenario: What it does on a Sell post
- **WHEN** the viewer picks Sell without "Also open to swaps"
- **THEN** the line under the item says people can offer objekts, not only money

#### Scenario: A Buy post
- **WHEN** the viewer picks Buy and Wants is still empty
- **THEN** the line under the item says people can also offer objekts that aren't on Want, and after Remove the preview says the post will take only what's on Want

### Requirement: Saving the item from the composer
The item SHALL be saved with Post or Save, never at once, and sent only when the viewer changed it and the change still stands (see Open to other offers stays while a swap post wants nothing), so a save that leaves it alone keeps the stored state. New post, and Continue of a post not yet posted, SHALL start with the item; Edit post and Post again SHALL show the post's own state. A post not yet posted SHALL not keep a removed item. Removing or adding it counts as a change when leaving the composer.

#### Scenario: Left before posting
- **WHEN** the viewer adds objekts to Has and to Wants on New post, removes "Open to other offers" and leaves, confirming, then chooses Continue in Your posts
- **THEN** the composer opens with both sides holding their objekts and Wants holding "Open to other offers"

#### Scenario: Post again
- **WHEN** the viewer takes a closed post made in the composer off Trade and chooses Post again
- **THEN** Wants shows the line that the post takes only what's on Want, and posting without touching it keeps the post closed

#### Scenario: Swap to Buy
- **WHEN** the viewer switches a closed Swap post to Buy, removes Has and saves without touching the item
- **THEN** the Buy post keeps its label and is still closed

#### Scenario: Leaving after a change
- **WHEN** the viewer removes "Open to other offers" on Edit post and goes back without saving
- **THEN** the composer asks first, and leaving keeps the post open

### Requirement: Offer rule shown on a post
Every post SHALL say on its Want, to every viewer, signed out and its owner included, wherever the post block shows (Trade rows and the person and post pages; a chat post card is not the post block and shows nothing about it), which gives it takes: an open post shows the item "Open to other offers"; a closed post shows "Takes only what's on Want", or, with no want list, "Takes no objekts in offers, only a top-up". A post with no want list SHALL show its Want for this alone.

#### Scenario: Visitor sees the item
- **WHEN** a signed-out viewer opens rin.trades's post page for "doubles", which is open, with the want list "hunting"
- **THEN** the post's Want shows "Open to other offers" beside "hunting"

#### Scenario: Open with no want list
- **WHEN** rin.trades's "extras", posted alone, is open
- **THEN** the post shows a Want holding only "Open to other offers"

#### Scenario: Closed
- **WHEN** a signed-out viewer opens rin.trades's post page for "doubles", which is closed, with the want list "hunting"
- **THEN** the post reads "Takes only what's on Want" beside "hunting", and no "Open to other offers"

#### Scenario: Closed with no want list
- **WHEN** rin.trades's "extras", posted alone, is closed
- **THEN** the post reads "Takes no objekts in offers, only a top-up"

### Requirement: Offer rule in Your posts
Your posts SHALL give a closed post, on Trade or taken off it, its line ("Takes only what's on Want", or with no want list "Takes no objekts in offers, only a top-up") beside its other details, and SHALL say nothing for an open post or one not yet posted.

#### Scenario: Your posts
- **WHEN** rin.trades opens Your posts with `#P-004` closed and `#P-005` open on Trade, and `#P-002`, closed, taken off Trade
- **THEN** the rows of `#P-004` and `#P-002` read "Takes only what's on Want", and the row of `#P-005` says nothing about it

### Requirement: Offer rule carried over
When posts took the item, every post of a user who had "Only offers with what I want" on SHALL be closed, and every other post open, so no post takes or refuses a give it did not before.

#### Scenario: Setting carried to every post
- **WHEN** a user had Only offers with what I want on and has the posts "doubles" and "looking for"
- **THEN** after the change both posts are closed, and Edit post shows no "Open to other offers" on either

#### Scenario: Setting off carried
- **WHEN** a user had Only offers with what I want off
- **THEN** after the change every post of theirs is open

### Requirement: Offer rule through post writes
A post SHALL keep its state through Edit post, whatever lists it swaps or drops, and through Take off Trade and Post again. A split post, as by unpairing, SHALL leave both posts in its state. Posts merged by a save that does not send the item, as from a composer tab loaded before posts were made without lists, SHALL be closed if either was closed. Any other new post, such as one first posted from the composer without touching the item, or one from the list form, SHALL start open.

#### Scenario: Unpaired
- **WHEN** the owner unpairs "doubles" from "hunting" while that post is closed
- **THEN** the post led by "doubles" and the Buy post "hunting" are both closed

#### Scenario: Merged
- **WHEN** a composer tab loaded before posts were made without lists pairs "doubles", which is open, with the Buy post "hunting", which is closed
- **THEN** the merged post led by "doubles" is closed

#### Scenario: New list on Trade
- **WHEN** the owner creates a have list with Show on Trade from the list form
- **THEN** its post is open

#### Scenario: A post first posted
- **WHEN** a user who had Only offers with what I want on posts a new post from the composer without touching "Open to other offers"
- **THEN** the post is open, and their older posts stay closed

### Requirement: Buying words on an objekt of a sale post
On an objekt opened from a sale strip or its "+N" sheet, the button for Make offer for this objekt SHALL say what it starts. Opened from the sheet, it SHALL read "Buy for {price}", in the list's currency, when the sheet shows one price above 0 and no copy is QYOP, else "Name your price", also on a sale list with no currency. Opened from a strip's tile, where no price is known, it SHALL read "Offer to buy".

#### Scenario: One price
- **WHEN** a signed-in user opens SeoYeon 204Z, shown at $6.00, from the "+N" sheet of rin.trades's sale list "spares"
- **THEN** the button reads "Buy for $6.00", and the offer page opens with $6.00 in "You pay"

#### Scenario: No single price
- **WHEN** the sheet shows the objekt as QYOP, "No price", "$0.00" or "$5.00–$8.00"
- **THEN** the button reads "Name your price"

#### Scenario: A list with no currency
- **WHEN** a user opens an objekt from the "+N" sheet of a sale list that has no currency
- **THEN** the button reads "Name your price"

#### Scenario: From a strip
- **WHEN** a user opens an objekt from the tile of a sale strip on Browse, where no price shows
- **THEN** the button reads "Offer to buy"

#### Scenario: Have post
- **WHEN** a user opens an objekt from a HAVE strip or its sheet
- **THEN** the button reads "Make offer for this objekt"

### Requirement: Make offer keeps its name on a row and a post
The row's Make offer and Make offer on this post SHALL keep their names on every post, sale posts included, since a row can cover several posts and a post holds several objekts. The offer page SHALL say what the offer is once it opens (see `web-trade-offers` Offer to buy title).

#### Scenario: A row with a sale post
- **WHEN** a user sees a row whose only post is rin.trades's sale list "spares"
- **THEN** the row reads "Make offer", and that post's menu reads "Make offer on this post"

### Requirement: Post again is an edit of that post
Post again SHALL treat the composer's changes as an edit of the post it was chosen on. Whatever kind, sides or lists the viewer posts, the post SHALL keep what Edit post keeps on a post on Trade: its number, its name, its description, its "Open to other offers" unless the viewer changes it, and who has hidden it.

#### Scenario: Change the kind, then post
- **WHEN** the viewer chooses Post again on Swap post `#P-007`, made in the composer, switches it to Buy, confirms removing Has and its objekts, and posts
- **THEN** `#P-007` is on Trade as a Buy post with its name and description, and Has is gone

#### Scenario: Stop following a list
- **WHEN** the viewer chooses Post again on `#P-003`, whose Has follows "spares" and whose Wants is its own, stops following "spares", keeps a copy, and posts
- **THEN** `#P-003` is on Trade with the copy as its Has, no second post is left under Not on Trade, and "spares" stays on `/list`, unpaired

#### Scenario: Someone hid the post
- **WHEN** a person who hid `#P-007` opens Trade after it was posted again as a Buy post
- **THEN** `#P-007` stays hidden for them

#### Scenario: Posted meanwhile in another tab
- **WHEN** `#P-007` went back on Trade in another tab while this composer was open, and the viewer posts
- **THEN** the changes apply to `#P-007`, and no second post is made

### Requirement: Post again changes nothing before Post
In a composer opened with Post again, a side the viewer removes SHALL be kept until Post, and no list SHALL be unpaired before it. Leaving the composer SHALL leave the post under Not on Trade as it was. On Post, a removed side SHALL leave the post as Edit and take off a post says. A post not yet posted, opened with Continue, SHALL keep the rule of Sides without lists.

#### Scenario: Change the kind, then leave
- **WHEN** the viewer chooses Post again on Swap post `#P-007`, made in the composer, switches it to Buy, confirms removing Has and its objekts, and leaves without posting
- **THEN** Not on Trade lists `#P-007` with Has and its objekts, its name and its description

### Requirement: Name of a rule on a post
A rule's name on a post SHALL be "Any" and the first of these it has: its members joined with "or"; its collection's short name; its season, class and editions; its artist. The line under it SHALL hold, joined with " · " and leaving out what the name says or the rule leaves open: the artist; season, class and editions; how many objekts the rule wants now, whatever the feed's filters; and "Prio" with its prio members.

#### Scenario: Members
- **WHEN** a rule wants SoHyun and Xinyu of tripleS, any season, any class, and takes 963 objekts
- **THEN** its tile reads "Any SoHyun or Xinyu" and "tripleS · 963 objekts"

#### Scenario: Members of one set
- **WHEN** a rule wants SeoYeon in Cream02 First, and takes 20 objekts, of which the viewer has 3
- **THEN** its tile reads "Any SeoYeon" and "tripleS · Cream02 FCO · 3 you have"

#### Scenario: Any member of a set
- **WHEN** a rule wants Cream02 First, 3rd edition, any member, and takes 96 objekts
- **THEN** its tile reads "Any Cream02 FCO 3rd" and "tripleS · 96 objekts"

#### Scenario: Prio
- **WHEN** a rule wants CC366 with prio Lynn, and takes 12 objekts
- **THEN** its tile reads "Any CC366" and "tripleS · 12 objekts · Prio Lynn"

#### Scenario: A whole artist
- **WHEN** a rule wants any tripleS objekt
- **THEN** its tile reads "Any tripleS", and the line under it holds the count without naming the artist again

#### Scenario: Filtered feed
- **WHEN** the viewer filters Browse to Special class, and 40 of the 963 objekts a rule wants are Special
- **THEN** its tile still reads "963 objekts"

### Requirement: Cards in a rule's stack
A rule's stack SHALL hold up to three different objekts the rule wants now, only ones the feed's filters keep. From front to back, each SHALL be chosen by, in order: a member not in the stack yet before one that is; an objekt the viewer has before one they don't; the last added to the list first. A rule that wants fewer than three SHALL show as many cards as it wants. Its cards SHALL not be controls, and a screen reader SHALL hear the tile's words only.

#### Scenario: Different members
- **WHEN** a rule wants every Cream02 First objekt, and the last three added are all SeoYeon's
- **THEN** its stack shows three different members

#### Scenario: Two members
- **WHEN** a rule wants SoHyun and Xinyu, and the viewer has SoHyun objekts only
- **THEN** a SoHyun the viewer has is in front, a Xinyu is behind it, and the third is another SoHyun the viewer has

#### Scenario: The viewer's own first
- **WHEN** the viewer has one of the objekts a rule wants
- **THEN** that objekt is the front card, ringed, and the cards behind it are others the rule wants

#### Scenario: Filtered feed
- **WHEN** the viewer filters Browse to Special class
- **THEN** the stack of a rule that wants every class shows Special objekts only

#### Scenario: One objekt left
- **WHEN** a rule skips what its owner has, and wants one objekt now
- **THEN** its stack is that one card, and its line reads "tripleS · 1 objekt"

### Requirement: Rule stacks in the composer
The composer's preview SHALL show each rule of its Wants side with the stack, name and line Trade gives it to a visitor, beside the rule's menu and ratio. It MAY pick other cards than Trade does. A rule that wants nothing now SHALL show one empty card and "0 objekts".

#### Scenario: Preview of a rule
- **WHEN** the viewer adds the rule CC366 with prio Lynn to Wants, and it wants 12 objekts
- **THEN** the preview shows a stack of three CC366 cards, "Any CC366" and "tripleS · 12 objekts · Prio Lynn", with the rule's menu beside it

#### Scenario: Ratio
- **WHEN** the viewer gives that rule the ratio 2 on a Swap post
- **THEN** "2:1" shows beside "Any CC366", in the preview and, once posted, on Trade

### Requirement: Swap chip on its post
The "You can swap N" chip SHALL sit on the post the mutual score comes from, after its tags, name and number, on Browse, For you and the person page. When the row doesn't show that post, because a filter leaves it out or "Show N more" holds it back, the chip SHALL sit beside the person's name instead. It SHALL show once on a row, and its number SHALL NOT change with the filters.

#### Scenario: Two posts
- **WHEN** rin.trades has a WTS post with 14 collections the viewer wants, and a WTT post through which the two can swap 2
- **THEN** the WTT post is first with "You can swap 2" on it, the WTS post is under it with no such chip, and nothing sits beside rin.trades's name

#### Scenario: The row acts on that post
- **WHEN** the viewer activates Message on that row
- **THEN** the conversation opens with a post card for the WTT post, the row's lead post

#### Scenario: Filtered out
- **WHEN** the viewer filters to a member only rin.trades's other WTT post holds
- **THEN** that post shows with no chip, and "You can swap 2" sits beside the name

#### Scenario: Message when the post is filtered out
- **WHEN** a filter leaves the post the two can swap through out of rin.trades's row, and the viewer activates Message on the row
- **THEN** the post card is for the first post the row shows, its lead post, though "You can swap 2" sits beside the name

#### Scenario: Make offer when the post is filtered out
- **WHEN** the viewer activates Make offer on that row
- **THEN** the offer opens with the matches of the swap "You can swap 2" counts, on the post they come from

#### Scenario: Another post's page
- **WHEN** the viewer opens the page of rin.trades's WTS post
- **THEN** "You can swap 2" sits beside the name, and once "Show 1 more" is chosen it sits on the WTT post only

#### Scenario: On a phone
- **WHEN** at 390 px that post has two tags, a name and a number
- **THEN** the chip wraps to the next line whole, and the page does not scroll sideways

### Requirement: A match count shows once
When a rule tile's "N you have" is the same number as the list's own count on its strip, the tile SHALL keep how many objekts the rule wants instead. Its front card SHALL still carry the match ring, and choosing it SHALL still list the viewer's objekts. In the "+N" sheet, whose counts leave rules out, the tile SHALL read "N you have".

#### Scenario: One rule takes them all
- **WHEN** a want list holds one rule that wants 2,711 objekts, and its strip reads "9 you have", all through that rule
- **THEN** the tile reads "2,711 objekts" with its front card ringed, choosing it lists the 9, and "9 you have" shows once on the post

#### Scenario: Two rules share them
- **WHEN** a strip reads "9 you have", 7 through one rule and 2 through another
- **THEN** the tiles read "7 you have" and "2 you have"

### Requirement: Total of a list with rules
On a strip that shows its count chip and reads "of N", N SHALL count each collection once, whether it was added by hand, a rule wants it, or both.

#### Scenario: A rule and one objekt
- **WHEN** a want list holds one objekt added by hand and a rule that wants 2,711 others, and For you reads "9 you have" on it
- **THEN** the strip reads "of 2,712", not "of 1"

#### Scenario: A rule that covers the objekt
- **WHEN** the rule also wants the objekt added by hand, and 2,711 in all
- **THEN** the strip reads "of 2,711"

#### Scenario: No rules
- **WHEN** a have list holds 77 collections, one of which the viewer wants
- **THEN** its strip still reads "of 77"

### Requirement: Labels in normal case
On Trade, a post's side labels, the section headings and the matching help's headings SHALL be written in normal case with normal letter spacing: "Have", "Want", "Sale", "Can swap", "One way". Where this spec writes HAVE, WANT or SALE, it names such a label and not its letters.

#### Scenario: A post's sides
- **WHEN** a post on Browse shows 4 objekts on its have side and none that match on its want side
- **THEN** the labels read "Have 4" and "Want 8 · none match"

#### Scenario: Section heading
- **WHEN** For you lists people who can only trade one way
- **THEN** the heading above them reads "One way"

### Requirement: Reset on Browse
On Browse, Reset, when it shows, SHALL come last on the filter row, after the Post type menu, at every width and in the keyboard order.

#### Scenario: Browse at 1440 px
- **WHEN** a visitor opens Browse at 1440 px with a filter set
- **THEN** the row reads the facets, Version, the Post type menu, then Reset

### Requirement: Wants tiles in the composer
On a Wants side, the preview and the All objekts sheet SHALL show one tile for each collection and version added by hand, with its want count when above 1, clear of the ratio chip. The preview's "+N" SHALL count the tiles not shown. Ticking a tile in All objekts SHALL tick every copy it stands for, and the ticked numbers SHALL count copies, as Add objekts' do. The tile's accessible name SHALL say how many are wanted.

#### Scenario: One tile in the preview
- **WHEN** Wants holds Kim Lip 201A wanted 3 times and 24 other collections once
- **THEN** the preview shows 22 tiles, Kim Lip 201A's with 3 if it is among them, and "+3"

#### Scenario: Ticking in All objekts
- **WHEN** the viewer ticks Kim Lip 201A, wanted 3 times, in All objekts and chooses Remove
- **THEN** the button read "Remove 3", and after confirming Kim Lip 201A leaves the list

#### Scenario: Has is unchanged
- **WHEN** Has holds three copies of Lynn SCO
- **THEN** the preview shows three tiles, each its own copy

#### Scenario: Two versions
- **WHEN** Wants holds JiWoo 107Z once as Original and twice as RS
- **THEN** two tiles show, Original and RS, and the RS one has 2

### Requirement: Want count on a post
A post's Wants SHALL show a collection added by hand as one tile, or as one for each version where Original and RS are wanted (see `web-want-versions`), with its want count when above 1, on every page that shows the post. The count SHALL NOT change what matches: a collection wanted several times, or in both versions, SHALL be one match in "They have N you want", "You have N they want", Can swap and Mutual, in the order of the feed and For you, in near matches and in alerts.

#### Scenario: Shown on the post
- **WHEN** a post's want list wants Kim Lip 201A 3 times
- **THEN** its Wants shows one Kim Lip 201A tile with 3

#### Scenario: Still one match
- **WHEN** the viewer holds three copies of Kim Lip 201A on their have list, and the post wants it 3 times
- **THEN** the match counts one collection

#### Scenario: Count raised on Trade
- **WHEN** the owner raises Kim Lip 201A from 1 to 3 on a list on Trade
- **THEN** the post shows 3, and nobody already alerted about that match is alerted again

#### Scenario: Two versions on a post
- **WHEN** a post wants JiWoo 107Z once as Original and twice as RS, and the viewer has the reprint
- **THEN** its Wants shows an Original tile and an RS tile with 2, only the RS tile is ringed, and "You have" counts one

### Requirement: Set tile on a post
A have or sale strip SHALL show each set as one tile, before the loose objekts: up to four of its thumbnails, its name and its label (see `web-lists` Set name and Set label). Its objekts SHALL not show again as tiles of their own; a loose copy of the same collection SHALL. A strip SHALL show a few sets and say how many more there are, which opens the "+N" sheet. Counts of the side's copies SHALL include the objekts in sets.

#### Scenario: Beside loose objekts
- **WHEN** rin.trades's sale list "spares" holds Lynn A2 101Z to 104Z as a set at $9.00 and three loose objekts
- **THEN** the strip shows one tile "Lynn A2 101Z–104Z" with "Set of 4 · $9.00", then three objekt tiles

#### Scenario: The same collection loose
- **WHEN** Lynn 101Z is in the set and a second copy of it is loose
- **THEN** the strip shows the set tile and a Lynn 101Z tile with a quantity of 1

#### Scenario: The whole post is one set
- **WHEN** every objekt of the list is in one set of 21
- **THEN** the strip shows one tile with its name and "Set of 21", and the post is listed as any other

#### Scenario: Someone browsing with a phone
- **WHEN** a strip with sets shows at 390 px
- **THEN** the tiles wrap, no name or label is cut, and the page does not scroll sideways

### Requirement: Opening a set
Activating a set tile SHALL show all its objekts and say that they go together. On another person's post, wherever that post offers an enabled Make offer on this post, it SHALL offer Make offer for this set. On a sale post that button SHALL read "Buy for {price}", or "Name your price" when the set has no price, a price of 0, or its list no currency. It opens the offer page with the whole set asked for. The owner SHALL see no such button.

#### Scenario: Buy a set
- **WHEN** a signed-in user opens "Set of 4 · $9.00" on "spares" and presses "Buy for $9.00"
- **THEN** the offer page opens on "spares" with the four objekts under You get as one set

#### Scenario: A set of more objekts than fit
- **WHEN** a set of 60 is opened from a strip
- **THEN** its first objekts show with a count of the rest, which opens the "+N" sheet, where all 60 can be seen

### Requirement: An objekt opened from a set
An objekt opened from a set on a post, or in its "+N" sheet, SHALL say in the objekt view that this copy goes only as part of a set, with the set's name and label. Where Make offer for one objekt of a post would offer that objekt, this line SHALL replace it, with the set's own button (see Opening a set), which asks for the whole set. It SHALL do so also when the same collection is loose on that post, and when the set is only a near match. Elsewhere it SHALL show no button.

#### Scenario: At the set's price
- **WHEN** a signed-in user opens Lynn A2 101Z from "Set of 4 · $9.00" on "spares", which also holds a loose copy of it at $4.00
- **THEN** the objekt view shows "Lynn A2 101Z–104Z" and "Set of 4 · $9.00", its button reads "Buy for $9.00", and the offer page opens with the four objekts under You get

#### Scenario: From the loose tile
- **WHEN** the user opens the loose Lynn A2 101Z of that post instead
- **THEN** the objekt view offers that objekt alone, as before

#### Scenario: Own post
- **WHEN** the owner opens an objekt from a set of their own post
- **THEN** the objekt view names the set and shows no button

### Requirement: Sets in the "+N" sheet
The "+N" sheet of a side SHALL show its sets above its objekts, with the same tiles, and SHALL load all of them with its first page. Its matched tab SHALL hold the ringed sets beside the ringed objekts.

#### Scenario: Many sets
- **WHEN** a side holds 175 sets of 4
- **THEN** the sheet lists 175 set tiles, and the strip showed the first few with a count of the rest

### Requirement: Matches inside a set
Any one objekt of a set SHALL match as a loose one does. A set that holds a match SHALL be ringed as a whole, or marked as a near match when it holds only near ones. The objekts that match, or are near, SHALL come first in its pictures and be marked the same way where the set is opened. Its name SHALL not change. A filter that keeps one objekt of a set SHALL keep the whole set.

#### Scenario: One of four is wanted
- **WHEN** the viewer wants only Lynn 103Z and a post shows it in a set of 4
- **THEN** the post counts one match, the set's tile is ringed and comes first, Lynn 103Z is its front picture, and it alone is ringed where the set is opened

#### Scenario: A match late in a big set
- **WHEN** the one objekt the viewer wants is the 50th of a set of 60 by name
- **THEN** it is still the tile's front picture and the first objekt shown where the set is opened

#### Scenario: Filtered by collection
- **WHEN** Browse is filtered to Lynn 103Z
- **THEN** the post shows the set tile, still "Set of 4"

### Requirement: A post hides a set missing an objekt
A post SHALL not show a set that is missing an objekt (see `web-lists` A set missing an objekt), to anyone, nor any objekt of it as a loose tile. Such a set SHALL not ring on the post. When nothing else is left on its lists, the post SHALL be left out as a post with nothing to trade is. It SHALL not count in how many posts have the objekt, either. The change MAY take up to a minute to show, as a sold objekt's does. A match count read before the check MAY still include the set.

#### Scenario: One objekt sold elsewhere
- **WHEN** one objekt of a set of 4 leaves the owner's profile
- **THEN** within about a minute the post shows neither the set nor its other three objekts

#### Scenario: The count on an objekt
- **WHEN** the only copy of Lynn 101Z on a post is in a set missing an objekt
- **THEN** the objekt view of Lynn 101Z does not count that post among those that have it

#### Scenario: Only that set
- **WHEN** a post with no Want holds only that set
- **THEN** the post leaves Browse until the set is fixed or complete again

### Requirement: Sets in the composer
The preview of a side that takes sets SHALL show them as the post will, before the loose objekts; a tile there SHALL offer Edit this set and Ungroup. All objekts SHALL show every set as one tile above the loose objekts, ticked whole, and offer Group as a set, Ungroup, and Edit this set when every tick is in one set, with the list page's dialogs. A set missing an objekt SHALL show in the preview as left out of the post, with Fix sets.

#### Scenario: Group in All objekts
- **WHEN** the owner ticks 4 loose objekts of Has in All objekts and presses Group as a set
- **THEN** the preview shows them as one tile

#### Scenario: Many sets
- **WHEN** Has holds 169 sets of 4 and the owner presses "165 more sets" in the preview
- **THEN** All objekts opens with 169 named tiles, and ticking one offers Edit this set and Ungroup

#### Scenario: A set the post leaves out
- **WHEN** Selling holds a set with 1 missing
- **THEN** the preview says 1 set is missing an objekt and that people can't see it, with Fix sets

#### Scenario: A followed side
- **WHEN** Has follows list "doubles", which holds sets
- **THEN** the preview shows them, and a change made to them is a change to "doubles"

### Requirement: Missing sets in Your posts
A post in Your posts, on Trade or not, SHALL say how many of its sets are missing an objekt, with a way to Edit post. A set with nothing left SHALL not count.

#### Scenario: One set is missing an objekt
- **WHEN** a set of 4 on the viewer's post `#P-003` has 3 left
- **THEN** `#P-003` reads "1 set is missing an objekt. People can't see it."

### Requirement: Sets when copying into a side
Copy from a list… and Keep a copy SHALL carry sets by the rule for copies of a list (see `web-lists` Sets in copies of a list). Before Copy, the dialog SHALL say how many sets stay together and how many objekts arrive loose out of a set, when there are any.

#### Scenario: Fill Selling from a sale list
- **WHEN** the viewer picks sale list "spares", with 2 complete sets of 4 and one set of 4 missing an objekt, all on the side's profile
- **THEN** the dialog says 2 sets stay together and 3 objekts arrive loose, and after Copy the side holds just that

#### Scenario: Keep a copy
- **WHEN** Has follows "doubles", which holds a complete set for 4, and the viewer chooses Stop following, then Keep a copy
- **THEN** Has holds its own copy of the set, still for 4

### Requirement: Posts nobody can see
Your posts SHALL NOT call a post listed while nobody else can see it. The first of these that holds SHALL give the post's badge:
1. **Hidden**, while the viewer is under a trade block, with the line "Your account has a trade block, which hides your posts from Trade." once for all their posts;
2. **Nothing left**, while no list on the post's sides on Trade holds an entry, with "Nobody sees this post. Edit it to add objekts.";
3. **Idle**, as before;
4. **Listed**.

Under a trade block the row SHALL count no post as listed, idle or out of objekts, SHALL disable Bump with the block as its reason, reachable by keyboard, and SHALL leave out "Also on Market". A post with nothing left SHALL not say that a bump brings it back, and its View post and Copy link SHALL give its own line as their reason. The row's Copy link SHALL give that line when no post is listed and none is idle.

A post SHALL count as having nothing left from its entries alone. A post whose entries are all there but can't be traded just now, such as a set missing an objekt, keeps its badge.

#### Scenario: Everything was sold
- **WHEN** the three objekts of the viewer's Sell post `#P-005` were sent away and left its list, and it was bumped yesterday
- **THEN** its entry shows "Nothing left" and "Nobody sees this post. Edit it to add objekts.", the row counts it as 1 with nothing left and not as listed, and Edit post works

#### Scenario: One side left
- **WHEN** the have side of a Swap post is empty and its want side holds 12 collections
- **THEN** the post reads Listed

#### Scenario: Empty and idle
- **WHEN** a post with nothing left had no bump or change for 40 days
- **THEN** it shows "Nothing left", not Idle, and no line about bumping

#### Scenario: Under a trade block
- **WHEN** a viewer under a trade block with 3 posts opens Your posts
- **THEN** each post shows Hidden, the block line shows once, the row counts none as listed, and Bump is disabled and says why

#### Scenario: Filled again
- **WHEN** the viewer adds an objekt to `#P-005` and saves
- **THEN** it reads Listed, if it isn't idle

### Requirement: One ratio for a post
A Swap post SHALL be able to carry one ratio, two whole numbers from 1 to 99: any so many of the owner's objekts for so many of the other's, either way. The numbers SHALL stay as typed, never reduced. 1 and 1 SHALL be a ratio like any other. Every objekt and rule on both sides SHALL follow it unless it has its own ratio (see `web-lists` Trade ratio) or is in a set. It SHALL change no match, count, ring or alert. New offers SHALL meet it (see `web-trade-offers`).

#### Scenario: Swap in fours
- **WHEN** the owner gives a post the ratio 4 for 4
- **THEN** the post shows "4:4", named "Any 4 for 4 of yours"

#### Scenario: Not reduced
- **WHEN** the owner gives a post the ratio 6 for 2
- **THEN** the post shows "6:2", named "Any 6 for 2 of yours"

#### Scenario: One for one
- **WHEN** the owner activates Add ratio and saves with 1 and 1
- **THEN** the post shows "1:1", named "Any 1 for 1 of yours"

#### Scenario: None added
- **WHEN** the owner posts without activating Add ratio
- **THEN** the post has no ratio and shows no badge

#### Scenario: An offer below it
- **WHEN** a post trades any 1 for 2, and someone's first offer asks for 1 and gives 1
- **THEN** the offer is refused, while the post matches and alerts as it would without a ratio

#### Scenario: A set beside it
- **WHEN** a post at any 3 for 1 holds a set of 4 that wants 6
- **THEN** the set still reads "Set of 4 · wants 6"

### Requirement: Ratio line in the composer
On a Swap post, with Has, Wants or both, the preview SHALL offer Add ratio above its sides. It SHALL open one line, "I give [1]" and "I get [1]", with two number fields and Remove ratio. The line SHALL be saved with Post or Save, never at once. An emptied field SHALL count as 1, also when both are empty; only Remove ratio takes the ratio away. A Sell or Buy post SHALL offer no line, since its deal is its price or the money it pays, also when it takes swaps.

#### Scenario: Most posts
- **WHEN** the viewer opens New post
- **THEN** one quiet Add ratio shows and no number field

#### Scenario: Add a ratio
- **WHEN** the viewer activates Add ratio, types 2 and 1, and posts
- **THEN** the post shows "2:1", named "Any 2 for 1 of yours" on Trade

#### Scenario: As others see it
- **WHEN** the line reads "I give 2, I get 1"
- **THEN** the badge "2:1" shows with it, and at 1 and 1 "1:1" does

#### Scenario: Only Wants
- **WHEN** the viewer picks Swap with only Wants
- **THEN** Add ratio shows there too

#### Scenario: Remove
- **WHEN** the viewer edits that post, activates Remove ratio and saves
- **THEN** the post has no ratio, and Add ratio shows again in its composer

#### Scenario: Would also pay
- **WHEN** the viewer turns on "I'd also pay" on a Swap post at any 2 for 1
- **THEN** the line stays

#### Scenario: Switched to Sell
- **WHEN** the viewer switches a Swap post at any 2 for 1 to Sell and saves
- **THEN** the line goes, and the Sell post carries no ratio

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches the two fields
- **THEN** they are read as "I give" and "I get", and each button as one fewer or one more of it

#### Scenario: Left as it opens
- **WHEN** the viewer activates Add ratio, changes neither number, and posts
- **THEN** "1:1" and the text about what offers must give showed with the fields from the start, and the post trades any 1 for 1

#### Scenario: Both fields emptied
- **WHEN** the viewer empties both fields and posts
- **THEN** the post trades any 1 for 1, as the badge beside the fields said

#### Scenario: Added in Edit post
- **WHEN** the owner of a post with no ratio opens Edit post and activates Add ratio
- **THEN** Save is enabled at 1 and 1, and disabled again after Remove ratio

### Requirement: A followed list fills the ratio line
While the ratio line has not been touched and the post has never said its ratio, picking a list with its own "Ratio for all" for a side SHALL fill the line with it before Post: a have list's 2 as "I give 1, I get 2", a want list's 2 as "I give 2, I get 1". When both sides' lists have one, Has SHALL fill it. The list SHALL keep its own number (see `web-lists` The ratio a list goes by).

#### Scenario: Have list with a ratio
- **WHEN** the viewer follows have list "spares", whose "Ratio for all" is 2, on Has of a new Swap post
- **THEN** the line reads "I give 1, I get 2", and Remove ratio takes it away

#### Scenario: Typed first
- **WHEN** the viewer sets the line to 3 and 1 and then follows "spares"
- **THEN** the line stays at 3 and 1

#### Scenario: Both lists
- **WHEN** the viewer follows "spares", at 2, and want list "binary hunt", at 3, on a new Swap post
- **THEN** the line reads "I give 1, I get 2"

### Requirement: Posts from before the one ratio
A Swap post made before posts had one ratio, on Trade or not, whose lists had "Ratio for all" on one side SHALL read it as the post's ratio, without its owner doing anything. One with it on both sides SHALL keep both and read as it did, a chip on every tile and no badge. Its composer SHALL show each in words on its side, and in place of Add ratio offer Set one ratio, which opens the line filled from Has. Saving anything else SHALL leave both.

#### Scenario: One side
- **WHEN** a have list "spares" with "Ratio for all" 2 was on Trade with a want list that had none
- **THEN** the post shows "1:2", named "Any 1 for 2 of yours"

#### Scenario: Want side
- **WHEN** only the want list of a Swap post had "Ratio for all" 3
- **THEN** the post shows "3:1", named "Any 3 for 1 of yours"

#### Scenario: Both sides
- **WHEN** "spares" had 1:2 and "binary hunt" 2:1 in one post
- **THEN** its Has tiles still show "1:2" and its Wants tiles "2:1", and the post shows no badge of its own

#### Scenario: The owner was first
- **WHEN** the owner of a post with one side set saves a ratio on the new line, or removes it, before old posts are converted
- **THEN** the post keeps what the owner saved, and converting old posts leaves it

#### Scenario: Before old posts are converted
- **WHEN** a reader sees a post with one side set after the new line is live and before old posts are converted
- **THEN** it reads as it did, a chip on each tile of that side

#### Scenario: Renamed only
- **WHEN** the owner of that post changes its name and saves
- **THEN** both ratios stay as they were

#### Scenario: Set one ratio
- **WHEN** the owner activates Set one ratio, types 1 and 2, and saves
- **THEN** the post shows "1:2", named "Any 1 for 2 of yours", and its tiles that follow it carry no chip

### Requirement: A Sell post's Wants with a ratio
Where the want list of a Sell post that takes swaps goes by its own "Ratio for all", its Wants in the composer SHALL show it in words with Remove, which saves at once, and SHALL offer no way to add one. On Trade its tiles SHALL read as before, a chip on each. The objekts and rules of such a Wants SHALL be able to have their own ratio.

#### Scenario: Shown and removed
- **WHEN** the owner edits a Sell post whose want list has "Ratio for all" 2
- **THEN** Wants reads "Any 2 of mine for 1 of theirs" with Remove, and after Remove no tile of it follows a ratio

#### Scenario: None to show
- **WHEN** the want list of a Sell post has none
- **THEN** the composer shows nothing about one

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

### Requirement: Ratio in the full side list
The full side list SHALL say the post's ratio in words under its title, "Any 2 for 1 of yours", since it has no ⇄ mark. An objekt or rule with its own ratio SHALL be told by its chip alone, there and on the post's own page.

#### Scenario: Full side list
- **WHEN** a reader opens the full have side of a post at any 2 for 1 where Lynn 312Z has its own 10
- **THEN** the sheet reads "Any 2 for 1 of yours" above its cards, and Lynn 312Z's card shows "1:10"

#### Scenario: No ratio
- **WHEN** the post has no ratio
- **THEN** the sheet says nothing about one

### Requirement: Own ratios come early
On a strip and in the full side list, objekt tiles SHALL be ordered: matches, then near matches, then the rest. Within each of those, tiles with their own ratio SHALL come before those without, and then the newest first. On a side whose list's "Ratio for all" is repeated on its tiles, a tile's ratio SHALL not change its place.

#### Scenario: Behind "+N"
- **WHEN** the oldest of 24 objekts on a have side has its own ratio 10, and none matches the reader
- **THEN** its tile comes first in the strip, showing "1:10", and first in the full side list

#### Scenario: Matches stay first
- **WHEN** a side holds a match without its own ratio, and an objekt with one that is no match
- **THEN** the match comes first

#### Scenario: Post from before
- **WHEN** a post from before repeats its list's 2 on every tile, and one objekt has its own 4
- **THEN** the tiles keep the order they had

### Requirement: Own ratios in the preview
On a side that swaps (a have list, or a want list unless the post is Buy), the preview SHALL let the viewer give a thumbnail its own ratio through Set ratio in its menu (see Objekt menu in the composer), or tap a rule to give it its own, in words and up to 99 (see `web-lists` Ratio fields in words). Each SHALL save to the list at once. One that follows the ratio line SHALL carry no chip. A sale list and a Buy post's want list SHALL offer no ratio, and no side SHALL offer "Ratio for all".

#### Scenario: One objekt differs
- **WHEN** the line reads "I give 2, I get 1", and the viewer opens the menu of Lynn SCO, chooses Set ratio, types 10 in "For this one, I get [ ]" and saves
- **THEN** only Lynn SCO's thumbnail shows a chip, "1:10", and that ratio is saved whether or not the viewer posts

#### Scenario: Own ratio cleared
- **WHEN** the viewer empties that field and saves
- **THEN** Lynn SCO follows the line again and shows no chip

#### Scenario: A rule
- **WHEN** the viewer taps the rule CC366 and types 3 in "For one of these, I give [ ]"
- **THEN** the rule shows "3:1"

#### Scenario: Buy post
- **WHEN** the viewer picks Buy and want list "store hunt"
- **THEN** the preview offers no ratio

### Requirement: Copying a list with a ratio for all
Copy from a list… SHALL bring each objekt's and rule's own ratio between lists of one type, and SHALL leave one that followed its list's "Ratio for all" with none of its own. On a Swap post whose ratio line has not been set, that "Ratio for all" SHALL fill the line, as a followed list's does. Copying into Wants of a Sell post SHALL carry no "Ratio for all".

#### Scenario: Line is empty
- **WHEN** the viewer copies have list "spares", whose "Ratio for all" is 2 and whose Lynn SCO has its own 3, into Has of a post with no ratio line
- **THEN** Lynn SCO comes with 3, the other objekts with none, and the line reads "I give 1, I get 2"

#### Scenario: Line is set
- **WHEN** the line already reads "I give 3, I get 1"
- **THEN** it stays, and only the own ratios come along

### Requirement: Helper text in the composer
A setting of the composer SHALL have helper text only where the text says what the setting's label does not: a limit, an effect, or why the control is disabled. A disabled setting SHALL show the reason (Post and Save are not settings), and a field that could not be read SHALL show the error with Retry. Screen readers SHALL read each such text with its control.

#### Scenario: Swap post on a phone
- **WHEN** at 390 px a viewer with one Cosmo profile picks Swap on New post and adds objekts to Has and Wants
- **THEN** four helper texts show beside the kind: under the post type, the post name, "Remove objekts I get in a trade" and "also pay"

#### Scenario: The label says it
- **WHEN** the viewer picks Sell with "Also open to swaps" off
- **THEN** Hide serials, the currency, "Also open to swaps" and the description have no text under them, and the description's label says it is optional

#### Scenario: A reason stays
- **WHEN** a screen reader user reaches "also pay" while Wants is not started
- **THEN** it is read as unavailable, with the text that Wants needs something first

#### Scenario: Arrowing between post types
- **WHEN** a screen reader user arrows from Swap to Sell
- **THEN** Sell is read with its text

#### Scenario: Description not read
- **WHEN** the viewer opens Edit post and the post's description fails to load
- **THEN** the field is disabled, with the error and Retry under it, read out with the field

### Requirement: No preview before a post type
Until a post type is picked, the composer SHALL show no preview.

#### Scenario: New post
- **WHEN** the viewer opens New post
- **THEN** there is no preview, only the post type choice, Cancel and Post

### Requirement: Edit post says what saves right away
On Edit post, the preview SHALL say that objekts, rules and side settings save right away and that the rest waits for Save. On New post and Post again it SHALL say nothing about saving, since the post isn't on Trade yet.

#### Scenario: Edit post
- **WHEN** the viewer opens Edit post on Swap post `#P-007`
- **THEN** the preview says objekts, rules and side settings save right away and the rest waits for Save

#### Scenario: New post
- **WHEN** the viewer picks Swap on New post
- **THEN** the preview's heading is followed by the post's tags, with no text about saving

#### Scenario: Post again
- **WHEN** the viewer chooses Post again on `#P-007`, taken off Trade
- **THEN** the preview has no text about saving

### Requirement: A followed side says changes go both ways
Under the name of a followed list, the preview SHALL say that changes go both ways: a change to the list shows on the side, and an objekt or rule added, changed or removed on the side changes the list. A side of the post's own SHALL not say it. Follow a list SHALL say before the viewer picks one that changes go both ways: list to post, and post to list.

#### Scenario: Has follows a list
- **WHEN** Has follows "spares" and the viewer adds Lynn SCO #12 through Has's Add objekts
- **THEN** the side had said changes go both ways, and "spares" holds Lynn SCO #12 on its list page

#### Scenario: Before following
- **WHEN** the viewer activates Follow a list… on Has
- **THEN** the dialog reads "Changes go both ways: list to post, and post to list."

#### Scenario: An own side
- **WHEN** Has holds objekts of its own
- **THEN** no such text shows on Has

### Requirement: What the Add objekts sheet says it offers
On a have or sale side, Add objekts SHALL say which Cosmo profile's objekts it offers. On a want side it SHALL say nothing of the kind. For a list bound to no Cosmo profile it SHALL say once, in place of the grid, that there is nothing to add from.

#### Scenario: Have side
- **WHEN** the viewer opens Add objekts on Has, bound to "rin"
- **THEN** the sheet says it shows what "rin" holds, for screen readers alone below the `md` width

#### Scenario: Want side
- **WHEN** the viewer opens Add objekts on Wants
- **THEN** the title is followed by the filters, and screen readers read the title with no description

#### Scenario: Bound to no profile
- **WHEN** Add objekts opens on a have list bound to no Cosmo profile, at 1280 px
- **THEN** the sheet says so once, where the grid would be

### Requirement: Edit list beside the description note
The note naming the list a description comes from SHALL have an Edit list button, opening the form that Edit list on the followed side opens, with the same effect (see Edit list in the composer). Closing the form SHALL return focus to the button that opened it. Only one form SHALL be open at a time.

#### Scenario: Change the description
- **WHEN** Has follows "spares" on a Swap post, and the viewer activates Edit list beside the note, changes the description and saves
- **THEN** "spares" has the new description at once, the form closes, and the kind, options and sides are as before

#### Scenario: Cancel
- **WHEN** the viewer opens the form from the note and cancels it
- **THEN** focus is on the note's Edit list, not on the menu button of Has

#### Scenario: Renamed
- **WHEN** the viewer saves the name "spares 2" in that form
- **THEN** the note and Has both read "spares 2"

### Requirement: Why a side's objekts won't show is said once
Under a have or sale side, the preview SHALL count each objekt Trade leaves out in one line, with the warning icon, by reason: not transferable (with Remove), no longer owned (with Remove), or, where that isn't certain, either. A line covering the whole side SHALL say none will show. When all are left out and no one reason covers them, one line for either reason SHALL say none will show, replacing the other lines; Remove then keeps its plain count.

#### Scenario: Reason not certain
- **WHEN** the Cosmo profile of the list on Has is no longer linked, and 3 of its objekts are left out though they can be transferred
- **THEN** a line reads "3 won't show on Trade: not on your linked profiles, or can't be transferred."

#### Scenario: Can't be transferred
- **WHEN** Has holds 12 objekts and 3 of them, all still the viewer's, can't be transferred
- **THEN** one line reads "3 not transferable, so they won't show on Trade.", with Remove

#### Scenario: Both kinds
- **WHEN** Has holds 12 objekts and leaves out 2 that can't be transferred and 3 the viewer has sent away
- **THEN** one line reads "3 no longer yours, so they won't show on Trade." and another "2 not transferable, so they won't show on Trade.", each with its own Remove

#### Scenario: One of each
- **WHEN** Has holds 12 objekts and leaves out 1 of each kind
- **THEN** the lines read "1 no longer yours, so it won't show on Trade." and "1 not transferable, so it won't show on Trade."

#### Scenario: None can be transferred
- **WHEN** every one of Has's 5 objekts can't be transferred
- **THEN** one line reads "None will show on Trade: 5 not transferable.", with Remove

#### Scenario: Mixed reasons over the whole side
- **WHEN** Has holds 5 objekts, the viewer has sent away 3 and the other 2 can't be transferred
- **THEN** a line reads "None will show on Trade: not on your linked profiles, or can't be transferred.", no line counts those sent away, and "2 not transferable" shows with Remove

#### Scenario: All sent away
- **WHEN** the viewer has sent away all 5 of Has's objekts
- **THEN** one line reads "None will show on Trade: 5 no longer yours.", with Remove

### Requirement: A missing Cosmo profile is said once
Without a linked Cosmo profile, the preview SHALL say on a have or sale side to link one first, that text being the link to where profiles are linked: under the disabled buttons of a side not started, and under the heading of a started one. Each side SHALL say it once, and the composer SHALL not say it elsewhere.

#### Scenario: Swap
- **WHEN** a viewer with no linked Cosmo profile picks Swap
- **THEN** "Link a Cosmo profile first." shows once, under Has, as a link

#### Scenario: Sell on a phone
- **WHEN** at 320 px that viewer picks Sell
- **THEN** it shows once, under Sale, and nothing is headed Sale beside the kind

#### Scenario: A started side after unlinking
- **WHEN** a viewer who has since unlinked every Cosmo profile opens Edit post on a post with a Has side
- **THEN** Has says "Link a Cosmo profile first." once, as a link

### Requirement: Open to other offers stays while a swap post wants nothing
While the post takes swaps (a Swap post, or Sell with "Also open to swaps") and Wants holds no objekt and no rule, an open post's item SHALL show with no Remove, and a line SHALL say to add objekts to Wants to take only those, or, to take only money, to make a Sell post, which on a Sell post reads to turn off "Also open to swaps". A removal not yet saved SHALL not apply while the post is in that state, so the item shows again; it SHALL apply again if Wants is filled in the same visit. While Wants is still loading, Remove SHALL be disabled, and a post with a removal not yet saved SHALL not be sent. A post stored closed SHALL stay closed in that state, with its line and Add, until its owner adds the item back.

#### Scenario: Wants filled
- **WHEN** the viewer, on a new Swap post with Wants empty, adds an objekt or a rule to Wants
- **THEN** the item gains Remove, and the line goes

#### Scenario: Wants emptied after a removal
- **WHEN** the viewer removes "Open to other offers" on New post, then removes the last objekt from Wants, which has no rule
- **THEN** the item shows again with no Remove, and posting leaves the post open

#### Scenario: Swaps turned on after a removal
- **WHEN** the viewer picks Sell, removes "Open to other offers", and then turns on "Also open to swaps" with Wants empty
- **THEN** the item shows again with no Remove

#### Scenario: Stored closed with no Wants
- **WHEN** the owner of "extras", a have list posted alone and closed, opens Edit post, changes only the name and saves
- **THEN** Wants shows that the post takes money only and Add "Open to other offers", and the post is still closed

#### Scenario: Sell, also open to swaps
- **WHEN** the viewer picks Sell, turns on "Also open to swaps" and leaves Wants empty
- **THEN** the line says to add objekts to Wants to take only those, and to turn off "Also open to swaps" to take only money, and does not say to make a Sell post

### Requirement: What the ratio does, in the composer
Under the composer's ratio line, one line of text SHALL say what a ratio does: "Offers must give at least {get} for any {give} of yours, or pay a top-up." It SHALL follow the two numbers as they are typed, an empty field counting as 1, and a screen reader SHALL hear it with the fields. It SHALL show at 1 and 1 as at any ratio. It SHALL not show with no ratio, or on a post with only Wants, where no offer is held to the ratio.

#### Scenario: Two for one
- **WHEN** the line reads "I give 2, I get 1"
- **THEN** the text reads "Offers must give at least 1 for any 2 of yours, or pay a top-up."

#### Scenario: One for one
- **WHEN** the owner activates Add ratio and the line reads "I give 1, I get 1"
- **THEN** the text reads "Offers must give at least 1 for any 1 of yours, or pay a top-up."

#### Scenario: Typed the wrong way round
- **WHEN** the owner wants 2 for each of theirs and types "I give 2, I get 1"
- **THEN** the text tells them that offers need to give only 1 for any 2

#### Scenario: No ratio
- **WHEN** the owner has added no ratio, or removes it
- **THEN** the text does not show

#### Scenario: Only Wants
- **WHEN** the post is a Swap post with only Wants and the line reads "I give 2, I get 1"
- **THEN** the text does not show

#### Scenario: A post from before
- **WHEN** the owner opens a post that keeps a ratio on each side
- **THEN** the text does not show until they activate Set one ratio

### Requirement: Version filter on Trade

Browse and For you SHALL offer the Version filter of `web-reprints`, as the dropdown list pages show: All, Original and RS, one at a time, All being the default. Its URL parameter, chip and Reset SHALL work as Version filter on the URL says there. It SHALL combine with every other filter, with Post type, and on For you with Can swap and Compare with.

#### Scenario: Sellers of reprints

- **WHEN** rin.t opens Browse, picks WTS and chooses RS
- **THEN** the URL carries `type=wts` and `version=reprint`, a chip reads "Version: RS", and only posts with a reprint for sale are listed

#### Scenario: Shared link

- **WHEN** mia opens `/trade?version=original` from a link
- **THEN** Browse opens with Original chosen

#### Scenario: Unknown value

- **WHEN** a visitor opens `/trade?version=first`
- **THEN** All applies and no chip shows

#### Scenario: Reset on For you

- **WHEN** a viewer with Can swap on, Compare with on "spares" and RS chosen activates Reset
- **THEN** Version is All, and Can swap and Compare with stay as they were

### Requirement: Version narrows a post
In Filters, Version SHALL count as one more collection filter: while Original or RS is chosen, an objekt is related only when What Version keeps on a have or sale side, or What Version keeps on a want side, keeps it too. Its sides, See all of a side, the "none match" lines, the posts and people left out, and the messages of an empty feed SHALL follow as Filters says, and with WTS or WTB as Post type under Version says. With All it SHALL change nothing.

#### Scenario: With another filter
- **WHEN** a visitor on Browse filters to member JiWoo and chooses RS, and a have list of 27 collections holds 5 of JiWoo, one of them with a reprint
- **THEN** its side reads "HAVE 1" with that objekt and "See all 27"

#### Scenario: Nothing left on Browse
- **WHEN** RS is chosen on Browse and no post keeps an objekt
- **THEN** the feed says that nobody has a list that fits these filters, with Reset

#### Scenario: Nothing left on For you
- **WHEN** RS is the only filter on For you and no post keeps an objekt
- **THEN** the feed says that no posts match the filters, and Reset keeps `match` and `list`

### Requirement: What Version keeps on a have or sale side

On a have or sale side, RS SHALL keep the copies marked as reprints. Original SHALL keep the copies known not to be reprints, and every entry of a collection that can't be a reprint. The copies kept SHALL stack as they do without the filter, so a tile counts only copies of the chosen version, and its mark follows them.

#### Scenario: Both versions on one list

- **WHEN** rin.trades's sale list "spares" holds 28 copies, two of them JiWoo 107Z, #12 and the reprint #1270, and no other reprint, and a visitor chooses RS
- **THEN** the side shows one JiWoo 107Z tile with RS and no quantity, and "See all N" with N the list's collections

#### Scenario: Original chosen

- **WHEN** the visitor chooses Original instead
- **THEN** the JiWoo 107Z tile has no RS and stands for #12 alone

#### Scenario: A collection that can't be a reprint

- **WHEN** a have list names Lynn A2 101Z, of a season with no reprints, with no copy, and a visitor chooses Original, then RS
- **THEN** Lynn A2 101Z shows under Original and not under RS

### Requirement: What Version keeps on a want side

On a want side, RS SHALL keep a want for RS, and a want for Any where the collection can be a reprint. Original SHALL keep a want for Original and a want for Any. A want for Any SHALL look as it does without the filter, with no version on its tile.

#### Scenario: Wants under RS

- **WHEN** a want list wants JiWoo 107Z as RS, SeoYeon 204Z as Any, Kim Lip 201Z as Original, and as Any Lynn A2 101Z, of a season with no reprints, and a visitor chooses RS
- **THEN** JiWoo 107Z shows with RS, SeoYeon 204Z shows with no version, and the other two do not show

#### Scenario: Wants under Original

- **WHEN** the visitor chooses Original
- **THEN** SeoYeon 204Z, Kim Lip 201Z and Lynn A2 101Z show, and JiWoo 107Z does not

#### Scenario: Nothing for the version

- **WHEN** a post's have side holds a reprint, its want side holds 8 wants, all for Original, and a visitor on Browse chooses RS
- **THEN** the post shows its have side, and one muted line reads "WANT 8 · none match"

### Requirement: Version not known on Trade

On Trade, a copy that can be a reprint and is too new to be marked, and an entry of a have or sale list that names no copy of a collection that can be a reprint, SHALL show under All only. Nothing SHALL say that it was left out for that. Once the copy's version is known, it SHALL show under it within 20 minutes.

#### Scenario: Just bought

- **WHEN** rin.trades lists a JiWoo 107Z bought from Cosmo 5 minutes ago, not yet marked
- **THEN** it shows under All, and under neither Original nor RS

#### Scenario: No copy named

- **WHEN** an older have list names JiWoo 107Z with no copy
- **THEN** it shows under All only

### Requirement: The version the viewer would give

On For you, while Original or RS is chosen, a want side SHALL keep only the wants the viewer can meet with a copy of that version on the compared lists. For a collection that can't be a reprint, any copy SHALL count as Original. On Browse a want SHALL show whatever the viewer has, and rings SHALL mark matches as they do without the filter.

#### Scenario: Only an original to give

- **WHEN** rin.trades wants JiWoo 107Z as Any, mia's have list holds only #12, an original, and mia chooses RS on For you
- **THEN** JiWoo 107Z does not show on rin.trades's want side, and under Original it does

#### Scenario: Both to give

- **WHEN** mia's have list also holds the reprint #1270
- **THEN** JiWoo 107Z shows under RS, ringed

#### Scenario: On Browse

- **WHEN** mia, with only #12, chooses RS on Browse
- **THEN** JiWoo 107Z shows on rin.trades's want side, ringed as it is under All

### Requirement: Version changes no match

Version SHALL only narrow what shows. The header sentences, each list's own count, "You can swap N", Can swap N, near match counts, who can swap and how For you ranks people SHALL be the same whatever version is chosen. A person with no post left SHALL not be listed.

#### Scenario: Can swap with RS

- **WHEN** the button reads "Can swap 4", and RS leaves posts of only one of those people
- **THEN** the button still reads "Can swap 4", and the feed lists that one person with the same "You can swap" number

#### Scenario: A reprint for an original

- **WHEN** under Can swap mia can get a reprint from rin.trades, who wants only an original of mia's, and mia chooses RS
- **THEN** rin.trades is still listed, showing the reprint, and the want side's line reads "none you have"

### Requirement: Rules, sets and one collection with Version

A rule's tile SHALL count and picture only the wants Version keeps, and leave out a want that one for a single version on the same list replaces. A set SHALL show whole when Version keeps one of its objekts. With `slug`, only that collection's objekts of the chosen version SHALL show. The objekt drawer's Trade link and its post counts SHALL not depend on the version.

#### Scenario: A rule under RS

- **WHEN** a rule wants 2,711 objekts, 96 of which can be reprints, and a visitor chooses RS
- **THEN** its tile stands for those 96, and its cards are three of them

#### Scenario: A rule beside a want for Original

- **WHEN** a rule wants JiWoo 107Z, the same list wants it by hand as Original, and a visitor chooses RS
- **THEN** JiWoo 107Z does not show, and the rule's tile does not count it

#### Scenario: A set with both versions

- **WHEN** a set holds JiWoo 107Z #12 and the reprint #1270, and a visitor chooses RS
- **THEN** the set shows whole, with no RS on its tile

#### Scenario: From the objekt drawer

- **WHEN** a visitor opens JiWoo 107Z's posts from the objekt drawer and then chooses RS
- **THEN** only posts with its reprint, or a want its reprint fits, are listed, and both chips show

### Requirement: The whole list under Version

A strip's "+N" sheet SHALL show the whole list whatever version is chosen, and say that its objekts aren't filtered when it has no tabs, as All of a list says for the other filters.

#### Scenario: Opened under RS

- **WHEN** RS is chosen, a sale list of 27 collections shows its reprints and "+N", and a visitor opens the sheet
- **THEN** it lists all 27 and, with no tabs, says that the objekts aren't filtered

### Requirement: Post type under Version

While Original or RS is chosen, WTS SHALL list a post only when an objekt of its sale list is related, and WTB only when one of its want list is. WTT SHALL list a post when either side has one, since a swap has two sides.

#### Scenario: A seller who only wants reprints

- **WHEN** a sale post sells originals alone, its want list takes any version, and a visitor picks WTS and RS
- **THEN** the post is not listed, and with WTB or WTT, when it has that tag, it is

### Requirement: Full pages under Version

The server SHALL leave out the posts Version empties before it fills a page, so that choosing RS where few posts hold a reprint still lists up to a full page of people.

#### Scenario: Few sellers of reprints

- **WHEN** 1 in 50 sale posts holds a reprint, 40 people have one, and a visitor picks WTS and RS
- **THEN** the first page lists 12 people, and the visitor reaches all 40 by scrolling

#### Scenario: A reprint just listed

- **WHEN** an owner adds a copy already marked as a reprint to a list on Trade
- **THEN** a viewer who opens Browse with RS a minute later sees it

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

### Requirement: Posts saved with no ratio
A post saved with no ratio before 1 and 1 was a ratio SHALL have none, whether or not its owner had typed 1 and 1, until its owner sets one. A save that a page opened before then sends for "no ratio" SHALL never give a post the ratio 1 for 1.

#### Scenario: Saved before
- **WHEN** a post was saved with 1 and 1 before 1 for 1 was a ratio
- **THEN** it shows no badge, its composer offers Add ratio, and no offer on it is refused for giving too few

#### Scenario: Renamed after
- **WHEN** the owner of that post opens Edit post, changes only the name and saves
- **THEN** it still has no ratio

#### Scenario: Set after
- **WHEN** the owner activates Add ratio and saves with 1 and 1
- **THEN** the post shows "1:1"

#### Scenario: A tab from before
- **WHEN** a page opened before 1 for 1 was a ratio saves a post without a ratio
- **THEN** the post has none

#### Scenario: A tab from before, on a post at 1 for 1
- **WHEN** such a page saves another change to a post that has the ratio 1 for 1 by now
- **THEN** the post has no ratio after it: that page can't say which of the two it means, and no offer is refused by mistake

### Requirement: Collections already on a want list in Add objekts
On a want side, the tile of a collection the list holds by hand, in any version and any count, SHALL read "On this list", stay focusable and not be tickable, as the list stands when the sheet loads it. A collection the list wants only through a rule SHALL have no mark and stay tickable. A tick made before the mark appeared SHALL stay in the tray, and adding it SHALL skip it.

#### Scenario: Marked
- **WHEN** want list "binary hunt" holds SeoYeon 204Z, and the viewer opens Add objekts on it and activates the SeoYeon 204Z tile
- **THEN** the tile reads "On this list", nothing is ticked, and Add stays disabled

#### Scenario: Wanted three times
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times
- **THEN** its one tile reads "On this list", and the count is still changed with Set count on the side

#### Scenario: Wanted as RS
- **WHEN** "binary hunt" wants JiWoo 107Z only as RS
- **THEN** the JiWoo 107Z tile reads "On this list", since adding it here would add nothing

#### Scenario: Only a rule wants it
- **WHEN** "binary hunt" has an any-FCO rule that takes HeeJin 101Z, and nobody added HeeJin 101Z by hand
- **THEN** the HeeJin 101Z tile has no mark and can be ticked

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the SeoYeon 204Z tile
- **THEN** it hears the collection's name, "On this list", and that the tile is unavailable

### Requirement: Hide ones I have in Add objekts
On a want side, Add objekts SHALL offer a **Hide ones I have** switch that leaves out every collection of which the viewer holds a copy on any linked Cosmo profile. Any copy SHALL count: either version, one that can't be transferred, and one on a list, in an offer or in a trade in progress. The switch applies on top of the search and filters. A viewer with no linked profile SHALL see no switch and the whole catalogue.

#### Scenario: Held on another profile
- **WHEN** the viewer's linked profiles are "rin" and "rin.box", only "rin.box" holds HyeRin 301Z, and the viewer turns the switch on
- **THEN** HyeRin 301Z has no tile

#### Scenario: Only the Original held
- **WHEN** the viewer holds JiWoo 107Z as an Original and not as RS, and the switch is on
- **THEN** JiWoo 107Z has no tile

#### Scenario: Not held
- **WHEN** the viewer holds no SeoYeon 204Z, SeoYeon 204Z is on "binary hunt", and the switch is on
- **THEN** SeoYeon 204Z still shows, reading "On this list"

#### Scenario: No linked profile
- **WHEN** a viewer with no linked Cosmo profile opens Add objekts on Wants
- **THEN** the filter bar has no Hide ones I have

### Requirement: Hide ones I have keeps ticks and is remembered
Turning Hide ones I have on or off SHALL keep every tick, and a ticked collection it leaves out SHALL stay in the tray and be added. The switch SHALL start off, and this browser SHALL remember it once changed. Reset SHALL leave it as it is. Below `sm` it SHALL sit behind the Filters button, which counts it while it is on.

#### Scenario: Ticked before the switch
- **WHEN** the viewer ticks Lynn 101Z, which they hold, turns the switch on and activates Add
- **THEN** Lynn 101Z left the grid, stayed in the tray, and is on the list

#### Scenario: Phone
- **WHEN** the viewer opens Add objekts on Wants at 390 px with the switch on and no filter set
- **THEN** the button reads "Filters 1", and choosing it shows the filters and the switch, with no Sort

#### Scenario: Next time
- **WHEN** the viewer turns the switch on, reloads the page and opens Add objekts on another want side
- **THEN** the switch is on

### Requirement: Nothing left under Hide ones I have
When the search and filters match collections and Hide ones I have leaves out all of them, the sheet SHALL read "You have all of these" with Turn off, which turns the switch off. When they match none, it SHALL read "Nothing matches these filters". Until the viewer's holdings have loaded, the sheet SHALL show its loading state, never a collection it is about to hide. When they fail to load, it SHALL offer to try again.

#### Scenario: All held
- **WHEN** the switch is on, the viewer searches "Lynn 101Z" and holds the only collection found
- **THEN** the sheet reads "You have all of these", and Turn off shows Lynn 101Z

#### Scenario: Nothing found
- **WHEN** the switch is on and the viewer searches "999Z"
- **THEN** the sheet reads "Nothing matches these filters" with no Turn off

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

### Requirement: A post that holds nothing is said before Post
On New post, Post again and Edit post, while Post or Save could be pressed and no side of the post holds an objekt or a rule, the composer SHALL say beside the button that nothing is on the post yet, so nobody will see it. It SHALL NOT stop the viewer from posting. Nothing is said while the sides are still loading, or before the post has a side.

#### Scenario: Add objekts closed without a pick
- **WHEN** the viewer picks Buy on New post, opens Add objekts and closes it without adding anything
- **THEN** Post can be pressed, and a line by it says nothing is on this post yet, so nobody will see it

#### Scenario: A rule alone
- **WHEN** the post's only side holds one rule and no objekt
- **THEN** no such line shows

#### Scenario: One side filled
- **WHEN** a Swap post's Has holds an objekt and its Wants holds nothing
- **THEN** no such line shows

### Requirement: Filters with no match on For you point to Browse
When a collection filter or `slug` leaves For you with no post, it SHALL say that none of the viewer's matches fit the filters, and SHALL NOT say that nobody on Trade has what they ask for. Beside Reset filter it SHALL offer to show all posts on Browse, keeping the filters.

#### Scenario: Others have it
- **WHEN** a viewer filters For you to Lynn, Cream02 and 362Z, none of their matches holds it, and a person they don't match does
- **THEN** For you reads "No posts match the filters", says it is their matches that don't fit, and offers Show all posts, which opens Browse with the same filters and that person's post

### Requirement: Side menu in the composer
On a side that holds something, or follows a list, Edit list, Stop following, Follow a list… and Copy from a list… SHALL be in one menu by the side's name, each with its words; an action the side does not offer SHALL be left out, and with none there SHALL be no menu. Add objekts, Add rule and Select SHALL stay outside it. Cancelling a dialog opened from the menu SHALL return focus to the menu's button.

#### Scenario: A followed list on a phone
- **WHEN** at 390 px Has follows "spares", which holds 62 objekts
- **THEN** by its name stand Select and one menu button, and the menu reads Edit list, Stop following, Follow a list… and Copy from a list…

#### Scenario: A side of the post's own
- **WHEN** Has holds 3 objekts of its own, and the viewer has a have list
- **THEN** the menu reads Follow a list… and Copy from a list…

#### Scenario: Cancel from the menu
- **WHEN** the viewer chooses Stop following in the menu and cancels
- **THEN** Has still follows "spares", and focus is on the menu's button

#### Scenario: Nothing for the menu
- **WHEN** Has holds 3 objekts of its own, and the viewer has no list
- **THEN** there is no menu button

### Requirement: A side that holds nothing
A side that holds no objekt and no rule SHALL offer Add objekts, Copy from a list…, Add rule on Wants, and Follow a list… as buttons with their words, whether or not the composer has started it. Once it holds something, its thumbnails and its menu SHALL take their place.

#### Scenario: Add objekts opened and closed
- **WHEN** the viewer picks Swap, opens Add objekts on Has, ticks nothing and closes the sheet
- **THEN** Has offers the same buttons, with the same words, as before

#### Scenario: Emptied
- **WHEN** the viewer removes the last objekt of Has
- **THEN** the buttons with their words are back

#### Scenario: A followed list that is empty
- **WHEN** Has follows "spares", which holds nothing
- **THEN** Has shows the buttons with their words, and Edit list and Stop following in its menu

### Requirement: Ticks in Add objekts are kept
What is ticked in a side's Add objekts, with the price and note typed there, SHALL be kept until it is added, cleared or the composer is left, however the sheet is closed. Each side SHALL keep its own. An objekt the side has come to hold since SHALL not be ticked when the sheet opens again.

#### Scenario: Closed by mistake
- **WHEN** at 390 px the viewer ticks 12 objekts in Has's Add objekts, touches the strip above the sheet, and opens it again
- **THEN** the 12 are ticked, and Add reads "Add 12"

#### Scenario: Added
- **WHEN** the viewer adds those 12 and opens Add objekts again
- **THEN** nothing is ticked

#### Scenario: Two sides
- **WHEN** the viewer ticks 3 objekts in Has's Add objekts, closes it and opens Wants' Add objekts
- **THEN** nothing is ticked there, and Has still has its 3

#### Scenario: Price typed
- **WHEN** the viewer ticks 2 objekts on Selling, types the price 5, closes the sheet and opens it again
- **THEN** the 2 are ticked and the price reads 5

#### Scenario: Leaving the composer
- **WHEN** the viewer closes Add objekts with 3 ticked, leaves the composer and comes back to the draft
- **THEN** nothing is ticked

### Requirement: Objekts for sale with no price
Under a Selling side, the preview SHALL say how many of its objekts outside a set have no price, with Set price. QYOP SHALL count as a price. Set price SHALL open the All objekts sheet with those objekts ticked. With none, nothing SHALL show. It SHALL not stop Post.

#### Scenario: Some have none
- **WHEN** Selling holds 5 objekts in MYR, 2 of them with no price and 1 marked QYOP
- **THEN** a line reads "2 have no price.", and Set price opens the All objekts sheet with those 2 ticked

#### Scenario: All priced
- **WHEN** the viewer sets a price on those 2 and closes the sheet
- **THEN** the line is gone, and focus is on a control of Selling

#### Scenario: Left without a price
- **WHEN** the viewer leaves the 2 with no price and activates Post
- **THEN** the post is saved as before

### Requirement: Remove what is no longer owned, in the preview
Beside the line that counts the objekts no longer the viewer's, the preview SHALL offer Remove, whose accessible name says the count. It SHALL open the remove confirmation for exactly those entries, saying that they leave the list and can be added again if they come back, and remove only them. Where the reason is not certain, there SHALL be no such Remove. Closing the confirmation without removing SHALL return focus to Remove.

#### Scenario: Sent away
- **WHEN** Has holds 62 objekts, the viewer has sent 17 of them away, activates Remove beside "17 no longer yours, so they won't show on Trade." and confirms
- **THEN** those 17 leave the side, the other 45 stay, and the line is gone

#### Scenario: On a followed list
- **WHEN** Has follows "spares" and the viewer does the same
- **THEN** the 17 leave "spares" too, as any removal on a followed side does

#### Scenario: Not certain
- **WHEN** the Cosmo profile of the list on Has is no longer linked
- **THEN** the line has no Remove

#### Scenario: Cancel
- **WHEN** the viewer cancels the confirmation
- **THEN** nothing is removed, and focus is on Remove

### Requirement: Add rule in the composer says what a rule is
Opened from the composer, the rule form SHALL say that a rule wants every objekt that fits it, new ones too, and that Add objekts is for single ones. It SHALL not send the viewer to another page.

#### Scenario: From Wants
- **WHEN** the viewer activates Add rule on Wants
- **THEN** the form's text names Add objekts for single objekts, and names no other page

#### Scenario: From a list page
- **WHEN** the owner of "binary hunt" activates Add rule on its list page
- **THEN** the form says what it says today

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
