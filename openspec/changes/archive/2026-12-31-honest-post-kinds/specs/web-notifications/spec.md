# web-notifications

## ADDED Requirements

### Requirement: An empty side of a post holds no alert back
For Which matches alert and the Can swap test, a side of a post that holds no objekt and no rule SHALL count as no side. A swap match on the post's other list SHALL then alert as one on a list in no pair does: without waiting on the Can swap test, with no label, and opening For you under Any. Once the empty side holds something, later matches SHALL wait on the test again. A side whose objekts are listed but no longer held is not empty.

#### Scenario: Nothing on Wants
- **WHEN** the user's have list "spares" is in a Swap post whose Wants side is empty, and sodalove, who has nothing the user wants, adds Nien 205Z, which is on "spares" and which the user holds, to a want list open to swaps
- **THEN** within 10 minutes the user has a "Someone wants what you have" alert for "spares" with no label, linking to `/trade/for-you?match=any&list=spares`

#### Scenario: Everything on Has traded away
- **WHEN** the user's want list "binary hunt", open to swaps only, is in a Swap post whose have list "spares" is empty, and rin.trades adds SeoYeon 204Z, which is on "binary hunt" and which rin.trades holds, to a have list on Trade
- **THEN** within 10 minutes the user has an alert for "binary hunt" with no label

#### Scenario: Only a rule on Wants
- **WHEN** the Wants side of the "spares" post holds one rule and no objekt, and sodalove, who has nothing the rule takes, wants Nien 205Z
- **THEN** no alert is created until the Can swap test passes

#### Scenario: A side emptied while a match waits
- **WHEN** a match for "binary hunt" has waited 5 hours on the Can swap test, and the last objekt then leaves "spares"
- **THEN** the match alerts with no label on the next run that reads it, and at most once

#### Scenario: Still once a day
- **WHEN** four people add objekts from "binary hunt" on one day while "spares" is empty
- **THEN** the user gets one alert for "binary hunt" that day, as for any list
