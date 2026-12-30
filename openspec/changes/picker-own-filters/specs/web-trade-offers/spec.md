# Spec Delta

## ADDED Requirements

### Requirement: Only extras in You give
You give's picker SHALL offer an **Only extras** switch after Hide not transferable. While it is on, the picker SHALL leave out every collection that is not an extra (see `web-trade-browse` What counts as an extra) before it pages, in "From your have lists" and in both groups of a grouped picker too, on top of the filters, List and the other switches. You get's picker SHALL offer no such switch and ignore the setting, as SHALL You give for a sender with no linked profile.

#### Scenario: The only copy is left out
- **WHEN** the sender holds one Mayu 210Z and three HeeJin 101Z, all transferable, and turns the switch on in You give's picker
- **THEN** HeeJin 101Z reads "Choose from 3 serials", and Mayu 210Z has no tile

#### Scenario: From your have lists
- **WHEN** the sender's have list "spares" holds Kaede 301Z #9, their only Kaede 301Z, and the switch is on
- **THEN** Kaede 301Z does not show under "From your have lists"

#### Scenario: Grouped picker
- **WHEN** "hunting" holds SeoYeon 204Z by hand and an any-FCO rule, the sender holds two SeoYeon 204Z and one copy each of 80 FCO collections, and the switch is on
- **THEN** "Wanted by name" holds SeoYeon 204Z, and there is no "Wanted through a rule" heading

#### Scenario: They want one version
- **WHEN** rin.trades wants JiWoo 107Z only as RS, the sender holds one Original and one RS of it, and both "Only what they want" and Only extras are on
- **THEN** the JiWoo 107Z tile shows, and stands for the RS copy alone

#### Scenario: Narrowed to one list
- **WHEN** the sender picks "spares" under List, "spares" holds one of their two YooYeon 310Z, and the switch is on
- **THEN** the YooYeon 310Z tile shows, and stands for the copy on "spares" alone

### Requirement: What Only extras keeps
A pick of a collection Only extras leaves out, made before or outside the picker, SHALL stay in You give. The matches and near matches the builder adds SHALL not follow the switch. A tile SHALL stand for the same copies as with the switch off, and Select all SHALL check all of them that can be offered. The switch never changes what may be sent.

#### Scenario: A hidden pick stays
- **WHEN** the sender has picked Mayu 210Z #212, their only one, turns the switch on and chooses Done
- **THEN** the footer counted it throughout, and You give still holds #212 with no mark

#### Scenario: Matches added on opening
- **WHEN** Only extras is on, and the sender opens the builder on "doubles", which wants HeeJin 110Z, of which they have one on their have list
- **THEN** HeeJin 110Z #3 is added to You give as before

#### Scenario: Select all
- **WHEN** the switch is on, and the sender chooses "Select all" for HeeJin 101Z, of which they hold three
- **THEN** all three are checked

### Requirement: Empty You give under Only extras
When Only extras is on and You give's picker has nothing to show, whatever else is set, "Only what they want" included, the picker SHALL read "No extras to show", say that an extra is a collection held two or more times that can be transferred, over all linked profiles, and offer Turn off, which turns only this switch off.

#### Scenario: Wanted, but only one held
- **WHEN** Only extras is on from an earlier visit, the sender opens You give's picker on "doubles", where "Only what they want" starts on, and holds one copy each of the collections "hunting" wants
- **THEN** the picker reads "No extras to show" with Turn off, and Turn off shows those collections with "Only what they want" still on

#### Scenario: Nothing wanted held
- **WHEN** the sender holds nothing on "hunting" and turns Only extras off from the empty picker
- **THEN** the picker says "You hold nothing on the want list of doubles", as without the switch

### Requirement: Only extras remembered
Only extras SHALL start off. Once the user changes it, this browser SHALL remember it for You give and for Add objekts (see `web-trade-browse` Sort and Hide not transferable shared with the offer pickers), for any partner and after a reload. Where the browser stores nothing, the choice SHALL last until the page reloads.

#### Scenario: Next offer
- **WHEN** the sender turns the switch on in an offer to rin.trades, sends it, and later opens You give's picker for an offer to mia
- **THEN** the switch is on

## MODIFIED Requirements

### Requirement: Empty picker under Hide not transferable
When the switch is on, Only extras is off and the picker is empty, and no search, facet or matching switch is set, the picker SHALL read "Nothing transferable to show" and offer Turn off, which turns the switch off. With any of those also set, it SHALL read "Nothing matches these filters". In You get over lists, "{name} hasn't listed anything to trade" SHALL still win over both.

#### Scenario: Everything left out
- **WHEN** every copy rin.trades lists on "doubles" is not transferable, the sender turns the switch on in You get's picker, and no filter is set
- **THEN** the picker reads "Nothing transferable to show" with Turn off, and choosing Turn off shows those copies again with "Not transferable"

#### Scenario: Left out with a filter set
- **WHEN** the switch is on, the sender picks ARTMS under Artist, and the only ARTMS copy they hold is not transferable
- **THEN** the picker reads "Nothing matches these filters"

### Requirement: Sort and the switch beside the filters
Reset SHALL leave Sort, Hide not transferable and Only extras as they are, as it leaves the matching switch. Below `sm`, the Filters button's count SHALL include Hide not transferable while it is on, and in You give Only extras while it is on, and SHALL never count Sort, which hides nothing.

#### Scenario: Counted on a phone
- **WHEN** the sender opens You give's picker at 390 px with the switch on, Sort on "Collection No." and nothing else set
- **THEN** the Filters button reads "Filters 1"

#### Scenario: Reset leaves the switch and Sort
- **WHEN** the switch is on, Sort reads "Collection No.", the sender has picked Season Atom01 and chooses Reset
- **THEN** Season is cleared, and the switch stays on and Sort stays on "Collection No."

#### Scenario: Only extras counted in You give alone
- **WHEN** Only extras is on, "Only what they want" and "Only what I want" are off, nothing else is set, and the sender opens You give's picker and then You get's at 390 px
- **THEN** You give's button reads "Filters 1", and You get's reads "Filters" with no number
