# Spec Delta

## ADDED Requirements

### Requirement: Sets on a list
On their own have or sale list bound to a profile, the owner SHALL group 2 to 200 objekts into a set, which goes only together. An objekt SHALL be in at most one set of a list. A set on a sale list MAY have one price, in the list's currency. A set on a have list MAY have a number wanted, from 1 to 200. Group as a set SHALL show for two or more ticks, none in a set. A list SHALL hold at most 500 sets. Ticks that can't be transferred SHALL be left out, and the dialog SHALL say how many.

#### Scenario: A set with a price
- **WHEN** the owner of sale list "spares" ticks Lynn 101Z, 102Z, 103Z and 104Z, presses Group as a set, types 9 and confirms
- **THEN** the four objekts show as one set of 4 at $9.00

#### Scenario: A set with a number wanted
- **WHEN** the owner of have list "doubles" groups 4 objekts and types 4 as the number wanted
- **THEN** they show as "Set of 4 for 4"

#### Scenario: Neither price nor number
- **WHEN** the owner groups 4 objekts and leaves the field blank
- **THEN** they show as "Set of 4"

#### Scenario: One is already in a set
- **WHEN** one of the ticked objekts is in a set
- **THEN** Group as a set does not show, and Ungroup does

#### Scenario: Lists that take no sets
- **WHEN** the owner ticks objekts on a want list, a general list or a have list bound to no profile
- **THEN** neither Group as a set nor Group by member shows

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
Wherever a list shows an objekt of a set, it SHALL show the set's label: "Set of 4", then "· $9.00" with a price or "for 4" with a number. The label SHALL replace the objekt's own price, and its own ratio when the set has a number. What it replaces SHALL be kept and show again after Ungroup. Notes SHALL keep showing. With duplicates combined, a tile that holds objekts of a set and loose ones SHALL show the loose ones' price or ratio beside the label.

#### Scenario: On a sale list
- **WHEN** a visitor opens "spares", where Lynn 101Z has its own price of $3.00 and is in a set of 4 at $9.00
- **THEN** its tile reads "Set of 4 · $9.00" and shows no $3.00

#### Scenario: After Ungroup
- **WHEN** the owner ungroups that set
- **THEN** Lynn 101Z shows $3.00 again

### Requirement: Group by member
Group by member SHALL turn the ticks into sets of one member's objekts each: one copy of every number ticked. A member's second copies SHALL make a second set when they hold every number again. What does not fill a set SHALL stay loose. One price or number SHALL apply to every set. Before writing, the dialog SHALL say how many sets of what size it makes, how many objekts stay loose and which numbers it groups. When leaving out the number the fewest members have makes more sets, it SHALL say so.

#### Scenario: Many members
- **WHEN** the owner ticks 184 objekts of 101Z to 104Z, of which 43 full sets can be made
- **THEN** the dialog reads "43 sets of 4. Loose: 12." and names 101Z to 104Z, and confirming with 9 makes 43 sets at $9.00 each

#### Scenario: One stray tick
- **WHEN** the owner ticks six numbers that 24 members each hold, and one 201A
- **THEN** the dialog reads "1 set of 7. Loose: 138.", and says that 1 member has 201A and that there are 24 sets without it

#### Scenario: Nothing stays loose
- **WHEN** every ticked objekt goes into a set
- **THEN** the dialog says nothing about loose objekts

#### Scenario: A second copy
- **WHEN** Lynn has two copies of each of the four numbers ticked
- **THEN** Lynn gets two sets of 4

#### Scenario: No member has every number
- **WHEN** no member has every number ticked, or only one number is ticked
- **THEN** the dialog says no set can be made and how to tick, and its button is disabled

### Requirement: Change or ungroup a set
From the menu of any objekt in a set, the owner SHALL reach Edit this set, which changes its price or number, and Ungroup, which makes its objekts loose and removes the set. Ungroup SHALL also show for ticked objekts while any of them is in a set, and SHALL take apart each set they belong to. Both SHALL bump nothing.

#### Scenario: Change the price
- **WHEN** the owner opens Edit this set on Lynn 101Z and types 8
- **THEN** all four objekts read "Set of 4 · $8.00"

#### Scenario: Ungroup from one objekt
- **WHEN** the owner ungroups from Lynn 101Z's menu
- **THEN** all four objekts are loose and still on the list

### Requirement: Price and ratio of an objekt in a set
Set price and Set ratio SHALL not show in the menu of an objekt in a set. For several ticked objekts they SHALL change only the loose ones, the dialog SHALL count only those, and they SHALL not show when none is loose.

#### Scenario: Mixed ticks
- **WHEN** the owner ticks 3 loose objekts and 4 of a set, and sets a price of $5.00
- **THEN** the dialog says 3 objekts, the 3 loose ones read $5.00, and the set is unchanged

### Requirement: A set missing an objekt
A set SHALL count as missing an objekt when fewer of its objekts than it was made with are still on the list, held by one of the owner's linked profiles and transferable. Its label SHALL then read "Set of 4 · 1 missing" for the owner. Visitors to the list page SHALL see none of its objekts. One line above the list SHALL tell the owner how many sets are missing objekts, with Fix sets. A set with nothing left SHALL not count in that line.

#### Scenario: One objekt was sent away
- **WHEN** the owner sends Lynn 103Z to someone else
- **THEN** the owner sees "Set of 4 · 1 missing" on the other three and "1 set is missing an objekt. People can't see it.", and a visitor sees none of the three

#### Scenario: It comes back
- **WHEN** Lynn 103Z is still on the list and returns to the owner's profile, transferable
- **THEN** the set shows again to everyone, with nothing to press

#### Scenario: The whole set was sold
- **WHEN** all four objekts were sent to a buyer
- **THEN** the line does not count that set

### Requirement: Fix a set missing an objekt
For a set missing objekts with two or more left, the owner SHALL be offered Keep as a set of the number left, at the same price or number, and Ungroup. With one left, only Ungroup SHALL show. Keeping SHALL make loose any objekt that is still on the list but can't be traded. If what is left changed since the owner looked, nothing SHALL change and the message SHALL say to refresh and try again.

#### Scenario: Keep three
- **WHEN** the owner presses Keep as a set of 3 on "Set of 4 · 1 missing" at $9.00
- **THEN** it reads "Set of 3 · $9.00", and visitors see it again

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

## MODIFIED Requirements

### Requirement: Entries
From the objekt grid a signed-in user SHALL add one or many objekts to a list from a card's menu or the selection bar; duplicates SHALL be skipped and their count reported. A profile-bound list SHALL take only copies its profile owns, and report the count of the rest apart from duplicates, naming the profile. On their list the owner SHALL remove entries and, on a sale list, set, clear or mark as QYOP the price of one or many, except those in a set. The view SHALL honour the list's column count.

#### Scenario: Skipped duplicates
- **WHEN** the user adds three objekts of which one is already in the list
- **THEN** two are added and the message says one was skipped

#### Scenario: Objekts the bound profile does not own
- **WHEN** the user adds to a profile-bound list two objekts, one of which that profile holds no copy of
- **THEN** one is added and the message says one is not owned by that profile, not that it is already in the list

### Requirement: Set ratio
The owner of a have or want list SHALL be able to set or clear the ratio of one or more selected entries from the list page, through a Set ratio action beside the other entry actions, choosing 1:1 (none) or 2 to 5. The entries a rule keeps SHALL take their ratio from the rule only, so Set ratio SHALL leave them out, as it does objekts in a set. Setting a ratio SHALL NOT count as a bump of the list.

#### Scenario: Several at once
- **WHEN** the owner selects three entries of "spares" and sets ratio 3
- **THEN** each of the three reads "1:3", and the list's place in the Trade feed is unchanged

#### Scenario: Clear
- **WHEN** the owner sets 1:1 on an entry that read "1:3"
- **THEN** the entry shows no ratio

#### Scenario: Visitor
- **WHEN** someone else opens "spares"
- **THEN** no Set ratio action shows

### Requirement: Ratio on the list page
A card on the list page whose entry has a ratio, its own or the list's, SHALL show it as a chip, unless a set's number replaces it (see Set label); for the owner, a ratio followed from the list SHALL look apart from one set on the entry. The owner SHALL read "You ask N for this" (have) or "You'd give N for this" (want) as the chip's accessible name and tooltip. Everyone else, signed out too, SHALL read "They ask N for this" or "They'd give N for this".

#### Scenario: Owner and visitor
- **WHEN** "spares" holds Lynn SCO with ratio 2
- **THEN** its card shows a "1:2" chip, named "You ask 2 for this" for the owner and "They ask 2 for this" for anyone else
