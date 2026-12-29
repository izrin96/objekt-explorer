# Spec Delta

## ADDED Requirements

### Requirement: Limit on the tab's own read
The holders read behind the tab (`/rpc`) SHALL answer signed-out callers within the limits that `api-openapi` sets for the activity read: 60 calls a minute for one client and 300 for one network, counted apart from activity. Each holders call inside a batched request SHALL count as one call.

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
A signed-in viewer SHALL have 60 holders calls a minute of their own. These calls SHALL NOT count towards their network's limits, and those limits SHALL NOT refuse them.

#### Scenario: Busy shared network
- **WHEN** signed-out callers have used up their network's holders limits, and a signed-in viewer on that network with the same browser opens the Holders tab
- **THEN** the tab loads

### Requirement: A refused holders call names the public path
A holders call that the limit refuses SHALL get 429 with an English message that names `GET /api/v1/collections/{slug}/holders`, says that this path has no such limit when called without a cookie, and says that its figures can be up to about 90 minutes old. It SHALL say when to try again, as `api-openapi` sets.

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
