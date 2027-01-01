# web-compare Specification

## Purpose
Comparing a list against a profile's collection or another list on `apps/web`, to see what
is missing or what matches.

## Requirements

### Requirement: Compare on the URL
From a list the user SHALL choose a target (a profile by nickname or one of their lists)
and a mode (missing or matches); the choice SHALL live in `cmp_type`, `cmp_to` and
`cmp_mode` so the comparison survives reload and can be shared, and SHALL end when the
user clears it or opens another list. While comparing, a banner SHALL name the target and
mode, the grid SHALL show only the comparison result, and list edits SHALL remain available
to the owner.

#### Scenario: Missing against a profile
- **WHEN** the user compares a want list against a profile in missing mode
- **THEN** the URL carries the three parameters and the grid shows the entries that profile does not own

#### Scenario: Private target
- **WHEN** the target profile was private before this change and the viewer is not its owner
- **THEN** the comparison runs as for any profile

### Requirement: Pick one of your lists
With the target set to List, the Compare dialog SHALL offer a signed-in user a picker of their own lists, each shown with its type badge, leaving out the list being compared, and Other list…, which shows the field for a pasted link or ID. A user with no other list, or signed out, SHALL see the pasted field alone. While comparing against one of the viewer's own lists, the banner SHALL name the list by its name.

#### Scenario: Own list picked
- **WHEN** the owner of "binary hunt" opens Compare on it, sets the target to List, picks "spares" and compares
- **THEN** the URL carries `cmp_type=list` and `cmp_to` with the ID of "spares", and the banner names "spares"

#### Scenario: Other list
- **WHEN** the user picks Other list… and pastes a list's link
- **THEN** the comparison runs against that list, as a pasted link did before

#### Scenario: The list being compared
- **WHEN** the owner opens Compare on "binary hunt" and sets the target to List
- **THEN** the picker does not offer "binary hunt"

#### Scenario: No list of their own
- **WHEN** a signed-out visitor sets the target to List
- **THEN** the dialog shows only the field for a link or ID

### Requirement: Compare goes by version
When a list is compared with a profile or another list, an entry and a copy or entry of the same collection SHALL match only when their versions, Original or RS, are the same, or when one of the two names no version (see Entries that name no version). Missing SHALL show the entries nothing matches, and matches the entries something does. A collection that can't be a reprint (see `web-lists` Version of an entry) SHALL compare by collection alone.

#### Scenario: Only the original is held
- **WHEN** mia compares "binary hunt", which wants JiWoo 107Z as RS, for what is missing from their profile, which holds only #12, an original
- **THEN** JiWoo 107Z shows, with its RS chip

#### Scenario: The reprint is held
- **WHEN** the profile also holds the reprint #1270
- **THEN** JiWoo 107Z does not show under missing, and shows under matches

#### Scenario: Wanted in both versions
- **WHEN** "binary hunt" wants JiWoo 107Z as Original and as RS, and the profile holds only #12
- **THEN** missing shows the RS tile alone, and matches the Original tile alone

#### Scenario: Two lists
- **WHEN** rin.t's have list "spares" holds the reprint #1270 and is compared for matches with a want list that wants JiWoo 107Z as Original
- **THEN** #1270 does not show

#### Scenario: Another season
- **WHEN** a list wants Lynn CC366, a Cream02 objekt, and the profile holds one minted a minute ago
- **THEN** it matches, as before

### Requirement: Comparing with the Cosmo spin account
A comparison with the Cosmo spin account's profile SHALL go by collection alone, whatever version an entry names.

#### Scenario: Only originals were spun
- **WHEN** "binary hunt" wants JiWoo 107Z as RS and is compared for matches with the Cosmo spin account, which holds only originals of it
- **THEN** JiWoo 107Z shows, as before

### Requirement: Entries that name no version
In a comparison, an entry that names a collection and no version SHALL match either version: a want of Any, an entry of a general list or of a have list not bound to a profile, and an entry of an unbound sale list whose owner has not said its version. An entry that is a copy SHALL have the copy's version, also on a list that hides serials.

#### Scenario: A want for Any
- **WHEN** "binary hunt" wants JiWoo 107Z as Any, and the profile holds only the reprint #1270
- **THEN** JiWoo 107Z is not missing

#### Scenario: A general list
- **WHEN** a general list with JiWoo 107Z is compared with a want list that wants it as RS
- **THEN** JiWoo 107Z matches

#### Scenario: An older sale list
- **WHEN** an unbound sale list from before versions holds JiWoo 107Z, and the profile holds only #12
- **THEN** JiWoo 107Z matches, as before

#### Scenario: Hidden serials
- **WHEN** bound list "quiet sale" hides serials, holds only the reprint #1270, and is compared for matches with a want list that wants JiWoo 107Z as RS
- **THEN** its JiWoo 107Z tile shows, with RS and no serial

### Requirement: Comparing with a want list that has a rule
Where the want list compared with wants a collection in an exact version by hand and also through a rule, only the version chosen by hand SHALL count, as `web-want-versions` Any never beside an exact version says.

#### Scenario: Rule beside an exact want
- **WHEN** "spares" holds the reprint #1270 and is compared for matches with "binary hunt", which wants JiWoo 107Z as Original by hand and through a rule on Atom01
- **THEN** #1270 does not show

#### Scenario: Rule alone
- **WHEN** "binary hunt" wants JiWoo 107Z through the rule only
- **THEN** #1270 shows

### Requirement: A copy too new to compare by version
A copy that can be a reprint and is too new for its version to be known (see `web-want-versions` A copy too new to be marked) SHALL match only an entry that names no version, or another copy that is too new. Compared again once its version is known, or that time has passed, it SHALL match as Compare goes by version says.

#### Scenario: Just bought
- **WHEN** mia buys JiWoo 107Z from Cosmo and 5 minutes later compares "binary hunt", which wants it as RS, for what is missing from their profile
- **THEN** JiWoo 107Z still shows as missing

#### Scenario: The same new copy on both sides
- **WHEN** rin.t compares a bound list that holds a copy minted 5 minutes ago with the profile that holds it
- **THEN** the copy matches
