# api-openapi Specification

## Purpose
The public read API at `/api/v1`: its OpenAPI document, its reference page, and the
request and response contracts third-party clients build against.

## Requirements

### Requirement: Public operations
`/api/v1` SHALL serve exactly these read operations, all `GET`: `/activity`,
`/artists`, `/collections`, `/collections/rarity`,
`/collections/{collectionSlug}/metadata`, `/collections/{collectionSlug}/serials`,
`/collections/{collectionSlug}/serials/{serial}/transfers`,
`/collections/{collectionSlug}/holders`, `/filters`, `/lists/previews`, `/lists/{slug}`,
`/lists/{slug}/entries`, `/lists/{slug}/export`, `/lists/{slug}/rules`,
`/lists/{slug}/rules/{ruleId}/objekts`, `/objekts/owned-by/{address}`,
`/objekts/owned-copies/{address}`, `/objekts/held-by/{address}`, `/transfers/{address}`,
`/users/search`, `/live-sessions`, `/market`, `/market/rates`,
`/market/{collectionSlug}/listings`, `/market/{collectionSlug}/stats`,
`/market/{collectionSlug}/history`, `/trade/people`, `/trade/person`,
`/trade/lists/{listId}/items`, `/trade/collections/{slug}/post-counts`,
`/profiles/{address}`, `/profiles/{address}/pins`,
`/profiles/{address}/locked-objekts`, `/profiles/{address}/lists` and `/status`.
No procedure that writes data or needs a signed-in account SHALL be reachable under
`/api/v1`.

#### Scenario: A write procedure is not exposed
- **WHEN** a client sends `POST /api/v1/list/create`
- **THEN** the response is 404 and the document lists no such operation

#### Scenario: A new read is served
- **WHEN** a client requests `GET /api/v1/market/rates`
- **THEN** the response is 200 with an object mapping currency codes to their USD value,
  the same body `/rpc` returns for `market.rates`

### Requirement: OpenAPI document and reference page
`/api/v1/spec.json` SHALL return an OpenAPI 3.1 document describing every public
operation, and `/api/v1/` SHALL render an interactive reference page built from that
document.

#### Scenario: Document lists every operation
- **WHEN** a client fetches `/api/v1/spec.json`
- **THEN** it lists every operation named in Public operations, and no other, with their
  path and query parameters, each with a documented 200 response schema

### Requirement: Documented response bodies
Every public operation in the document SHALL describe its success response body with a
schema naming that body's fields, and SHALL list each error status it can return (400 for
invalid input, 404 for an unknown resource, 429 when rate limited) with the error body.
`/collections` SHALL document both its 200 response and its 304 response to a conditional
request.

#### Scenario: Owned-by response is described
- **WHEN** a client reads the `GET /objekts/owned-by/{address}` operation in the document
- **THEN** its 200 response schema names `objekts`, `nextCursor` and `total`, and each
  objekt's fields, instead of an empty schema

#### Scenario: Error statuses are described
- **WHEN** a client reads the `GET /lists/{slug}/entries` operation in the document
- **THEN** besides its 200 response it documents 400 and 404, each with a body naming
  `defined`, `code`, `status` and `message`

#### Scenario: Collection list revalidation is described
- **WHEN** a client reads the `GET /collections` operation in the document
- **THEN** it documents a 200 response carrying the collections and a 304 response with no
  body

### Requirement: Documented parameters
Every path and query parameter of a public operation SHALL carry a description in the
document saying what it selects and, where it has one, its format or what its absence means.

#### Scenario: Transfers parameters are described
- **WHEN** a client reads the `GET /transfers/{address}` operation in the document
- **THEN** `address`, `type`, `at`, `order`, `cursor` and each collection filter carry a
  description

#### Scenario: A paging cursor names its keys
- **WHEN** a client reads the `cursor` parameter of `GET /activity`
- **THEN** its description names the `cursor[timestamp]` and `cursor[id]` keys it is sent as

### Requirement: List parameters in the query string
A list-valued query parameter SHALL accept one value (`?artist=artms`) and a repeated key
(`?artist=artms&artist=tripleS`), and an omitted list parameter SHALL mean no filter.

#### Scenario: One artist
- **WHEN** a client requests `GET /api/v1/activity?artist=artms`
- **THEN** the response holds only artms activity, as with `?artist[]=artms`

### Requirement: Numeric query parameters
A numeric pagination parameter (`offset`, `limit`) SHALL accept its value as written in
the query string, apply its default when omitted, and reject a value that is not an
integer in range with 400.

#### Scenario: Paging holders
- **WHEN** a client requests `GET /api/v1/collections/{collectionSlug}/holders?offset=10&limit=5`
- **THEN** the response holds at most five rows starting at rank position eleven

#### Scenario: Limit out of range
- **WHEN** a client requests `GET /api/v1/market/{collectionSlug}/listings?limit=500`
- **THEN** the response is 400

### Requirement: Explicit artist filter on list reads
A list's entries and its export SHALL be filtered by the `artist` parameter of the request
alone. An omitted `artist` SHALL mean every artist, and no cookie SHALL change the result.

#### Scenario: One artist
- **WHEN** a client requests `GET /api/v1/lists/{slug}/entries?artist=artms` for a list
  holding artms and tripleS objekts
- **THEN** every entry in the response is an artms objekt

#### Scenario: No artist
- **WHEN** a client requests `GET /api/v1/lists/{slug}/entries` with no `artist`
- **THEN** the response holds the list's entries for every artist

#### Scenario: A selected-artists cookie is ignored
- **WHEN** a request to a list's entries or export carries an `artists` cookie naming
  one artist and no `artist` parameter
- **THEN** the response holds the entries for every artist

#### Scenario: Older client without the parameter
- **WHEN** a client calls the list-entries procedure over `/rpc` with only `{ slug }`
- **THEN** the call succeeds and returns the entries for every artist

### Requirement: Trade feed paging
`GET /trade/people` SHALL take the previous page's `nextCursor`, JSON-encoded, as its `cursor`
query parameter, and the document SHALL describe `cursor` as a string. A `cursor` that is not
valid JSON or not a cursor SHALL be rejected with 400. Without a session the response SHALL
carry no viewer match fields. `/rpc` callers SHALL keep sending the cursor as an object.

#### Scenario: Next page
- **WHEN** a client requests `GET /api/v1/trade/people?cursor=<nextCursor as JSON>`
- **THEN** the response is the page after the one that returned that cursor

#### Scenario: Malformed cursor
- **WHEN** a client requests `GET /api/v1/trade/people?cursor={bad`
- **THEN** the response is 400

### Requirement: List export download
`GET /lists/{slug}/export` SHALL respond with a `text/csv` body holding one header row
and one row per entry, filtered as the list's entries are, and the document SHALL describe
that response as CSV.

#### Scenario: Export a list
- **WHEN** a client requests `GET /api/v1/lists/{slug}/export?artist=artms`
- **THEN** the response is 200 with content type `text/csv`, its first line is the header
  row, and every other line is an artms entry

#### Scenario: Unknown list
- **WHEN** a client requests the export of a slug that names no list
- **THEN** the response is 404

### Requirement: Stable contracts
Reorganizing how request and response schemas are defined SHALL leave every request
contract and response body unchanged: the paths and parameters of `/api/v1`, the inputs
and outputs of `/rpc` procedures.

#### Scenario: Document paths and parameters are unchanged
- **WHEN** `/api/v1/spec.json` is compared before and after a schema reorganization
- **THEN** every path, method and parameter is identical, and only response schemas
  differ

#### Scenario: Legacy and v1 responses still match
- **WHEN** a client requests a removed legacy path, such as `GET /api/transfers/{address}`
- **THEN** the response is 404, and the same read at its `/api/v1` path answers as before

### Requirement: Held-by first-copy fields
Each collection row of `GET /objekts/held-by/{address}` SHALL carry, alongside `copies`,
three fields computed over the copies the address holds at request time:
`minSerial` (the lowest serial held in that collection), `minSerialTokenId` (the token ID
of that copy) and `firstReceivedAt` (the earliest time, as an ISO 8601 string, at which
the address received a copy it still holds). When two held copies share the lowest serial,
`minSerialTokenId` SHALL be the lower token ID. The same fields SHALL be returned by the
`/rpc` procedure, and the OpenAPI document SHALL name them in the response schema.

#### Scenario: Collector with several copies
- **WHEN** an address holds serials 412, 37 and 980 of a collection, received on
  2025-06-01, 2025-03-14 and 2025-09-20
- **THEN** that collection's row has `copies` 3, `minSerial` 37, `minSerialTokenId` the
  token ID of serial 37, and `firstReceivedAt` the 2025-03-14 timestamp

#### Scenario: A copy sent away no longer counts
- **WHEN** the address sends away its serial 37 and still holds 412 and 980
- **THEN** after the held-by cache expires, the row has `copies` 2, `minSerial` 412 and
  `firstReceivedAt` the 2025-06-01 timestamp

#### Scenario: Artist filter
- **WHEN** a client requests `GET /api/v1/objekts/held-by/{address}?artist=artms`
- **THEN** every row is an artms collection and each carries the three fields

#### Scenario: Document describes the fields
- **WHEN** a client reads the `GET /objekts/held-by/{address}` operation in
  `/api/v1/spec.json`
- **THEN** each collection item's schema names `copies`, `minSerial`, `minSerialTokenId`
  and `firstReceivedAt`

#### Scenario: Hidden address
- **WHEN** an anonymous client requests held-by for an address whose profile was private before this change
- **THEN** the response lists that address's collections like any other

### Requirement: Transfers sort order
`GET /transfers/{address}` SHALL accept an `order` query parameter of `desc` or `asc`.
An omitted `order` SHALL mean `desc`, newest first, as before. With `asc` the response
SHALL list the same transfers oldest first, ordered by timestamp then ID, with the same
body and cursor shape; following `nextCursor` SHALL continue toward newer transfers. The
`type`, collection facet and `at` filters SHALL select the same transfers in both orders.
Any other `order` value SHALL be rejected with 400. The `/rpc` procedure SHALL accept the same
parameter, and the OpenAPI document SHALL list it.

#### Scenario: First transfer in one request
- **WHEN** a client requests `GET /api/v1/transfers/{address}?order=asc`
- **THEN** the first row of the response is the address's earliest transfer, sent or
  received

#### Scenario: Paging oldest first
- **WHEN** a client requests the next page with `order=asc` and the previous page's
  `nextCursor`
- **THEN** every row is newer than, or at the same timestamp with a higher ID than, the
  cursor, and no row repeats

#### Scenario: Filters in ascending order
- **WHEN** a client requests `?order=asc&type=received&artist=artms`
- **THEN** the rows are the address's received artms transfers, oldest first

#### Scenario: Default order is unchanged
- **WHEN** a client requests `GET /api/v1/transfers/{address}` with no `order`
- **THEN** the response is identical to the response before this change

#### Scenario: Older client without the parameter
- **WHEN** a client calls `transfers.byAddress` over `/rpc` with an input that has no
  `order`
- **THEN** the call succeeds and returns newest first

#### Scenario: Invalid order
- **WHEN** a client requests `?order=oldest`
- **THEN** the response is 400

### Requirement: Trade side items paging
`GET /trade/lists/{listId}/items` SHALL take an optional `cursor` query parameter: the previous page's `nextCursor`, a whole number. Without it the response SHALL be the first page. Each page SHALL hold up to 200 collections in the side's order, with `nextCursor` while more remain. `more` SHALL count the collections after the page; `matched`, `near` and `copyCount` SHALL describe the whole side. A `cursor` that is empty, negative or not a whole number SHALL be rejected with 400.

#### Scenario: First page
- **WHEN** a client requests `GET /api/v1/trade/lists/{listId}/items` for a sale list with 450 collections
- **THEN** the response holds 200 items, `more` is 250 and `nextCursor` is present

#### Scenario: Last page
- **WHEN** the client requests the same list with the `nextCursor` of the second page
- **THEN** the response holds the last 50 items, `more` is 0, and there is no `nextCursor`

#### Scenario: Malformed cursor
- **WHEN** a client requests `GET /api/v1/trade/lists/{listId}/items?cursor=-1`
- **THEN** the response is 400

### Requirement: Trade side items asks
On a sale side, an item SHALL also carry what its copies ask:
- `price`, the lowest and highest of its priced copies, when any is priced (a QYOP copy counts as unpriced, whatever price it stores);
- `qyop`, when any copy is QYOP;
- `notes`, its copies' distinct notes, newest first, when any has one.

A have or want side's items SHALL carry none of these. Each field SHALL be optional.

#### Scenario: Prices on a sale side
- **WHEN** a sale list holds Lynn SCO twice, at 10 and 15, with the notes "nego" and "nego"
- **THEN** its item carries `price` `{ min: 10, max: 15 }`, no `qyop`, and `notes` `["nego"]`

#### Scenario: Have side
- **WHEN** a client requests the items of a have list
- **THEN** no item carries `price`, `qyop` or `notes`

### Requirement: Spin outcome fields on transfer rows
Each row of `GET /activity` and `GET /transfers/{address}` that is a spin SHALL carry a `spin` object with `outcome` (`reward`, `broke` or `pending`, as `web-spin-results` defines) and, when the outcome is `reward`, `reward` holding the reward's transfer and objekt in the shape of a row's own `transfer` and `objekt`. A mint row paired as a reward SHALL carry `rewardOf`, the spin transfer's ID. Both fields are additive: every other field, the rows returned and their order SHALL stay as before.

#### Scenario: Spin with a reward
- **WHEN** a client requests `GET /api/v1/activity?type=spin` and a listed spin was rewarded
- **THEN** that row carries `spin.outcome` `reward` and `spin.reward` with the reward's transfer ID and objekt

#### Scenario: Reward row is still returned
- **WHEN** a client requests `GET /api/v1/transfers/{address}` and the page holds a spin and its reward
- **THEN** both rows are returned, the reward row carrying `rewardOf` equal to the spin row's transfer ID

#### Scenario: Document describes the fields
- **WHEN** a client reads either operation in `/api/v1/spec.json`
- **THEN** the item schema names the optional `spin` and `rewardOf` fields

### Requirement: List entries by profile slug and address
`GET /api/v1/lists/{slug}/entries` SHALL accept an optional `address` query parameter.
When it is present, `{slug}` SHALL be read as the list's profile slug under that Cosmo
address, and the response SHALL be the one the same request returns for the list's own
slug, with the same `artist` filter. When it is absent, `{slug}` SHALL be read as the
list's own slug, as before. The document SHALL describe the parameter.

#### Scenario: Entries are read by profile slug and address
- **WHEN** a client requests `GET /api/v1/lists/spares/entries?address=0xabc…` and the
  list filed under that address with profile slug `spares` has the slug `Z1qlA0_rR`
- **THEN** the response is 200 with the body `GET /api/v1/lists/Z1qlA0_rR/entries` returns

#### Scenario: The artist filter applies
- **WHEN** a client requests `GET /api/v1/lists/spares/entries?address=0xabc…&artist=artms`
- **THEN** the response holds only that list's artms entries

#### Scenario: The address holds no such profile slug
- **WHEN** a client requests `GET /api/v1/lists/no-such-slug/entries?address=0xabc…`
- **THEN** the response is 404

#### Scenario: The address is not an address
- **WHEN** a client requests `GET /api/v1/lists/spares/entries?address=xyz`
- **THEN** the response is 400

#### Scenario: A request without the parameter is unchanged
- **WHEN** a client requests `GET /api/v1/lists/Z1qlA0_rR/entries`
- **THEN** the response is the list's entries, read by its own slug

### Requirement: List objects carry no bump time
A list object, as `GET /api/v1/lists/{slug}` returns it and as each entry of `GET /api/v1/profiles/{address}/lists` carries it, SHALL have no `bumpedAt` field, and the document SHALL name none on it. The same holds for `list.findPublic`, `list.find` and `profiles.lists` on `/rpc`. A bump belongs to a Trade post: the Trade feed's posts SHALL keep their `bumpedAt`.

#### Scenario: A list read names no bump
- **WHEN** a client requests `GET /api/v1/lists/{slug}` for a list on Trade
- **THEN** the body carries the list's fields without `bumpedAt`, and the operation's 200 response schema names no `bumpedAt`

#### Scenario: A profile's lists name no bump
- **WHEN** a client requests `GET /api/v1/profiles/{address}/lists`
- **THEN** no list in the body carries `bumpedAt`

#### Scenario: Feed posts keep their bump
- **WHEN** a client requests `GET /api/v1/trade/people`
- **THEN** each post still carries `bumpedAt`

### Requirement: Trade feed posts named by post id
Each post of `GET /trade/people` SHALL carry `id`, an integer that names the post, never null, unique in the response, and the same while the post is: a post stays the same post when its owner edits it, whichever of its lists the edit swaps or drops. A post SHALL carry no other field that repeats its `id`. A post's sides SHALL come in the order have, sale, want, so the first side is the anchor list; each side's `list.id` SHALL keep naming its list.

#### Scenario: A post's id and its anchor
- **WHEN** a client requests `GET /api/v1/trade/people`, and a person's post pairs have list 812 with want list 813
- **THEN** that post's `id` is the post's own id, a number other than 812 or 813, the post carries no `postId`, and its first side's `list.id` is 812

#### Scenario: Anchor changes, post id stays
- **WHEN** a person's Buy post on want list 813 has `id` 1000123, and the person then pairs have list 900 with it
- **THEN** the next response shows that post with `id` 1000123 and first side `list.id` 900

#### Scenario: Edit post swaps the have list, post id stays
- **WHEN** a person's post pairing have list 812 with want list 813 has `id` 1000200, and the person edits it to swap 812 for have list 950
- **THEN** the next response shows that post with `id` 1000200 and first side `list.id` 950

#### Scenario: Edit post drops the have list, post id stays
- **WHEN** a person's post pairing have list 812 with want list 813 has `id` 1000200, and the person edits it into a Buy post of 813 alone
- **THEN** the next response shows the Buy post with `id` 1000200 and one side, `list.id` 813

### Requirement: Can swap pair names a post
`swapPair.theirPostId` on a person's counts in `GET /trade/people` SHALL name a post: it SHALL equal the `id` of one of that person's posts in the same response.

#### Scenario: Can swap pair names a post
- **WHEN** a signed-in client reads a person whose counts carry `swapPair`
- **THEN** `swapPair.theirPostId` equals the `id` of one of that person's posts in the same response

### Requirement: Side items take a list id
`GET /trade/lists/{listId}/items` SHALL take a side's `list.id` as `listId`. The document SHALL describe `listId` as a side's `list.id` and SHALL not offer a post's `id` there.

#### Scenario: Side items by a side's list
- **WHEN** a client requests `GET /api/v1/trade/lists/{listId}/items` with a side's `list.id` from `GET /api/v1/trade/people`
- **THEN** the response holds that side's items, and the operation's `listId` description names a side's `list.id` only

### Requirement: Trade feed posts carry their number
Each post of `GET /trade/people` SHALL carry `number`, a positive integer, never null: its owner's running post number, shown as the label `#P-001`. It SHALL be unique among the owner's posts, never change while the post lasts, and never be given to another post of the same owner, also after the post is deleted. It SHALL be documented in the OpenAPI document. No other field of a post changes.

#### Scenario: A post's number
- **WHEN** a client requests `GET /api/v1/trade/people`, and a person's third post is on Trade
- **THEN** that post carries `"number": 3`

#### Scenario: A post made without lists
- **WHEN** a person posts from the composer, and that post is their seventh
- **THEN** it carries `"number": 7`, and each of its sides' `list.name` reads `#P-007`

### Requirement: A post's own lists stay out of list reads
`GET /profiles/{address}/lists` and `GET /lists/previews` SHALL leave out every list made for a post's side, and no list object of `/api/v1` SHALL say whether a list is one. `GET /lists/{slug}` and `GET /lists/{slug}/entries` SHALL still serve such a list by its slug, as its entries are public on Trade.

#### Scenario: Profile lists
- **WHEN** a client requests `GET /api/v1/profiles/{address}/lists` for a profile whose owner posted a Swap post from the composer bound to it
- **THEN** the response lists none of that post's lists

#### Scenario: By slug
- **WHEN** a client requests `GET /api/v1/lists/{slug}` with a side's `list.slug` from `GET /api/v1/trade/people`
- **THEN** the response is that list, named by its post's label

### Requirement: Trade feed posts carry their name
Each post of `GET /trade/people` SHALL carry `name`: the name its owner gave it, one line of 1 to 60 characters, or null when it has none. It SHALL be documented in the OpenAPI document. Names are not unique; `number` stays the post's label. No other field of a post changes, and a side's `list.name` stays its list's name, the label for a side the post made for itself.

#### Scenario: A named post
- **WHEN** a client requests `GET /api/v1/trade/people`, and a person's post `#P-022` on Trade is named "Spare SeoYeons"
- **THEN** that post carries `"name": "Spare SeoYeons"` and `"number": 22`

#### Scenario: An unnamed post
- **WHEN** a person's post on Trade has no name
- **THEN** it carries `"name": null`

#### Scenario: A post that follows a list
- **WHEN** a person's Swap post named "Old binary" follows their have list "spares"
- **THEN** it carries `"name": "Old binary"`, and its have side's `list.name` reads `spares`

### Requirement: Trade feed posts carry their offer rule
Each post of `GET /trade/people` SHALL carry `openToOffers`, a boolean, never null: true when the post holds "Open to other offers" on its Want and takes any give; false when it takes only offers that give what is on its want side, or no objekts at all when it has no want list (see `web-trade-offers` Recipients who take only what they want). It SHALL be documented in the OpenAPI document. No other field of a post changes.

#### Scenario: Open post
- **WHEN** a client requests `GET /api/v1/trade/people`, and a person's post holds "Open to other offers"
- **THEN** that post carries `"openToOffers": true`

#### Scenario: Closed post
- **WHEN** a person's post does not hold "Open to other offers"
- **THEN** that post carries `"openToOffers": false`

### Requirement: Holders in a shared cache

A 200 response of `GET /api/v1/collections/{collectionSlug}/holders` to a request without a cookie SHALL allow a shared cache to keep it and to answer from it without asking the site. A browser SHALL be told to confirm its copy before each use. The response SHALL NOT set a cookie or vary by `Cookie`. The API reference SHALL say how old the figures can be.

#### Scenario: Answered by the CDN

- **WHEN** the CDN holds a page and a client without cookies requests the same page before the collection's refresh time
- **THEN** the CDN answers with the page it holds, and the request does not reach the site

#### Scenario: After the refresh time

- **WHEN** a holder receives another copy more than a minute before the collection's refresh time, and a client requests the page after that time
- **THEN** the page counts that copy

### Requirement: One refresh time per collection

Every collection SHALL have a refresh time once every 90 minutes, and a shared cache SHALL be told to keep each of its holders pages until the next one. All pages of a collection then expire together, and different collections expire at different times.

#### Scenario: Two pages of one collection

- **WHEN** a client without cookies requests a collection's first page, and its second page 40 minutes later, with no refresh time in between
- **THEN** both responses tell a shared cache to keep them until the same moment, no more than 90 minutes after the first request

#### Scenario: Two collections

- **WHEN** a client without cookies requests the first page of many collections in the same minute
- **THEN** the moments at which a shared cache lets go of them are spread over the 90 minutes

### Requirement: Holders answers that are not stored

A response of `GET /api/v1/collections/{collectionSlug}/holders` SHALL tell every cache not to store it when the request carries a cookie or when its status is not 200. A request with a cookie SHALL be answered by the site, not from a shared copy.

#### Scenario: Signed-in caller

- **WHEN** the CDN holds a collection's first page, and a signed-in caller whose linked address holds copies of it requests that page with their session cookie
- **THEN** they get their own rows marked as theirs, and no shared cache stores that answer

#### Scenario: Signed-out caller after a signed-in one

- **WHEN** a signed-in caller requests a page the CDN does not hold, and a client without cookies then requests the same page
- **THEN** the client's answer marks no row as the viewer's

#### Scenario: Invalid input

- **WHEN** a client requests a holders page with `limit=500` twice
- **THEN** both get 400 from the site, each marked not to be stored

### Requirement: Sets in list entries
Each entry that `/api/v1` returns for a list SHALL carry an optional `set` when it is in one: its `id`, `size`, `price` (or null), `asks` (or null) and `missing`, the number of its objekts that can't be traded now, and `gone` when this entry is one of those. An entry in no set SHALL carry no `set`. `missing` SHALL describe the whole set, whatever `artist` filter is asked for. No other field SHALL change: `price` and `ratio` stay the entry's own.

#### Scenario: An entry in a set
- **WHEN** a client reads the entries of a sale list with a complete set of 4 at 9
- **THEN** each of the four carries `set` with `size` 4, `price` 9, `asks` null and `missing` 0

#### Scenario: One that can't be traded
- **WHEN** Lynn 103Z of that set is still on the list but no longer in the owner's profile
- **THEN** all four carry `missing` 1, and only Lynn 103Z carries `gone`

#### Scenario: Filtered by artist
- **WHEN** a set holds objekts of two artists and the client asks for one of them
- **THEN** the entries returned carry the same `size` and `missing` as without the filter

### Requirement: Sets on Trade sides
A side of a Trade feed post, and the first page of `GET /trade/lists/{listId}/items`, SHALL carry an optional `sets`: each with its `id`, `size`, `price` or `asks`, `name`, its slugs, whether it is ringed and `matched`, how many of the first slugs match. The feed SHALL carry a few, with `moreSets` and, as `setCopies`, the objekts in all of them. Objekts in a set SHALL not appear in `items`, but count in `copyCount`. A broken set SHALL not appear, nor these fields on a side with no set.

#### Scenario: A side with a set
- **WHEN** a have list holds a set of 4 and 3 loose collections, one copy each
- **THEN** its items response holds 3 items, one set with 4 slugs, and `copyCount` 7

#### Scenario: What a set's name is made of
- **WHEN** a set holds Lynn A2 101Z to 104Z and Lynn A2 120Z
- **THEN** its `name` gives 1 member, the runs 101Z to 104Z and 120Z by their first and last slugs, and 0 objekts left over

#### Scenario: The number it wants
- **WHEN** a set of 4 on a have side has no number of its own, and one of its objekts has a ratio of 2
- **THEN** its `asks` is 5, and it carries no `asks` when no objekt has a ratio

#### Scenario: Which objekt matches
- **WHEN** a set of 30 holds one collection on the viewer's want list
- **THEN** that slug is the first of its `slugs`, and `matched` is 1

#### Scenario: Later pages
- **WHEN** the client asks for the second page of a side that has sets
- **THEN** the response holds no `sets`

#### Scenario: No sets
- **WHEN** a list has no set
- **THEN** the response has the same fields as before

### Requirement: Version in list entries
Each entry that `/api/v1` returns for a sale list not bound to a profile SHALL carry `version`, `original` or `reprint`, when its owner has said which it is. Any other entry SHALL carry no `version`. An entry of a bound list SHALL keep saying it through `reprint` alone. No other field SHALL change.

#### Scenario: Two versions
- **WHEN** a client reads the entries of an unbound sale list with JiWoo 107Z as Original at 12 and as RS at 5
- **THEN** one entry carries `version` `original` and `price` 12, and the other `version` `reprint` and `price` 5

#### Scenario: Not said
- **WHEN** the list also holds SeoYeon 104Z with no version
- **THEN** that entry has no `version` field

#### Scenario: A bound list
- **WHEN** a client reads a bound sale list that holds a reprint
- **THEN** its entry carries `reprint: true` and no `version`

### Requirement: Version in want list entries
As an exception to Version in list entries, each entry that `/api/v1` returns for a want list SHALL carry `version`, `original` or `reprint`, when its owner wants that version only. An entry that wants either SHALL carry no `version`. No other field SHALL change.

#### Scenario: Two versions wanted
- **WHEN** a client reads a want list that wants JiWoo 107Z once as Original and twice as RS
- **THEN** one entry carries `version` `original` and two carry `version` `reprint`

#### Scenario: Either version
- **WHEN** the list wants SeoYeon 104Z as Any
- **THEN** its entry has no `version` field

### Requirement: Trade feed posts carry their ratio
Each post of `GET /trade/people` and `GET /trade/person` SHALL carry `ratio`: `{ give, get }`, how many of the owner's objekts go for how many of the other's, each 1 to 99, as the owner typed them, or null when the post has none (see `web-trade-browse` One ratio for a post). A post from before that keeps a ratio on both sides SHALL carry null. It SHALL be documented in the OpenAPI document.

#### Scenario: A post with a ratio
- **WHEN** a client requests `GET /api/v1/trade/people` and a Swap post trades any 6 for 2
- **THEN** that post carries `"ratio": { "give": 6, "get": 2 }`

#### Scenario: One for one
- **WHEN** the owner set the post to any 1 for 1
- **THEN** it carries `"ratio": { "give": 1, "get": 1 }`

#### Scenario: None
- **WHEN** a post has no ratio, or is a Sell or Buy post
- **THEN** it carries `"ratio": null`

### Requirement: Ratio of a Trade item
An item or rule tile of a Trade feed post, and of `GET /trade/lists/{listId}/items`, SHALL carry `ratio` for its own ratio, 1 to 99. For one that follows its post's ratio the field SHALL be absent, since the post carries that once. For one that follows a "Ratio for all" its list goes by, it SHALL be that number, as before.

#### Scenario: Follows the post
- **WHEN** a post trades any 3 for 1, Lynn 312Z has its own ratio 10 and SeoYeon 204Z has none
- **THEN** Lynn's item carries `ratio` 10 and SeoYeon's carries none

#### Scenario: A post from before
- **WHEN** a post keeps 1:2 on its have list and 2:1 on its want list
- **THEN** every item carries `ratio` 2, as before

### Requirement: A list's ratio and its post's
`GET /lists/{slug}` SHALL carry `ratio`, the list's "Ratio for all" while the list goes by it, else null, and an optional `postRatio`, `{ give, get }`, while it goes by its post's (see `web-lists` The ratio a list goes by). An entry's `ratio` stays its own.

#### Scenario: List in a post with a ratio
- **WHEN** "spares", with "Ratio for all" 2, is on Trade in a post at any 3 for 1
- **THEN** the response carries `ratio` null and `postRatio` `{ give: 3, get: 1 }`

#### Scenario: List in no post
- **WHEN** "spares" is on Trade in no post
- **THEN** the response carries `ratio` 2 and no `postRatio`

### Requirement: Version on the Trade feed
`GET /trade/people` SHALL take an optional `version`, `original` or `reprint`, that narrows the feed as `web-trade-browse` Version filter on Trade says. Without it the response SHALL be as before, and any other value SHALL be rejected with 400. The document SHALL describe it, and say that an objekt whose version is not known is left out. No response field SHALL change.

#### Scenario: Reprints for sale
- **WHEN** a client requests `GET /api/v1/trade/people?type=wts&version=reprint`
- **THEN** each post returned has `narrowed` true, and each item outside a set on a sale side has `reprint` true

#### Scenario: Older client
- **WHEN** a client requests `GET /api/v1/trade/people?type=wts`
- **THEN** the response holds the same posts and fields as before

#### Scenario: Unknown value
- **WHEN** a client requests `GET /api/v1/trade/people?version=first`
- **THEN** the response is 400

### Requirement: Market figures per version
A row of `GET /api/v1/market` and the answer of `GET /api/v1/market/{collectionSlug}/stats` SHALL carry an optional `versions` with `original` and `reprint`, each holding the figures of that version alone, when a listing counted there is not known to be an original. Without it every listing is an original. Every other field SHALL keep its name, type and meaning, over both versions together.

#### Scenario: Both for sale
- **WHEN** JiWoo 107Z has 12 originals for sale from 5 USD and 5 reprints from 2 USD, and a client reads `/api/v1/market`
- **THEN** its row has `count` 17 and `minPrice` 2 as before, and `versions` with 12 and 5 for `original`, and 5 and 2 for `reprint`

#### Scenario: Only originals
- **WHEN** no reprint of a collection is for sale and none of its listings is too new to be marked
- **THEN** its row and its stats have no `versions`

#### Scenario: Too new to be marked
- **WHEN** a collection's listings are one original and one copy too new to be marked
- **THEN** `count` is 2, `versions.original.count` is 1 and `versions.reprint.count` is 0

### Requirement: Market reads of one version
`GET /api/v1/market/{collectionSlug}/listings` and `/history` SHALL take an optional `version` of `original` or `reprint`, and refuse another value with 400. Without it they SHALL answer as before, over both versions. With it, listings SHALL page through that version's listings alone, and history SHALL give that version's records in the same shape, with the days left out because both were recorded together.

#### Scenario: Reprints for sale
- **WHEN** a client requests JiWoo 107Z's listings with `version=reprint&limit=2` and 5 reprints are for sale
- **THEN** the answer holds 2 listings, each with `reprint: true`, and `hasMore` is true

#### Scenario: Unknown value
- **WHEN** a client requests `version=first`
- **THEN** the response is 400

#### Scenario: Original's history
- **WHEN** a client requests JiWoo 107Z's history with `version=original&range=all`, and records per version began on 14 January 2027
- **THEN** `points` has no day from 27 December to 13 January, and the answer names those two dates

#### Scenario: A client from before
- **WHEN** a client requests the history without `version`
- **THEN** it holds every point it held before, with the same fields and values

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
