# Spec Delta

## MODIFIED Requirements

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

### Requirement: Ratio on rules
The Add rule and Edit rule dialogs SHALL offer a Ratio choice, 1:1 by default, and the Rules strip SHALL show a rule's ratio beside its label. Editing a rule without touching its ratio SHALL keep the ratio, including an edit sent by a tab opened before ratios existed.

#### Scenario: Add a rule with a ratio
- **WHEN** the owner adds the rule CC366, any member, with ratio 2
- **THEN** the rule's tile in the Rules strip reads "Any CC366" with "2:1"

#### Scenario: Old tab edits a rule
- **WHEN** a tab opened before ratios existed edits the members of a rule whose ratio is 2
- **THEN** the rule's ratio is still 2

## ADDED Requirements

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
