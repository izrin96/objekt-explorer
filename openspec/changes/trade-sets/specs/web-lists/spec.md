# Spec Delta

## ADDED Requirements

### Requirement: Sets on a list
On their own have or sale list bound to a profile, the owner SHALL group 2 to 200 objekts into a set, which goes only together. An objekt SHALL be in at most one set of a list. A set on a sale list MAY have one price, in the list's currency. A set on a have list MAY have a number wanted, from 1 to 200. Group as a set SHALL show for two or more ticks, none in a set. A list SHALL hold at most 500 sets. Ticks that can't be transferred SHALL be left out, and the dialog SHALL say how many.

#### Scenario: A set with a price
- **WHEN** the owner of sale list "spares" ticks Lynn 101Z, 102Z, 103Z and 104Z, presses Group as a set, types 9 and confirms
- **THEN** the four objekts show as one set of 4 at $9.00

#### Scenario: A set with a number wanted
- **WHEN** the owner of have list "doubles" groups 4 objekts and types 6 as the number wanted
- **THEN** they show as "Set of 4 · wants 6"

#### Scenario: Neither price nor number
- **WHEN** the owner groups 4 objekts and leaves the field blank
- **THEN** they show as "Set of 4"

#### Scenario: One is already in a set
- **WHEN** one of the ticked objekts is in a set
- **THEN** Group as a set does not show, and Ungroup does

#### Scenario: Lists that take no sets
- **WHEN** the owner ticks objekts on a want list, a general list or a have list bound to no profile
- **THEN** Group as a set does not show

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
Wherever a set shows, it SHALL carry its label: "Set of 4", then "· $9.00" with a price, or "· wants 6" with a number other than its size. On a have list, a set with no number SHALL want what its objekts' own ratios add up to, the number the offer page asks for, and SHALL show no ratio chip. Its objekts' own prices and ratios SHALL not show beside it. They SHALL be kept, and show again after Ungroup.

#### Scenario: On a sale list
- **WHEN** a visitor opens "spares", where Lynn 101Z has its own price of $3.00 and is in a set of 4 at $9.00
- **THEN** the set's tile reads "Set of 4 · $9.00", and $3.00 shows nowhere

#### Scenario: An even swap
- **WHEN** a set of 4 has 4 as the number wanted
- **THEN** its label reads "Set of 4", as a 1:1 ratio shows no chip on a loose objekt

#### Scenario: No number, but a ratio on an objekt
- **WHEN** a set of 4 has no number, and one of its objekts has a ratio of 2
- **THEN** it reads "Set of 4 · wants 5" on the list, on a post and in the picker, and the offer page says "They ask 5 for these"

#### Scenario: After Ungroup
- **WHEN** the owner ungroups the set at $9.00
- **THEN** Lynn 101Z shows $3.00 again

### Requirement: Set name
Wherever a set shows as one tile, card or row, it SHALL carry a name made from its objekts, above its label. One member's set SHALL read as the member and the numbers, an unbroken run as a range, and past two runs a count of the rest. Members who each have the same numbers, in one or two runs, SHALL read as how many members and those numbers. Any other set SHALL read as its first objekt and a count of the rest. The owner types nothing, and every page SHALL show the same name.

#### Scenario: One member, one run
- **WHEN** a set holds Lynn A2 101Z, 102Z, 103Z and 104Z
- **THEN** it is named "Lynn A2 101Z–104Z", with "Set of 4 · $9.00" below

#### Scenario: More than two runs
- **WHEN** a set holds DaHyun E317Z to 320Z, 333Z, 338Z, 341Z and 345Z
- **THEN** it is named "DaHyun E317Z–320Z, 333Z +3"

#### Scenario: Several members, same numbers
- **WHEN** a set holds D324Z to 326Z of each of four members
- **THEN** it is named "4 members, D324Z–326Z"

#### Scenario: Any other mix
- **WHEN** a set holds Lynn B2 361Z, Mayu B2 343Z and Mayu B2 344Z
- **THEN** it is named "Lynn B2 361Z +2"

#### Scenario: Two sets at the same price
- **WHEN** a post shows a set of Lynn and a set of Mayu, both of 4 at $9.00
- **THEN** their names tell them apart without opening either

#### Scenario: One objekt left the set
- **WHEN** a set of 4 is missing Lynn A2 104Z, which left the list
- **THEN** Fix sets names it "Lynn A2 101Z–103Z", with "Set of 4 · 1 missing" below

### Requirement: Sets on the list page
A list page SHALL show its sets in a block of their own above its loose objekts, each as the tile a Trade post shows. With any set, both parts SHALL have a heading and count. Past 8 sets, a button SHALL show the rest in place. An objekt in a set SHALL not show among the loose ones; a loose copy of the same collection SHALL. A tile SHALL open to the set's objekts, on a sale list their notes, as on loose cards, and for the owner Edit this set and Ungroup. The page's total SHALL count every objekt.

#### Scenario: Beside loose objekts
- **WHEN** a list holds 2 sets of 4 and 3 loose objekts
- **THEN** the page shows "Sets 2" with two named tiles, then "Loose 3" with three cards, and the total reads 11

#### Scenario: A visitor
- **WHEN** someone else opens a set's tile on that page
- **THEN** its objekts show, with neither Edit this set nor Ungroup

#### Scenario: Many sets
- **WHEN** a list holds 170 sets and some loose objekts
- **THEN** 8 tiles and "Show all 170 sets" stand above the loose ones, and pressing it shows the rest there, with focus on the first new tile

#### Scenario: Sorted or grouped
- **WHEN** the visitor picks another sort, or Group by Member
- **THEN** the loose objekts follow it, and the sets stay above them, the newest made first

#### Scenario: No sets
- **WHEN** a list holds no set, or a Compare is active
- **THEN** the page shows its objekts as before, with no heading for either part

#### Scenario: On a phone
- **WHEN** the page shows at 390 px
- **THEN** no name or label is cut, and the page does not scroll sideways

### Requirement: An objekt of a set in the objekt view
An objekt opened from a set on a list page SHALL say in its objekt view that this copy goes only as part of a set, with the set's name and label. Its owner's menu SHALL hold Edit this set, Ungroup and Remove from list. It SHALL offer no Select, since a set is ticked whole.

#### Scenario: A visitor looks closer
- **WHEN** a visitor opens Lynn A2 101Z from its set on "spares"
- **THEN** the view shows "Lynn A2 101Z–104Z" and "Set of 4 · $9.00", and says that this copy goes only as part of that set

### Requirement: Filters keep a set whole
On the list page and in All objekts, a set SHALL show whole while any of its objekts passes the filters and the search. As an exception to Show my matches, that toggle SHALL keep it whole too: the objekts that match come first in its pictures and are ringed where it is opened, and the total counts all of it. A set that holds only near matches SHALL show whole among those.

#### Scenario: Filtered to one number
- **WHEN** a visitor filters "spares" to 103Z, which only a set of 4 holds
- **THEN** the set's tile shows with its name and "Set of 4 · $9.00", and the total reads 4

#### Scenario: Show my matches
- **WHEN** a viewer who wants only Lynn 103Z turns on Show my matches
- **THEN** the set shows whole, Lynn 103Z is its front picture, and it alone is ringed where the set is opened

#### Scenario: Nothing of it passes
- **WHEN** no objekt of a set passes the filters
- **THEN** the set does not show, and with no loose objekt left either, the page says that nothing matches

### Requirement: Ticking a set
While objekts are being selected, a set's tile SHALL tick and untick all its objekts at once, on the list page and in All objekts. Part of a set SHALL not be ticked. Select all SHALL take every set that passes the filters, those not shown yet included. The count of ticks SHALL count objekts.

#### Scenario: A set and loose objekts
- **WHEN** the owner ticks a set of 4 and three loose objekts
- **THEN** the bar counts 7 and offers Ungroup, but not Group as a set

#### Scenario: Select all
- **WHEN** the owner of 170 sets of 4 and 20 loose objekts presses Select all with 8 tiles shown
- **THEN** the bar counts 700

### Requirement: One set per member
Group as a set SHALL offer One set, or One set per member: in each artist and season, every number ticked there makes a set of each member who has them all. Second copies SHALL make a second set when they hold every number again. One price or number SHALL apply to every set. The choice SHALL show only when it makes a set other than all the ticks, or would with one number fewer. When leaving out the number the fewest members have makes more sets, the dialog SHALL say so.

#### Scenario: Many members
- **WHEN** the owner ticks 184 objekts of 101Z to 104Z, of which 43 full sets can be made, picks One set per member and types 9
- **THEN** the button reads "Make 43 sets", and pressing it makes 43 sets of 4 at $9.00 each

#### Scenario: Two seasons
- **WHEN** three members each have 101Z to 104Z ticked in two seasons
- **THEN** it makes 6 sets of 4, one for each member and season

#### Scenario: Two artists
- **WHEN** a member of one artist has 101Z and 102Z ticked, and a member of another artist 103Z and 104Z
- **THEN** it makes one set of 2 for each

#### Scenario: Members with different numbers
- **WHEN** YeJoon W26 101Z to 109Z and EunSoo W26 101Z to 104Z are ticked
- **THEN** it makes YeJoon's set of 9 and names EunSoo's four as staying loose, so that they can be grouped next at a price of their own

#### Scenario: One stray tick
- **WHEN** the owner ticks six numbers that 24 members each hold, and one 201A of the same season
- **THEN** the dialog names 1 set of 7, counts 138 that stay loose, and says that 1 member has 201A and that there are 24 sets without it

#### Scenario: One member
- **WHEN** only Lynn A2 101Z to 104Z are ticked
- **THEN** no choice shows, and the button reads "Make 1 set"

#### Scenario: Too many for one set
- **WHEN** 700 objekts are ticked
- **THEN** One set can't be picked, a line says that a set holds at most 200, and One set per member is picked when it makes any

### Requirement: Sets are named before they are made
Before it writes anything, Group as a set SHALL list every set it will make, by name and label, and name the objekts that stay loose, the first 12 with a count of the rest. Its button SHALL say how many sets it makes, and SHALL be disabled at none.

#### Scenario: Two members
- **WHEN** the owner ticks 101Z to 104Z of YeJoon and of EunSoo and picks One set per member
- **THEN** the dialog lists "YeJoon W26 101Z–104Z" and "EunSoo W26 101Z–104Z", each "Set of 4", and the button reads "Make 2 sets"

#### Scenario: One set of both
- **WHEN** the owner picks One set for the same ticks
- **THEN** the dialog lists "2 members, W26 101Z–104Z", "Set of 8", and the button reads "Make 1 set"

#### Scenario: Nothing stays loose
- **WHEN** every ticked objekt goes into a set
- **THEN** the dialog says nothing about loose objekts

### Requirement: Change or ungroup a set
From an opened set, or from the menu of any objekt in it, the owner SHALL reach Edit this set, which changes its price or number, and Ungroup, which makes its objekts loose and removes the set. Ungroup SHALL also show for ticked objekts while any of them is in a set, and SHALL take apart each set they belong to. Both SHALL bump nothing.

#### Scenario: Change the price
- **WHEN** the owner opens Edit this set on Lynn 101Z and types 8
- **THEN** all four objekts read "Set of 4 · $8.00"

#### Scenario: Left blank
- **WHEN** the owner opens Edit this set on a set of 4 with no number, whose objekts' own ratios add up to 5
- **THEN** the field is blank, and a line says that left blank it wants 5

#### Scenario: Ungroup from one objekt
- **WHEN** the owner presses Ungroup in Lynn 101Z's menu and confirms
- **THEN** all four objekts are loose and still on the list

### Requirement: Ungroup asks first
Before Ungroup changes anything, on the list page or in the composer, a dialog SHALL ask. For one set it SHALL show its name and label; for more, how many sets it takes apart, on its button too. It SHALL say that the objekts stay on the list and can then be asked for one by one, and that the sets' prices or numbers are not kept, when any has one. Cancel SHALL change nothing and keep the ticks. Ungroup inside Fix sets SHALL not ask again, since its row already shows the one set.

#### Scenario: Every set at once
- **WHEN** the owner of a list with 170 sets presses Select all, then Ungroup
- **THEN** the dialog asks "Ungroup 170 sets?" and says the numbers wanted are not kept, and no set changes until the owner confirms

#### Scenario: From one objekt
- **WHEN** the owner opens Lynn A2 101Z, which is in a set of 4 at $9.00, and presses Ungroup in its menu
- **THEN** the dialog shows "Lynn A2 101Z–104Z" and "Set of 4 · $9.00", so the owner sees that all four go loose

#### Scenario: Cancel
- **WHEN** the owner presses Cancel
- **THEN** every set, price and tick is as before, and focus returns to what opened the dialog

#### Scenario: Nothing to lose
- **WHEN** none of the sets has a price or a number
- **THEN** the dialog says nothing about prices or numbers

### Requirement: Price and ratio of an objekt in a set
Set price and Set ratio SHALL not show in the menu of an objekt in a set. For several ticked objekts they SHALL change only the loose ones, the dialog SHALL count only those, and they SHALL not show when none is loose.

#### Scenario: Mixed ticks
- **WHEN** the owner ticks 3 loose objekts and 4 of a set, and sets a price of $5.00
- **THEN** the dialog says 3 objekts, the 3 loose ones read $5.00, and the set is unchanged

### Requirement: A set missing an objekt
A set SHALL count as missing an objekt when fewer of its objekts than it was made with are still on the list, held by one of the owner's linked profiles and transferable. Its label SHALL then read "Set of 4 · 1 missing" for the owner, and an objekt that can't be traded SHALL be dimmed where it is opened. Visitors to the list page SHALL see none of its objekts. One line above the list SHALL tell the owner how many sets are missing objekts, with Fix sets. A set with nothing left SHALL not count.

#### Scenario: One objekt was sent away
- **WHEN** the owner sends Lynn 103Z to someone else
- **THEN** the owner sees "Set of 4 · 1 missing" on the set's tile and "1 set is missing an objekt. People can't see it.", and a visitor sees neither the set nor the other three

#### Scenario: It comes back
- **WHEN** Lynn 103Z is still on the list and returns to the owner's profile, transferable
- **THEN** the set shows again to everyone, with nothing to press

#### Scenario: The whole set was sold
- **WHEN** all four objekts were sent to a buyer
- **THEN** the line does not count that set

### Requirement: Fix a set missing an objekt
For each set missing objekts, Fix sets SHALL name those still on the list that can't be traded, and count those no longer on it. With two or more left it SHALL offer Keep as a set of the number left, with the set's price or number filled in, to keep or change. It SHALL always offer Ungroup. Keeping SHALL make loose any objekt still on the list that can't be traded. If what is left changed since the owner looked, nothing SHALL change and the message SHALL say to refresh and try again.

#### Scenario: Keep three
- **WHEN** the owner finds 9.00 filled in for "Set of 4 · 1 missing" at $9.00 and presses Keep as a set of 3
- **THEN** it reads "Set of 3 · $9.00", and visitors see it again

#### Scenario: Less for three
- **WHEN** the owner types 7 over that 9.00 before pressing Keep as a set of 3
- **THEN** it reads "Set of 3 · $7.00"

#### Scenario: An even swap
- **WHEN** a set of 4 with 4 as its number wanted is missing one
- **THEN** 3 is filled in, and keeping it makes a set that reads "Set of 3"

#### Scenario: Which one is gone
- **WHEN** Lynn 103Z is still on the list but was sent to someone else, and Lynn 104Z was removed from the list
- **THEN** the set's row names Lynn 103Z as one that can't be traded now, and says that 1 is no longer on the list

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

#### Scenario: Discord text of a filtered list
- **WHEN** the list is filtered to Lynn 103Z, which is in a set of 4, and its Discord text is made
- **THEN** the text holds Lynn 103Z alone, though the page shows the whole set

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
A card on the list page whose entry has a ratio, its own or the list's, SHALL show it as a chip, unless it is in a set (see Set label); for the owner, a ratio followed from the list SHALL look apart from one set on the entry. The owner SHALL read "You ask N for this" (have) or "You'd give N for this" (want) as the chip's accessible name and tooltip. Everyone else, signed out too, SHALL read "They ask N for this" or "They'd give N for this".

#### Scenario: Owner and visitor
- **WHEN** "spares" holds Lynn SCO with ratio 2
- **THEN** its card shows a "1:2" chip, named "You ask 2 for this" for the owner and "They ask 2 for this" for anyone else
