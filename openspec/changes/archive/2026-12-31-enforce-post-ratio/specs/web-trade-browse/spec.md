# Spec Delta

## ADDED Requirements

### Requirement: What the ratio does, in the composer
Under the composer's ratio line, one line of text SHALL say what a ratio does: "Offers must give at least {get} for any {give} of yours, or pay a top-up." It SHALL follow the two numbers as they are typed, an empty field counting as 1, and a screen reader SHALL hear it with the fields. It SHALL not show at 1 and 1, or on a post with only Wants, where no offer is held to the ratio.

#### Scenario: Two for one
- **WHEN** the line reads "I give 2, I get 1"
- **THEN** the text reads "Offers must give at least 1 for any 2 of yours, or pay a top-up."

#### Scenario: Typed the wrong way round
- **WHEN** the owner wants 2 for each of theirs and types "I give 2, I get 1"
- **THEN** the text tells them that offers need to give only 1 for any 2

#### Scenario: No ratio
- **WHEN** both numbers are 1, or the owner removes the ratio
- **THEN** the text does not show

#### Scenario: Only Wants
- **WHEN** the post is a Swap post with only Wants and the line reads "I give 2, I get 1"
- **THEN** the text does not show

#### Scenario: A post from before
- **WHEN** the owner opens a post that keeps a ratio on each side
- **THEN** the text does not show until they activate Set one ratio

## MODIFIED Requirements

### Requirement: One ratio for a post
A Swap post SHALL be able to carry one ratio, two whole numbers from 1 to 99: any so many of the owner's objekts for so many of the other's, either way. The numbers SHALL stay as typed, never reduced. Only 1 and 1 SHALL be no ratio. Every objekt and rule on both sides SHALL follow it unless it has its own ratio (see `web-lists` Trade ratio) or is in a set. It SHALL change no match, count, ring or alert. New offers SHALL meet it (see `web-trade-offers`).

#### Scenario: Swap in fours
- **WHEN** the owner gives a post the ratio 4 for 4
- **THEN** the post shows "4:4", named "Any 4 for 4 of yours"

#### Scenario: Not reduced
- **WHEN** the owner gives a post the ratio 6 for 2
- **THEN** the post shows "6:2", named "Any 6 for 2 of yours"

#### Scenario: One for one
- **WHEN** the owner types 1 and 1 and saves
- **THEN** the post has no ratio and shows no badge

#### Scenario: An offer below it
- **WHEN** a post trades any 1 for 2, and someone's first offer asks for 1 and gives 1
- **THEN** the offer is refused, while the post matches and alerts as it would without a ratio

#### Scenario: A set beside it
- **WHEN** a post at any 3 for 1 holds a set of 4 that wants 6
- **THEN** the set still reads "Set of 4 · wants 6"
