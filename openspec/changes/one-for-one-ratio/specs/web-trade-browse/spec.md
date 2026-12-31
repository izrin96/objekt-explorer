# Spec Delta

## ADDED Requirements

### Requirement: Posts saved with no ratio
A post saved with no ratio before 1 and 1 was a ratio SHALL have none, whether or not its owner had typed 1 and 1, until its owner sets one. A save that a page opened before then sends for "no ratio" SHALL never give a post the ratio 1 for 1.

#### Scenario: Saved before
- **WHEN** a post was saved with 1 and 1 before 1 for 1 was a ratio
- **THEN** it shows no badge, its composer offers Add ratio, and no offer on it is refused for giving too few

#### Scenario: Renamed after
- **WHEN** the owner of that post opens Edit post, changes only the name and saves
- **THEN** it still has no ratio

#### Scenario: Set after
- **WHEN** the owner activates Add ratio and saves with 1 and 1
- **THEN** the post shows "1:1"

#### Scenario: A tab from before
- **WHEN** a page opened before 1 for 1 was a ratio saves a post without a ratio
- **THEN** the post has none

#### Scenario: A tab from before, on a post at 1 for 1
- **WHEN** such a page saves another change to a post that has the ratio 1 for 1 by now
- **THEN** the post has no ratio after it: that page can't say which of the two it means, and no offer is refused by mistake

## MODIFIED Requirements

### Requirement: One ratio for a post
A Swap post SHALL be able to carry one ratio, two whole numbers from 1 to 99: any so many of the owner's objekts for so many of the other's, either way. The numbers SHALL stay as typed, never reduced. 1 and 1 SHALL be a ratio like any other. Every objekt and rule on both sides SHALL follow it unless it has its own ratio (see `web-lists` Trade ratio) or is in a set. It SHALL change no match, count, ring or alert. New offers SHALL meet it (see `web-trade-offers`).

#### Scenario: Swap in fours
- **WHEN** the owner gives a post the ratio 4 for 4
- **THEN** the post shows "4:4", named "Any 4 for 4 of yours"

#### Scenario: Not reduced
- **WHEN** the owner gives a post the ratio 6 for 2
- **THEN** the post shows "6:2", named "Any 6 for 2 of yours"

#### Scenario: One for one
- **WHEN** the owner activates Add ratio and saves with 1 and 1
- **THEN** the post shows "1:1", named "Any 1 for 1 of yours"

#### Scenario: None added
- **WHEN** the owner posts without activating Add ratio
- **THEN** the post has no ratio and shows no badge

#### Scenario: An offer below it
- **WHEN** a post trades any 1 for 2, and someone's first offer asks for 1 and gives 1
- **THEN** the offer is refused, while the post matches and alerts as it would without a ratio

#### Scenario: A set beside it
- **WHEN** a post at any 3 for 1 holds a set of 4 that wants 6
- **THEN** the set still reads "Set of 4 · wants 6"

### Requirement: Ratio line in the composer
On a Swap post, with Has, Wants or both, the preview SHALL offer Add ratio above its sides. It SHALL open one line, "I give [1]" and "I get [1]", with two number fields and Remove ratio. The line SHALL be saved with Post or Save, never at once. An emptied field SHALL count as 1, also when both are empty; only Remove ratio takes the ratio away. A Sell or Buy post SHALL offer no line, since its deal is its price or the money it pays, also when it takes swaps.

#### Scenario: Most posts
- **WHEN** the viewer opens New post
- **THEN** one quiet Add ratio shows and no number field

#### Scenario: Add a ratio
- **WHEN** the viewer activates Add ratio, types 2 and 1, and posts
- **THEN** the post shows "2:1", named "Any 2 for 1 of yours" on Trade

#### Scenario: As others see it
- **WHEN** the line reads "I give 2, I get 1"
- **THEN** the badge "2:1" shows with it, and at 1 and 1 "1:1" does

#### Scenario: Only Wants
- **WHEN** the viewer picks Swap with only Wants
- **THEN** Add ratio shows there too

#### Scenario: Remove
- **WHEN** the viewer edits that post, activates Remove ratio and saves
- **THEN** the post has no ratio, and Add ratio shows again in its composer

#### Scenario: Would also pay
- **WHEN** the viewer turns on "I'd also pay" on a Swap post at any 2 for 1
- **THEN** the line stays

#### Scenario: Switched to Sell
- **WHEN** the viewer switches a Swap post at any 2 for 1 to Sell and saves
- **THEN** the line goes, and the Sell post carries no ratio

#### Scenario: Screen reader
- **WHEN** a screen reader user reaches the two fields
- **THEN** they are read as "I give" and "I get", and each button as one fewer or one more of it

#### Scenario: Left as it opens
- **WHEN** the viewer activates Add ratio, changes neither number, and posts
- **THEN** "1:1" and the text about what offers must give showed with the fields from the start, and the post trades any 1 for 1

#### Scenario: Both fields emptied
- **WHEN** the viewer empties both fields and posts
- **THEN** the post trades any 1 for 1, as the badge beside the fields said

#### Scenario: Added in Edit post
- **WHEN** the owner of a post with no ratio opens Edit post and activates Add ratio
- **THEN** Save is enabled at 1 and 1, and disabled again after Remove ratio

### Requirement: What the ratio does, in the composer
Under the composer's ratio line, one line of text SHALL say what a ratio does: "Offers must give at least {get} for any {give} of yours, or pay a top-up." It SHALL follow the two numbers as they are typed, an empty field counting as 1, and a screen reader SHALL hear it with the fields. It SHALL show at 1 and 1 as at any ratio. It SHALL not show with no ratio, or on a post with only Wants, where no offer is held to the ratio.

#### Scenario: Two for one
- **WHEN** the line reads "I give 2, I get 1"
- **THEN** the text reads "Offers must give at least 1 for any 2 of yours, or pay a top-up."

#### Scenario: One for one
- **WHEN** the owner activates Add ratio and the line reads "I give 1, I get 1"
- **THEN** the text reads "Offers must give at least 1 for any 1 of yours, or pay a top-up."

#### Scenario: Typed the wrong way round
- **WHEN** the owner wants 2 for each of theirs and types "I give 2, I get 1"
- **THEN** the text tells them that offers need to give only 1 for any 2

#### Scenario: No ratio
- **WHEN** the owner has added no ratio, or removes it
- **THEN** the text does not show

#### Scenario: Only Wants
- **WHEN** the post is a Swap post with only Wants and the line reads "I give 2, I get 1"
- **THEN** the text does not show

#### Scenario: A post from before
- **WHEN** the owner opens a post that keeps a ratio on each side
- **THEN** the text does not show until they activate Set one ratio
