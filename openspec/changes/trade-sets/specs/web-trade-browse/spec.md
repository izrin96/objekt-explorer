# Spec Delta

## ADDED Requirements

### Requirement: Set tile on a post
A have or sale strip SHALL show each set as one tile, before the loose objekts: up to four of its thumbnails and its label, "Set of 4 · $9.00", "Set of 4 for 4" or "Set of 4". Its objekts SHALL not show again as tiles of their own; a loose copy of the same collection SHALL. A strip SHALL show a few sets and say how many more there are, which opens the "+N" sheet. Counts of the side's copies SHALL include the objekts in sets.

#### Scenario: Beside loose objekts
- **WHEN** rin.trades's sale list "spares" holds a set of 4 at $9.00 and three loose objekts
- **THEN** the strip shows one tile "Set of 4 · $9.00", then three objekt tiles

#### Scenario: The same collection loose
- **WHEN** Lynn 101Z is in the set and a second copy of it is loose
- **THEN** the strip shows the set tile and a Lynn 101Z tile with a quantity of 1

#### Scenario: The whole post is one set
- **WHEN** every objekt of the list is in one set of 21
- **THEN** the strip shows one tile, "Set of 21", and the post is listed as any other

#### Scenario: Someone browsing with a phone
- **WHEN** a strip with sets shows at 390 px
- **THEN** the tiles wrap, no label is cut, and the page does not scroll sideways

### Requirement: Opening a set
Activating a set tile SHALL show all its objekts and say that they go together. On another person's post, wherever that post offers an enabled Make offer on this post, it SHALL offer Make offer for this set. On a sale post that button SHALL read "Buy for {price}", or "Name your price" when the set has no price, a price of 0, or its list no currency. It opens the offer page with the whole set asked for. The owner SHALL see no such button.

#### Scenario: Buy a set
- **WHEN** a signed-in user opens "Set of 4 · $9.00" on "spares" and presses "Buy for $9.00"
- **THEN** the offer page opens on "spares" with the four objekts under You get as one set

#### Scenario: A set of more objekts than fit
- **WHEN** a set of 60 is opened from a strip
- **THEN** its first objekts show with a count of the rest, which opens the "+N" sheet, where all 60 can be seen

### Requirement: Sets in the "+N" sheet
The "+N" sheet of a side SHALL show its sets above its objekts, with the same tiles, and SHALL load all of them with its first page. Its matched tab SHALL hold the ringed sets beside the ringed objekts.

#### Scenario: Many sets
- **WHEN** a side holds 175 sets of 4
- **THEN** the sheet lists 175 set tiles, and the strip showed the first few with a count of the rest

### Requirement: Matches inside a set
Any one objekt of a set SHALL match as a loose one does. A set that holds a match SHALL be ringed as a whole, or marked as a near match when it holds only near ones. A filter that keeps one objekt of a set SHALL keep the whole set.

#### Scenario: One of four is wanted
- **WHEN** the viewer wants only Lynn 103Z and a post shows it in a set of 4
- **THEN** the post counts one match, and the set's tile is ringed and comes first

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
The preview of a side that takes sets SHALL show them as the post will, before the loose objekts. All objekts SHALL offer Group as a set, Group by member and Ungroup for the same ticks and with the same dialogs as the list page, and Edit this set when every tick is in one set. A set's tile in the preview SHALL offer Edit this set and Ungroup. A set missing an objekt SHALL show there as left out of the post, with Fix sets.

#### Scenario: Group in All objekts
- **WHEN** the owner ticks 4 loose objekts of Has in All objekts and presses Group as a set
- **THEN** the preview shows them as one tile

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
