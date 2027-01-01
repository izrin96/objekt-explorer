# web-collection-holders Specification

## Purpose
Shows who holds a collection and how evenly its copies are spread, as a Holders tab in the objekt drawer, so a trader can find who to ask for a copy.

## Requirements

### Requirement: Held copies exclude spin and the null address
The Holders tab SHALL count a copy as held only when its owner is neither the COSMO Spin address nor the null address. Every figure, bucket, share and rank in the tab SHALL be computed over held copies only.

#### Scenario: Spun copies are left out
- **WHEN** a collection has 6,432 copies of which 3,842 are owned by COSMO Spin
- **THEN** the tab reports 2,590 copies held and no holder row for the Spin address

### Requirement: Holder summary
The tab SHALL show three figures: the number of holders together with the number of copies they hold, the number of holders who own exactly one copy together with their share of holders, and the number of holders who own ten or more copies together with their share of held copies. A physical collection SHALL label its copies as scanned copies, as the Trades tab does.

#### Scenario: Summary figures
- **WHEN** 1,133 holders hold 2,590 copies, 924 of them own one copy, and 35 own ten or more holding 867 copies
- **THEN** the summary shows 1,133 holders with 2,590 copies, 924 owning one (81.6%), and 35 owning 10+ holding 33.5%

#### Scenario: No holders
- **WHEN** no copy of the collection is held
- **THEN** the tab shows an empty state instead of the summary, chart and list

### Requirement: Spread chart
The tab SHALL bucket holders by copies owned into 1, 2–4, 5–9 and 10 or more, and draw two stacked bars over the same buckets: one as the share of holders and one as the share of held copies, with a legend naming each bucket and its holder count. The chart SHALL have a text equivalent that assistive technology reads. When 99% or more of holders own exactly one copy, the tab SHALL replace the chart with a notice that almost every holder owns one copy.

#### Scenario: Two bars over the same buckets
- **WHEN** 924 of 1,133 holders own one copy and together hold 924 of 2,590 copies
- **THEN** the single-copy segment covers 82% of the holders bar and 36% of the copies bar

#### Scenario: Almost everyone owns one
- **WHEN** 24,912 of a Welcome collection's 24,922 holders own one copy
- **THEN** the tab shows the one-copy notice and no bars

### Requirement: Ranked holder list
The tab SHALL list holders by copies held, most first, showing for each row its rank, the holder, the lowest serial they hold, their share of held copies and their copy count. Holders with equal copy counts SHALL share a rank, and the next rank SHALL skip accordingly. Among equal counts, rows SHALL be ordered by lowest serial, ascending. The list SHALL first show ten rows and load further rows as the user scrolls to its end. A holder with a public profile SHALL link to that profile.

#### Scenario: Tied counts share a rank
- **WHEN** the fifth and sixth holders both hold 42 copies
- **THEN** both rows show rank 5 and the next row shows rank 7

#### Scenario: Load more
- **WHEN** the user scrolls to the end of the first ten rows of a collection with 1,133 holders
- **THEN** the next rows load below them without replacing the first ten

### Requirement: Viewer's own row
When the signed-in viewer has a linked address that holds copies and that holder is not among the rows on screen, the tab SHALL pin a row for it under the list. The row SHALL show its true rank and be marked as the viewer's. A viewer with several linked holding addresses SHALL get one pinned row per address. A signed-out viewer SHALL see no pinned row.

#### Scenario: Viewer ranked 61st
- **WHEN** the signed-in viewer's linked address holds 6 copies and ranks 61st, and ten rows are on screen
- **THEN** a row marked as the viewer's, ranked 61, is pinned under the ten rows

#### Scenario: Viewer already visible
- **WHEN** the viewer's address ranks 3rd
- **THEN** its row in the list is marked as the viewer's and no row is pinned

### Requirement: Holder data refresh
Holder figures SHALL reflect ownership no more than fifteen minutes old, and each holder's nickname SHALL be no more than fifteen minutes old.

#### Scenario: Privacy change applies immediately
- **WHEN** a holder had a private profile before this change and another viewer opens the tab
- **THEN** that holder's row shows its address link and lowest serial

#### Scenario: New copy shows within fifteen minutes
- **WHEN** a holder receives another copy and a viewer reopens the tab sixteen minutes later
- **THEN** that holder's copy count includes it

#### Scenario: Rename shows within fifteen minutes
- **WHEN** a holder changes their nickname and a viewer reopens the tab sixteen minutes later
- **THEN** that holder's row shows the new nickname

### Requirement: Limit on the tab's own read
The holders read behind the tab (`/rpc`) SHALL answer signed-out callers within the limits that Holders read limit sets in `api-openapi`, sharing its counts with the public path. Each holders call inside a batched request SHALL count as one call.

#### Scenario: Script on the internal address
- **WHEN** a signed-out script sends 100 holders calls to `/rpc` in one minute
- **THEN** 60 are answered and 40 get 429

#### Scenario: Calls in a batch
- **WHEN** a signed-out script sends 7 batched requests of 10 holders calls each in one minute
- **THEN** 60 calls are answered and 10 get 429 inside their batch

#### Scenario: Activity calls do not count
- **WHEN** a client is over its limit on `GET /api/v1/activity` and opens the Holders tab
- **THEN** the tab loads

### Requirement: Signed-in viewers have their own holders limit
A signed-in viewer SHALL have 60 holders calls a minute of their own, on either address. These calls SHALL NOT count towards their network's limits, and those limits SHALL NOT refuse them.

#### Scenario: Busy shared network
- **WHEN** signed-out callers have used up their network's holders limits, and a signed-in viewer on that network with the same browser opens the Holders tab
- **THEN** the tab loads

### Requirement: A refused holders call names the cached path
A holders call that the limit refuses SHALL get 429 with an English message that names `GET /api/v1/collections/{slug}/holders`, says that without a cookie it is cached for up to about 90 minutes, and says that an answer from the cache does not count. It SHALL say when to try again, as `api-openapi` sets.

#### Scenario: Script reads the message
- **WHEN** a script on the internal address gets a 429
- **THEN** the error's message names the public path, and the answer carries `Retry-After` and `data.retryAt`

### Requirement: Refused Holders tab
When its first page is refused for too many calls, the tab SHALL say so in the viewer's language and offer Retry. When a later page is refused, the rows already loaded SHALL stay, with Retry under them. The tab SHALL NOT repeat a refused call by itself.

#### Scenario: First page refused
- **WHEN** a Korean viewer opens the tab and its first call gets 429
- **THEN** the tab shows the Korean text for too many requests and a Retry button, and sends no further call until they press it

#### Scenario: Later page refused
- **WHEN** a viewer has 510 rows on screen and the next page gets 429
- **THEN** the 510 rows, the summary and the chart stay, and a Retry button stands under the rows
