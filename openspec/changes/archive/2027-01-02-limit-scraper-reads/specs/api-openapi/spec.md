# Spec Delta

## ADDED Requirements

### Requirement: Activity read limit
`GET /api/v1/activity` SHALL answer at most 60 calls a minute from one client and refuse the rest of that minute with 429. The minute SHALL start with the client's first counted call. A refused call SHALL NOT delay the next minute's calls. The site's own activity feed SHALL NOT be limited by this.

#### Scenario: Over the limit
- **WHEN** one client sends 61 valid requests to `GET /api/v1/activity` within one minute
- **THEN** the first 60 get 200, and the last gets 429 with the documented error body and an English message

#### Scenario: Client keeps calling while refused
- **WHEN** a client over its limit goes on calling for the rest of the minute
- **THEN** its calls are answered again once that minute is over

#### Scenario: The site's feed
- **WHEN** a client is over its limit on `GET /api/v1/activity`, and a visitor on the same network with the same browser opens the site's activity page
- **THEN** the page loads its transfers

### Requirement: What counts as one client
For a read limit, one client SHALL be a network and a user agent together. A network SHALL be the /48 of an IPv6 address and the /24 of an IPv4 address. No other header a caller writes, a referer included, SHALL exempt a call or change its budget. A signed-in viewer's holders calls SHALL count for their account instead, as Signed-in viewers have their own holders limit in `web-collection-holders` sets.

#### Scenario: Changing address inside a network
- **WHEN** a client sends 61 requests in a minute from 16 addresses of one IPv6 /48 with one user agent
- **THEN** the last one gets 429

#### Scenario: Another tool on the same network
- **WHEN** one tool is over its limit, and a tool with another user agent on the same network sends its first request of the minute
- **THEN** the second tool gets 200

#### Scenario: The site as referer
- **WHEN** a client over its limit sends a request whose `Referer` is the site's own address
- **THEN** it gets 429

### Requirement: Network total behind the client limit
All clients of one network SHALL share a total of 300 answered calls a minute on each limited read, whatever their user agents. A call that its own client's limit refuses SHALL NOT count towards the total.

#### Scenario: Changing the user agent
- **WHEN** a client sends 400 requests in a minute from one network, each with a new user agent
- **THEN** 300 get 200 and the others get 429

#### Scenario: One loud tool
- **WHEN** one tool sends 500 requests in a minute, and another tool on the same network sends 20
- **THEN** the first tool gets 60 answers and the second gets all 20

### Requirement: When to try again
A 429 from a read limit SHALL carry a `Retry-After` header in seconds and the same moment as `data.retryAt` in its body. At that moment the refused budget SHALL have started again. The activity operation in the document SHALL describe the limit, its 429 and `Retry-After`.

#### Scenario: Waiting as told
- **WHEN** a client gets a 429 from `GET /api/v1/activity`, waits for the seconds in `Retry-After` and sends the request again
- **THEN** it gets 200, if no one else on its network used up the total

#### Scenario: Document describes the limit
- **WHEN** a client reads the `GET /activity` operation in `/api/v1/spec.json`
- **THEN** it documents 400 and 429 with the error body, and its description names 60 calls a minute and `Retry-After`

### Requirement: Read limits fail open
When the store that counts calls is down or slow, a read limit SHALL refuse nobody.

#### Scenario: Counter store down
- **WHEN** the store is down and a client sends 100 requests to `GET /api/v1/activity` in a minute
- **THEN** none of them gets 429

### Requirement: Holders read limit
`GET /api/v1/collections/{collectionSlug}/holders` and the holders read behind the site's own tab (`/rpc`) SHALL share one limit: 60 calls a minute for one client and 300 for one network, counted apart from activity. Only a call that reaches the site SHALL count, so an answer from a shared cache SHALL NOT. A 429 SHALL tell every cache not to store it. The holders operation in the document SHALL describe the limit, its 429 and `Retry-After`.

#### Scenario: Many pages the CDN does not hold
- **WHEN** a signed-out client requests 200 different holders pages under `/api/v1` within one minute, and the CDN holds none of them
- **THEN** 60 get 200 and 140 get 429, each with `Cache-Control: no-store`

#### Scenario: Pages the CDN holds
- **WHEN** a client over its limit requests a holders page that the CDN holds
- **THEN** it gets 200 from the CDN

#### Scenario: Moving to the other address
- **WHEN** a client over its limit on `/rpc` requests a holders page under `/api/v1` that the CDN does not hold
- **THEN** it gets 429

#### Scenario: Activity calls do not count
- **WHEN** a client over its limit on `GET /api/v1/activity` requests a holders page
- **THEN** it gets 200
