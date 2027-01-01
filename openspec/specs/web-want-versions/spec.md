# web-want-versions Specification

## Purpose

A want on a want list can ask for the original of an objekt, for its reprint (RS), or for either. This spec says how the owner chooses, how the choice shows, and the one rule that every match, alert, offer and received objekt follows.

## Requirements

### Requirement: Version of a want
As an exception to Version of an entry in `web-lists`, an entry added by hand to a want list SHALL be Any, Original or RS. Any SHALL be the default and want either version. Only a collection that can be a reprint (see `web-lists` Version of an entry) SHALL take Original or RS. A request to give it to another collection, or to a list that is no want list, SHALL write nothing for it. Entries from before this requirement SHALL be Any.

#### Scenario: A list from before
- **WHEN** mia opens a want list made before versions existed
- **THEN** every entry is Any, looks as it did, and matches what it matched

#### Scenario: An objekt with one version
- **WHEN** a request marks Lynn CC366, a Cream02 objekt, on "binary hunt" as RS
- **THEN** Lynn CC366 stays Any

### Requirement: Any never beside an exact version
By hand, a want list SHALL want a collection either as Any or as Original, RS or both, never as Any beside one of the two. Where the same list also wants the collection through a rule, the version chosen by hand SHALL decide for that list, and the rule SHALL not widen it. Another want list of the same owner SHALL not be affected.

#### Scenario: A rule on the same list
- **WHEN** "binary hunt" wants JiWoo 107Z by hand as Original and also through a rule on Binary01
- **THEN** a reprint of JiWoo 107Z does not match "binary hunt"

#### Scenario: Another list
- **WHEN** mia's "binary hunt" wants JiWoo 107Z as Original and "keepers" wants it as Any
- **THEN** a reprint matches through "keepers" only

#### Scenario: Taken off by hand
- **WHEN** mia removes the Original JiWoo 107Z from "binary hunt" and the rule stays
- **THEN** the rule wants it as Any

### Requirement: Set version
The owner of a want list SHALL have a Set version action beside Set count, in a tile's menu and the select bar, on the list page and in the post composer, with Any, Original, RS and Both. It SHALL act on the whole collection: every copy wanted, in any version, becomes the version chosen, and the total count stays. The action SHALL not show in the menu of a collection that can't be a reprint, on a rule's tile, or to a visitor.

#### Scenario: From Any to RS
- **WHEN** "binary hunt" wants JiWoo 107Z 3 times as Any and mia sets RS
- **THEN** it wants the RS 3 times, and nothing as Any

#### Scenario: Back to Any
- **WHEN** the list wants 1 Original and 2 RS of JiWoo 107Z, and mia sets Any on either tile
- **THEN** one tile is left, Any, wanted 3 times

#### Scenario: A visitor
- **WHEN** rin.t opens mia's want list
- **THEN** there is no Set version

### Requirement: Both versions with their own counts
Both SHALL ask for a count of the Original and a count of the RS, each at least 1 and at most 20 together. On Save the list SHALL want exactly those. Wherever a want list takes a count, the limit of 20 for a collection SHALL cover its versions together.

#### Scenario: One and two
- **WHEN** JiWoo 107Z is Any, wanted once, and mia chooses Both with 1 Original and 2 RS
- **THEN** two tiles show, Original and RS, the RS tile with 2

#### Scenario: Too many together
- **WHEN** mia enters 15 Original and 6 RS
- **THEN** Save can't be pressed, and the dialog says that both together can be 20 at most

#### Scenario: Sent twice
- **WHEN** the same request reaches the server twice
- **THEN** the list wants 1 Original and 2 RS

### Requirement: Set version on several collections
Set version on several ticked tiles SHALL change every ticked collection that can be a reprint, up to 500 collections at once, and leave the others as they are. The dialog SHALL say before Save how many it leaves, and the message after it how many it skipped. With only such collections ticked, Save SHALL not be available.

#### Scenario: Mixed selection
- **WHEN** mia ticks 12 tiles, 9 of collections that can be a reprint, and sets Original
- **THEN** the 9 become Original, and the message says that 3 were skipped

#### Scenario: Both tiles of one collection
- **WHEN** mia ticks the Original and the RS tile of JiWoo 107Z and opens Set version
- **THEN** the dialog counts one collection

### Requirement: Set version keeps the want
Setting a version SHALL keep each entry's ratio and the time it was added. It SHALL NOT bump the list and SHALL NOT alert anyone about a match they were already told about.

#### Scenario: On Trade
- **WHEN** mia sets JiWoo 107Z to RS on a list on Trade, and rin.trades was already alerted that mia wants it, for their reprint
- **THEN** the post keeps its place, and rin.trades is not alerted again

#### Scenario: Ratio
- **WHEN** JiWoo 107Z has ratio 2 and mia sets Both
- **THEN** both tiles read "2:1"

### Requirement: Version label on a want tile
Wherever a want list's entries show as tiles, a tile whose entry is RS SHALL show the RS chip, and one whose entry is Original the word Original, for every viewer. An Any tile SHALL show no label. The tile's accessible name SHALL say the version, RS as Reprint.

#### Scenario: Three wants
- **WHEN** rin.t opens a want list with JiWoo 107Z as RS, SeoYeon 104Z as Original and Lynn 101Z as Any
- **THEN** the first tile shows RS, the second Original, and the third no label

#### Scenario: Screen reader
- **WHEN** a screen reader reaches the RS tile
- **THEN** its name says JiWoo 107Z and Reprint

### Requirement: Choosing a version while adding
When the list chosen in Add to list is a want list and a chosen collection can be a reprint, the dialog SHALL offer the version: Any, Original or RS. It SHALL start at Any, also when added from an RS or an original copy, except from the Grids tab (Version of wants from the Grids tab in `web-grids`). It SHALL say how many of the chosen collections can't be a reprint and are added as Any. Add objekts in the composer SHALL add Any. A rule has a version of its own (see Version of a rule).

#### Scenario: From an RS copy
- **WHEN** mia opens Add to list on the reprint JiWoo 107Z #1270 and picks "binary hunt"
- **THEN** the version shows Any, and mia can change it to RS

#### Scenario: Only one version exists
- **WHEN** mia adds Lynn CC366 to a want list
- **THEN** no version is offered

#### Scenario: Another type of list
- **WHEN** mia picks a general list
- **THEN** the version goes away

### Requirement: Adding beside a version already there
As an exception to Adding a collection a want list already holds in `web-lists`, choosing Original or RS in Add to list for a collection the want list holds as Any SHALL turn those Any entries into it, and then add as usual. The message SHALL say how many changed. With the other exact version there, it SHALL be added beside it. Adding Any where an exact version is SHALL add nothing and count as already in the list, also with Skip duplicates off.

#### Scenario: Any becomes RS
- **WHEN** "binary hunt" wants JiWoo 107Z twice as Any, and mia adds it as RS with Skip duplicates on
- **THEN** it wants the RS twice, and the message says 1 changed to RS

#### Scenario: Original beside RS
- **WHEN** the list wants the RS once, and mia adds the Original
- **THEN** it wants one of each

#### Scenario: Any over an exact version
- **WHEN** the list wants the RS, and mia adds JiWoo 107Z as Any
- **THEN** nothing is added, and the message says 1 is already in the list

### Requirement: Versions in copies and imports of want lists
As an exception to Versions in copies and Import version in `web-lists`, a copy of a want list into a want list SHALL keep each version, and import into a want list SHALL read the `version` column. Neither SHALL change an entry already there: a row SHALL count as already on the list when the list holds that version or Any of the collection, and an Any row also when it holds, or the file names, an exact version.

#### Scenario: Copy a want list
- **WHEN** mia copies "binary hunt", with 1 Original and 2 RS of JiWoo 107Z, as a new want list
- **THEN** the new list wants the same

#### Scenario: To another type
- **WHEN** mia copies it as a general list
- **THEN** the entries have no version

#### Scenario: Export and import again
- **WHEN** mia exports "binary hunt" and imports the file into an empty want list
- **THEN** the second list wants the same versions and counts

#### Scenario: Any already there
- **WHEN** the list wants JiWoo 107Z as Any, and a file has it as `reprint`
- **THEN** the row is skipped as already on the list, and the want stays Any

### Requirement: Every match follows the version
Wherever this product compares a want with a copy, a want of Original SHALL fit only an original, a want of RS only a reprint, and Any either. This SHALL hold for For you, Can swap, Browse and Only matches, near matches, person pages, list matches, Show my matches, the offer builder and its checks, want alerts and received objekts, wherever another spec says that a list wants a collection. A collection wanted in both versions SHALL count as one match.

#### Scenario: Wrong version
- **WHEN** mia wants JiWoo 107Z as Original, and rin.trades's have list holds only the reprint #1270
- **THEN** JiWoo 107Z does not count toward rin.trades on For you, Browse or their page, and its tile has no ring

#### Scenario: Can swap
- **WHEN** rin.trades wants the RS of JiWoo 107Z, and mia's linked have list holds only #12, an original
- **THEN** that pair can't swap through JiWoo 107Z

#### Scenario: A stack with both versions
- **WHEN** a post's Has holds #12 and the reprint #1270 as one tile, and mia wants the RS
- **THEN** the tile is ringed, and Only matches keeps it with only #1270 in it

#### Scenario: Both wanted
- **WHEN** mia wants both versions, and rin.trades has both
- **THEN** For you counts one objekt that rin.trades has and mia wants

### Requirement: Nothing hints at the other version
A copy of the version that was not asked for SHALL be treated as any other objekt nobody wants there: no dashed ring, no near match, no reason in For you, no tag of its own in a picker and no message naming the other version.

#### Scenario: No near match
- **WHEN** mia wants JiWoo 107Z as Original, open to swaps, and a Sell only sale list holds only its reprint
- **THEN** the reprint is no near match on that list

#### Scenario: Picker tag
- **WHEN** rin.t, whose have list holds the reprint, opens You give's picker for an offer to mia
- **THEN** the reprint has the tag that an objekt mia does not want has

### Requirement: A copy too new to be marked
A copy that can be a reprint and was minted too recently for its version to be known, for up to about 25 minutes, SHALL fit a want of Any only. Once its version is known, or that time has passed, it SHALL fit as Every match follows the version says, with nothing for anyone to do. It SHALL show no sign of this.

#### Scenario: Just bought
- **WHEN** rin.trades buys JiWoo 107Z again from Cosmo and lists it 5 minutes later, and mia wants it as Original and rin.t wants it as Any
- **THEN** it matches rin.t's want and not mia's

#### Scenario: Marked
- **WHEN** 15 minutes later the copy is marked as a reprint
- **THEN** it still does not match mia's want, and it matches a want of RS from then on

### Requirement: Wants and Market
Market's Show my matches SHALL keep a collection wanted in one version only while a listing for sale is a copy of that version.

#### Scenario: Only reprints for sale
- **WHEN** mia wants JiWoo 107Z as Original, open to buying, and Market lists only reprints of it
- **THEN** Show my matches hides JiWoo 107Z

#### Scenario: Both for sale
- **WHEN** an original is listed too
- **THEN** JiWoo 107Z shows, with its floor price and listings as without the filter

### Requirement: Giving a wanted version in an offer
Everything the offer builder and the server decide about You give from the recipient's wants SHALL go by the version of the copy given: matches added when the builder opens, Only what they want, Wanted by name, the tags, "They want {count}", the want ratio, the not wanted refusal and "Not on your wants". Where the recipient wants both versions, each SHALL have its own count and ratio.

#### Scenario: Refused
- **WHEN** mia's post is closed to other offers and wants JiWoo 107Z as Original, and rin.t offers the reprint #1270
- **THEN** the send is refused as not wanted, naming it

#### Scenario: Past one version's count
- **WHEN** the post wants 1 Original and 2 RS, and rin.t gives two originals
- **THEN** the second carries "They want 1"

#### Scenario: Asked for in the countered offer
- **WHEN** mia had asked rin.t for the reprint #1270, and rin.t gives it in a counter
- **THEN** it is not refused and has no such label

### Requirement: Asking for any copy and an exact want
An ask for any copy SHALL have no version. It SHALL count as an objekt the sender wants in one version only when every copy it can bring is of that version. A match for an exact want that could only be asked for as any copy, some of them of the other version, SHALL not be added when the builder opens; the sender can still pick it.

#### Scenario: Hidden serials, both versions
- **WHEN** mia wants the RS of JiWoo 107Z, and rin.trades's list hides serials and holds #12 and the reprint #1270
- **THEN** For you counts the match, and Make offer does not add JiWoo 107Z by itself

#### Scenario: Hidden serials, reprints only
- **WHEN** that list holds only reprints of it
- **THEN** Make offer adds an ask for any JiWoo 107Z, shown with RS as today

#### Scenario: Shown serials
- **WHEN** the list shows its serials
- **THEN** Make offer asks for #1270, not for #12

### Requirement: Version of a rule
A rule on a want list SHALL be Any, Original or RS. Any SHALL be the default, want either version, and be what every rule from before this requirement is. A rule whose artist and season can have no reprint (see `web-lists` Version of an entry) SHALL be Any, whatever is sent. Wherever the public API describes a rule, it SHALL give the version.

#### Scenario: A rule from before
- **WHEN** mia opens a want list whose rules were made before versions existed
- **THEN** every rule is Any, looks as it did, and matches what it matched

#### Scenario: A season without reprints
- **WHEN** a request adds the rule First, Cream02 with the version Original
- **THEN** the rule is saved as Any

### Requirement: A request that names no version
A request that adds a rule and names no version SHALL add it as Any. One that changes a rule and names none SHALL keep the version it has.

#### Scenario: A tab from before
- **WHEN** a tab opened before this release saves a new ratio for mia's RS rule on Binary01
- **THEN** the rule stays RS

### Requirement: Choosing a rule's version
The Add rule and Edit rule dialogs, on the list page and in the composer, SHALL offer the version: Any, Original or RS, starting at Any or at the rule's own. The choice SHALL show only while the artist and season picked can have a reprint, any season included. When it goes away the rule SHALL be Any. The live line and its counts SHALL follow the version.

#### Scenario: Binary01
- **WHEN** mia picks tripleS, First, Binary01 and RS
- **THEN** the live line ends in "RS", and counts only the Binary01 First objekts that have a reprint

#### Scenario: On to another season
- **WHEN** mia then changes the season to Cream02
- **THEN** no version is offered, and the rule covers what it would with Any

#### Scenario: No reprint yet
- **WHEN** mia picks RS for a class and season of which nothing has been reprinted
- **THEN** the dialog says that no reprint matches the rule yet, and it can't be added

### Requirement: What a rule with a version wants
As an exception to What a rule wants in `web-lists`, an Original rule SHALL want each objekt it describes as Original, and one that can't be a reprint as Any, since only its original exists. An RS rule SHALL want, as RS, only the objekts it describes that have at least one copy marked as a reprint. When the first copy of an objekt is marked, an RS rule that describes it SHALL want it within 15 minutes. A rule's count of what it covers SHALL be these objekts.

#### Scenario: Original across seasons
- **WHEN** mia adds the rule First, any season, JiWoo, Original
- **THEN** it wants JiWoo 107Z of Binary01 as Original, and a reprint of it does not match
- **AND** it wants JiWoo's Cream02 First objekts too

#### Scenario: RS of a season
- **WHEN** 400 of the 447 Binary01 Doubles have a reprint, and mia adds the rule Double, Binary01, RS
- **THEN** the rule covers 400

#### Scenario: A new reprint
- **WHEN** a reprint of another Binary01 Double is marked for the first time
- **THEN** within 15 minutes the rule covers 401, and matches a listing of that reprint

### Requirement: Skip ones I own with a version
As an exception to What a rule wants in `web-lists`, with Skip ones I own on, a rule with a version SHALL skip an objekt only when the owner holds a copy that the rule's want of it fits (see Every match follows the version). A copy too new to be marked SHALL not count as held until its version is known. The dialog SHALL say so while a version is chosen.

#### Scenario: Only the original held
- **WHEN** mia holds an original of JiWoo 107Z and no reprint, and has the rule First, Binary01, RS with Skip ones I own on
- **THEN** the rule wants the RS of JiWoo 107Z, and See the objekts does not fade it

#### Scenario: Received the RS
- **WHEN** a reprint of JiWoo 107Z then reaches mia's linked address
- **THEN** within 15 minutes of its mark the rule no longer wants it

### Requirement: Rules and other wants on one list
Where a want list wants a collection by hand, in either version or as Any, the entry added by hand SHALL decide, and no rule SHALL widen or narrow it. Where only rules want it, the list SHALL want what any of them wants: Any when one of them is Any, both versions when one is Original and one RS. Another want list of the same owner SHALL not be affected.

#### Scenario: Any by hand, RS by rule
- **WHEN** "binary hunt" wants JiWoo 107Z by hand as Any, and mia adds the rule First, Binary01, RS
- **THEN** an original of JiWoo 107Z still matches "binary hunt"

#### Scenario: Original by hand, RS by rule
- **WHEN** "binary hunt" wants JiWoo 107Z by hand as Original and holds that rule
- **THEN** a reprint of JiWoo 107Z does not match "binary hunt"

#### Scenario: Any rule and RS rule
- **WHEN** "binary hunt" holds the rules B107, any member, Any, and First, Binary01, RS
- **THEN** both versions of JiWoo 107Z match

#### Scenario: Original rule and RS rule
- **WHEN** "binary hunt" holds the rules First, Binary01, Original and First, Binary01, RS
- **THEN** both versions of JiWoo 107Z match, and a person with both counts as one match

### Requirement: A rule steps back and returns
A rule with a version SHALL not want a collection that Rules and other wants on one list leaves to an entry by hand or to an Any rule, and the number on its tile SHALL leave it out. Once neither wants it, the rule SHALL want it again within 15 minutes.

#### Scenario: Taken off by hand
- **WHEN** mia takes the Any JiWoo 107Z off "binary hunt" and the RS rule stays
- **THEN** originals stop matching at once, and within 15 minutes the list wants the RS

### Requirement: Rules with a version in copies and Turn into objekts
A copy of a want list into a want list SHALL keep each rule's version, and Rules and other wants on one list SHALL hold in the copy. Copying into a list SHALL treat two rules that differ in version as different rules. Turn into objekts SHALL give each objekt the version the rule wants it in.

#### Scenario: Copy as new list
- **WHEN** mia copies "binary hunt", which holds an RS rule, as a new want list
- **THEN** the new list holds the RS rule, and originals do not match through it

#### Scenario: Turn into objekts
- **WHEN** mia turns an Original rule on Binary01 into objekts
- **THEN** each of its objekts is on the list as Original, with that label on its tile

### Requirement: Version label on a rule
Wherever a rule shows as a tile, for every viewer, one that is RS SHALL show the RS chip after its name and one that is Original the word Original; an Any rule SHALL show no label. The tile's accessible name SHALL say the version, RS as Reprint. The rule's full wording SHALL end in the version. Where a match names the rules it came through, it SHALL name only rules whose version the copy fits.

#### Scenario: On Trade
- **WHEN** rin.t sees a post whose Wants hold the rule First, Binary01, any member, RS
- **THEN** its tile reads "Any Binary01 FCO" with the RS chip

#### Scenario: Matched through one of two
- **WHEN** mia's "binary hunt" holds an Original and an RS rule on Binary01, and rin.trades lists only a reprint of JiWoo 107Z
- **THEN** "Matched with your lists" names the RS rule and not the Original one
