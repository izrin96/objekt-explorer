# Spec Delta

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
- **THEN** labelled rows say that a post is a have or sale list and the want list linked to it, that all of a person's lists count toward one-way matches while Can swap counts inside one post of each person, what Compare with narrows to, that only objekts still owned and transferable count, that hidden and blocked people never show, and that a want list's rule counts like the objekts it covers, once per collection, and shows on a post as one RULE tile with how many of the viewer's it takes, and no bulleted sentences follow

## ADDED Requirements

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
