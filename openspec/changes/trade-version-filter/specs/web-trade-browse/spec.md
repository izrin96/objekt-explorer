# Spec Delta

## ADDED Requirements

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

- **WHEN** a visitor with tripleS selected opens Browse at 1280 px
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

## MODIFIED Requirements

### Requirement: Reset on Browse
On Browse, Reset SHALL come last on the filter row, after the Post type menu, at every width and in the keyboard order.

#### Scenario: Browse at 1440 px
- **WHEN** a visitor opens Browse at 1440 px
- **THEN** the row reads the facets, Version, the Post type menu, then Reset
