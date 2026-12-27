# Spec Delta

## MODIFIED Requirements

### Requirement: Repeat breakers
Trade tracking SHALL list the accounts at fault in two or more trades that failed in the range, most first. Fault SHALL follow the rule behind the unfinished count in `web-verified-trades` (Reputation, and Fault in a failed money trade), so the two never disagree. A trade cancelled with nothing sent harms no one and SHALL not count. Each row SHALL link to the account's console page.

#### Scenario: Two failures
- **WHEN** rin.trades was at fault in two failed trades in the range
- **THEN** rin.trades is listed with 2, linked to `/mod/reports/` for that account

#### Scenario: The other side is not listed
- **WHEN** kaede.k delivered everything in two trades that failed because the partner never sent
- **THEN** kaede.k is not listed

#### Scenario: Cancelled before anything was sent
- **WHEN** yyn_shop sold reserved objekts in two trades that were then cancelled because an objekt left the wallet, before either side sent anything
- **THEN** yyn_shop is not listed for them

#### Scenario: Once is not repeat
- **WHEN** yyn_shop was at fault in one trade in the range
- **THEN** yyn_shop is not listed

#### Scenario: Stopped sending in a money trade
- **WHEN** yyn_shop was to be paid in two trades that failed while only yyn_shop still owed an objekt
- **THEN** yyn_shop is not listed for them
