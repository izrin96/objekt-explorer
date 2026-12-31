# Spec Delta

## ADDED Requirements

### Requirement: The ratio a list goes by
While a have or want list is on Trade in a Swap post, the list SHALL go by the post's ratio, or by none when its owner gave the post none, in place of its own "Ratio for all". It keeps its own number, which SHALL show nowhere and go into no copy or export meanwhile. It SHALL apply again once the list is on Trade in no Swap post. A post that has never said its ratio (see `web-trade-browse` Posts from before the one ratio) SHALL leave the list's own in force.

#### Scenario: In a post with a ratio
- **WHEN** have list "spares" has "Ratio for all" 2 and is on Trade in a Swap post whose ratio is any 3 for 1
- **THEN** its page reads "Any 3 for 1 of yours", and "for 2" shows nowhere

#### Scenario: The post said none
- **WHEN** "spares", with "Ratio for all" 2, is on Trade in a Swap post whose owner removed the ratio
- **THEN** no ratio shows for "spares", on its page or on Trade

#### Scenario: The post is deleted
- **WHEN** the owner deletes that post and "spares" stays on `/list`
- **THEN** "spares" goes by its own "Ratio for all" 2 again, and the post's ratio is gone

#### Scenario: Taken off Trade
- **WHEN** the owner takes that post off Trade
- **THEN** "spares" goes by its own "Ratio for all" 2, and posting the post again brings the post's ratio back

### Requirement: A list's ratio is set on its post
The Edit form of a have or want list on Trade in a Swap post SHALL offer no "Ratio for all". It SHALL show the post's ratio in words, "Any 2 of mine for 1 of theirs", or that the post has none, beside the form's Edit post (see Trade line in the list form). On the list page a post's ratio SHALL show under the list's name as a link to the post, "Any 2 for 1 of yours", to everyone.

#### Scenario: Owner opens Edit
- **WHEN** the owner edits "spares", on Trade in a Swap post at any 2 for 1
- **THEN** the form reads "Any 2 of mine for 1 of theirs", says it is set on the post, and offers Edit post in place of a ratio field

#### Scenario: Visitor on the list page
- **WHEN** a visitor opens the page of "spares"
- **THEN** "Any 2 for 1 of yours" shows under its name, and activating it opens the post

#### Scenario: Post with no ratio
- **WHEN** "spares" is on Trade in a Swap post with no ratio
- **THEN** its page shows no line about a ratio

#### Scenario: In a Sell or Buy post
- **WHEN** want list "binary hunt" is in a Sell post that takes swaps
- **THEN** its Edit form keeps "Ratio for all"

### Requirement: Ratio fields in words
Wherever an owner sets a ratio, it SHALL be a number field inside its sentence, taking 1 to 99: "For any 1 of mine, I get [2]" for a have list, "For any 1 of theirs, I give [2]" for a want list, "For this one, I get [2]" for one have objekt, "For this one, I give [2]" for one wanted, "For one of these, I give [2]" for a rule. For several objekts it SHALL say "each of these". "me:you" SHALL show nowhere.

#### Scenario: One objekt of a have list
- **WHEN** the owner opens Set ratio for Lynn 312Z on "spares"
- **THEN** the dialog reads "For this one, I get [ ]", with an empty field

#### Scenario: Several
- **WHEN** the owner opens Set ratio for three selected objekts of want list "binary hunt"
- **THEN** the dialog reads "For each of these, I give [ ]"

#### Scenario: High-value objekt
- **WHEN** the owner types 20 for Lynn 312Z and saves
- **THEN** Lynn 312Z reads "1:20"

#### Scenario: Too high
- **WHEN** the owner types 120
- **THEN** the field goes back to 99

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches the field
- **THEN** it is read with the whole sentence, as "For this one, I get how many"

### Requirement: Around a ratio field
Each ratio field, and the number a set of a have list wants ("For this set, I get [6]", or "For each set" when it makes several), SHALL have a minus and a plus button that stop at its limits. The minus button SHALL do nothing on an empty field. A ratio of the entry's own SHALL show beside its field as the chip others will see. Where the entry can follow a ratio, an empty field SHALL say which and show it beside the field in a dashed outline, and a filled one SHALL offer to follow it again.

#### Scenario: Follows the post
- **WHEN** the owner opens Set ratio for an objekt that follows its post's 1:2
- **THEN** the field is empty, with "Same as the post, 1:2." under it

#### Scenario: Back to the post
- **WHEN** the owner sets it to 3 and then activates "Use the post's 1:2"
- **THEN** the field is empty and focused, and saving leaves the objekt with no ratio of its own

#### Scenario: Buttons on an empty field
- **WHEN** the owner presses plus twice on an empty field
- **THEN** it reads 1, then 2

### Requirement: What a set's number means
The field for the number a set of a have list wants SHALL show the set's size and that number beside it, "2:3". An empty field SHALL say what the set then wants, as many as it holds or its objekts' own ratios added up, and show it in a dashed outline.

#### Scenario: A set with no number
- **WHEN** the owner opens Edit this set on a set of 2 with no number, whose objekts have no ratio
- **THEN** the field is empty, with "2:2" beside it in a dashed outline and "Empty is an even swap, 2 for 2." under it

#### Scenario: A set with a number
- **WHEN** the owner presses plus until it reads 3
- **THEN** "2:3" shows beside it, and saving labels the set "Set of 2 · wants 3"

#### Scenario: Several sets at once
- **WHEN** the owner groups objekts into three sets with no ratio on any objekt
- **THEN** the field reads "For each set, I get [ ]" with no badge, and "Empty is an even swap for each set." under it

### Requirement: One for one as its own ratio
An objekt or rule SHALL be able to have 1 as its own ratio where it would else follow a ratio, the post's or the list's. It then SHALL be one for one, and show as "1:1". Where there is no ratio to follow, 1 SHALL save as no ratio and show nothing.

#### Scenario: Under a post's ratio
- **WHEN** "spares" is on Trade at any 3 for 1 and the owner gives Lynn 312Z the ratio 1
- **THEN** Lynn 312Z reads "1:1" and goes one for one, and the rest follow the post

#### Scenario: Nothing to follow
- **WHEN** "spares" is in no post and has no "Ratio for all", and the owner types 1 for Lynn 312Z
- **THEN** Lynn 312Z has no ratio and shows no chip

#### Scenario: The post's ratio goes
- **WHEN** the owner then removes the ratio from the post
- **THEN** Lynn 312Z shows no chip

## MODIFIED Requirements

### Requirement: Trade ratio
An entry of a have or want list, and a want-list rule, SHALL carry its own trade ratio, a whole number from 1 to 99, or none. On a have entry it is how many the owner asks for one copy, shown as "1:N"; on a want entry or rule, how many the owner would give for one, shown as "N:1". It SHALL replace the ratio of the post or list; the two SHALL never multiply. A ratio SHALL never change what a list, entry or rule matches, nor any count, ranking or alert. Sale and general lists SHALL carry no ratio.

#### Scenario: Have entry asks two
- **WHEN** the owner of have list "spares" sets ratio 2 on their Lynn SCO
- **THEN** the entry reads "1:2", and every match count that includes it is unchanged

#### Scenario: Want rule gives two
- **WHEN** the owner sets ratio 2 on the rule "any Cream02 SCO"
- **THEN** the rule reads "2:1", and it wants the same collections as before

#### Scenario: Not on a sale list
- **WHEN** a request sets a ratio on an entry of sale list "binary sale"
- **THEN** it is refused, and the entry is unchanged

#### Scenario: Out of range
- **WHEN** a request sets ratio 0, or 100, on a have entry
- **THEN** it is refused

### Requirement: Ratio for the whole list
A have or want list SHALL carry its own ratio, from 2 to 99 or none, which every entry and rule of the list without its own ratio SHALL follow, unless a post's ratio applies (see The ratio a list goes by). The owner of a list in no Swap post SHALL set it as "Ratio for all" in the list's Edit form, in words (see Ratio fields in words). An empty field, or 1, SHALL be none. Saving the form from a tab opened before ratios existed SHALL keep the list's ratio.

#### Scenario: Everything follows the list
- **WHEN** the owner sets "Ratio for all" on have list "spares", in no post, to 2, and Lynn SCO has its own ratio 3
- **THEN** every other entry of "spares" reads "1:2", and Lynn SCO reads "1:3"

#### Scenario: Rules follow too
- **WHEN** want list "binary hunt", in no post, has "Ratio for all" 2 and the rule CC366 has none of its own
- **THEN** the rule reads "2:1"

#### Scenario: Old tab saves the form
- **WHEN** a tab opened before ratios existed saves the edit form of "spares", whose ratio is 2
- **THEN** "spares" still has ratio 2

### Requirement: Set ratio
The owner of a have or want list SHALL be able to set or clear the ratio of one or more selected entries from the list page, through a Set ratio action beside the other entry actions, typing 1 to 99. An empty field SHALL clear it, so that the entry follows its post or list. The entries a rule keeps SHALL take their ratio from the rule only, so Set ratio SHALL leave them out, as it does objekts in a set. Setting a ratio SHALL NOT count as a bump of the list.

#### Scenario: Several at once
- **WHEN** the owner selects three entries of "spares" and sets ratio 3
- **THEN** each of the three reads "1:3", and the list's place in the Trade feed is unchanged

#### Scenario: Clear
- **WHEN** the owner empties the field on an entry that read "1:3", on a list with no ratio to follow
- **THEN** the entry shows no ratio

#### Scenario: Visitor
- **WHEN** someone else opens "spares"
- **THEN** no Set ratio action shows

### Requirement: Ratio on rules
The Add rule and Edit rule dialogs SHALL offer a ratio of the rule's own, an empty field by default (see Ratio fields in words), and the Rules strip SHALL show a rule's ratio beside its label. Editing a rule without touching its ratio SHALL keep the ratio, including an edit sent by a tab opened before ratios existed.

#### Scenario: Add a rule with a ratio
- **WHEN** the owner adds the rule CC366, any member, with ratio 2
- **THEN** the rule's tile in the Rules strip reads "Any CC366" with "2:1"

#### Scenario: Old tab edits a rule
- **WHEN** a tab opened before ratios existed edits the members of a rule whose ratio is 2
- **THEN** the rule's ratio is still 2

### Requirement: Ratio on the list page
A card on the list page whose entry has a ratio, its own or its list's "Ratio for all", SHALL show it as a chip, unless it is in a set (see Set label) or follows its post's ratio. For the owner, one followed from the list SHALL look apart from the entry's own. The chip's accessible name and tooltip SHALL read "This one for N of theirs" (have) or "N of mine for this one" (want) for the owner, and "{objekt} for N of yours" or "N of mine for your {objekt}" for everyone else.

#### Scenario: Owner and visitor
- **WHEN** "spares" holds Lynn SCO with ratio 2
- **THEN** its card shows a "1:2" chip, named "This one for 2 of theirs" for the owner and "Lynn SCO for 2 of yours" for anyone else

#### Scenario: Following the post
- **WHEN** "spares" is on Trade at any 3 for 1, Lynn SCO has its own ratio 10 and SeoYeon 204Z has none
- **THEN** Lynn SCO's card shows "1:10" and SeoYeon 204Z's shows no chip

### Requirement: Ratio in copies and exports
Copy as new list SHALL keep each entry's own ratio, and the "Ratio for all" the list goes by, when the copy has the same list type as its source, and drop them otherwise. A rule SHALL keep its ratio in a copy. Turn into objekts SHALL give the rule's ratio to each objekt it adds. The CSV export's `ratio` column SHALL carry, for entries and rule rows, their own ratio, else that "Ratio for all", else nothing. A post's ratio SHALL go into neither. The Discord format SHALL NOT show ratios.

#### Scenario: Same type keeps it
- **WHEN** the owner copies have list "spares", whose Lynn SCO reads "1:2", as a new have list
- **THEN** the copy's Lynn SCO reads "1:2"

#### Scenario: Other type drops it
- **WHEN** the owner copies "spares" as a want list
- **THEN** no entry of the copy has a ratio

#### Scenario: Turn into objekts
- **WHEN** the owner turns the rule CC366 with ratio 2 into objekts
- **THEN** each objekt it adds reads "2:1"

#### Scenario: CSV
- **WHEN** the owner exports "spares" as CSV
- **THEN** the Lynn SCO row has `2` in the `ratio` column, and rows with no ratio leave it empty

#### Scenario: CSV of a list in a post
- **WHEN** "spares" is on Trade at any 3 for 1, its Lynn SCO has its own ratio 10, and the owner exports it as CSV
- **THEN** the Lynn SCO row has `10` in the `ratio` column, and every other row leaves it empty

### Requirement: Import values
On a sale list, import SHALL set each row's `price`, `is_qyop` and `note` on its entry, in the list's own currency. On a have or want list it SHALL set `ratio`, 1 to 99, leaving the entry to follow its post or list where it is blank, or the "Ratio for all" the list goes by. A 1 with nothing to follow SHALL be none. A filled column the list's type does not use SHALL be ignored and named once in the preview. A note SHALL lose the apostrophe the export puts before a formula character.

#### Scenario: Prices per row
- **WHEN** two rows of an import into a sale list have prices 5000 and 1,250.50
- **THEN** their entries are priced 5000 and 1250.5 in the list's currency

#### Scenario: Price on a want list
- **WHEN** the owner imports a file with a filled `price` column into a want list
- **THEN** its objekts are added, and the preview says once that `price` was not used

#### Scenario: Ratio for all
- **WHEN** a have list in no post whose Ratio for all is 2 imports a row with ratio 2 and a row with ratio 3
- **THEN** the first entry follows the list and the second has its own ratio of 3

#### Scenario: Ratio out of range
- **WHEN** a row of an import into a have list has ratio 120
- **THEN** the row is reported with "Ratio must be 1 to 99" and left out

#### Scenario: Formula guard
- **WHEN** a note was exported as `'=1+1` and is imported into a sale list
- **THEN** the entry's note is `=1+1`

### Requirement: Set label
Wherever a set shows, it SHALL carry its label: "Set of 4", then "· $9.00" with a price, or "· wants 6" with a number other than its size. On a have list, a set with no number SHALL want what its objekts' own ratios add up to, the number the offer page asks for, and SHALL show no ratio chip. The ratio of the list's post SHALL not count in it: a set is its own deal. Its objekts' own prices and ratios SHALL not show beside it. They SHALL be kept, and show again after Ungroup.

#### Scenario: On a sale list
- **WHEN** a visitor opens "spares", where Lynn 101Z has its own price of $3.00 and is in a set of 4 at $9.00
- **THEN** the set's tile reads "Set of 4 · $9.00", and $3.00 shows nowhere

#### Scenario: An even swap
- **WHEN** a set of 4 has 4 as the number wanted
- **THEN** its label reads "Set of 4", as a 1:1 ratio shows no chip on a loose objekt

#### Scenario: No number, but a ratio on an objekt
- **WHEN** a set of 4 has no number, and one of its objekts has a ratio of 2
- **THEN** it reads "Set of 4 · wants 5" on the list, on a post and in the picker, and the offer page says "These for 5 of yours."

#### Scenario: In a post with a ratio
- **WHEN** a set of 4 with no number is on a have list whose post trades any 3 for 1
- **THEN** it reads "Set of 4", and nothing on it follows the post's ratio

#### Scenario: After Ungroup
- **WHEN** the owner ungroups the set at $9.00
- **THEN** Lynn 101Z shows $3.00 again

## REMOVED Requirements

### Requirement: Order of a ratio's numbers
**Reason**: The sentence around the field says whose number is whose, so "me:you" is no longer needed.

**Migration**: See Ratio fields in words. Stored ratios are unchanged.
