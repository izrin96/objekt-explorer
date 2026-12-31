# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Choosing a version while adding
When the list chosen in Add to list is a want list and a chosen collection can be a reprint, the dialog SHALL offer the version: Any, Original or RS. It SHALL start at Any, also when added from an RS or an original copy. It SHALL say how many of the chosen collections can't be a reprint and are added as Any. Add objekts in the composer SHALL add Any. A rule has a version of its own (see Version of a rule).

#### Scenario: From an RS copy
- **WHEN** mia opens Add to list on the reprint JiWoo 107Z #1270 and picks "binary hunt"
- **THEN** the version shows Any, and mia can change it to RS

#### Scenario: Only one version exists
- **WHEN** mia adds Lynn CC366 to a want list
- **THEN** no version is offered

#### Scenario: Another type of list
- **WHEN** mia picks a general list
- **THEN** the version goes away
