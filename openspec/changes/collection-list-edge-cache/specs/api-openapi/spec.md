# Spec Delta

## ADDED Requirements

### Requirement: Collection list in a shared cache

A 200 or 304 response of `GET /api/v1/collections` SHALL allow a shared cache to store it, and SHALL require every cache to confirm it with the site before each use. Its content SHALL depend only on the address, `If-Modified-Since` and `Accept-Encoding`, never on a cookie, session, account, locale or country. It SHALL NOT set a cookie or vary by `Cookie`. A 304 SHALL carry the same caching instructions as a 200.

#### Scenario: Signed-in and signed-out visitors

- **WHEN** a signed-in visitor and a signed-out one each request `/api/v1/collections?originals=false&ids=false`
- **THEN** both get the same body and the same caching instructions, which allow a shared cache to store it, and neither response sets a cookie or varies by `Cookie`

#### Scenario: Another locale

- **WHEN** a visitor whose locale is Korean requests `/api/v1/collections?artist=idntt&originals=false&ids=false`
- **THEN** the body is byte for byte the one an English visitor gets

#### Scenario: A browser revalidates

- **WHEN** a browser holding the list sends `If-Modified-Since` equal to its `Last-Modified`, and nothing changed since
- **THEN** it gets a 304 with no body and the same caching instructions as the 200

#### Scenario: A date in the future

- **WHEN** a client sends `If-Modified-Since` with a date later than the current time (a small allowance for clock difference aside)
- **THEN** it gets the full list with a 200, not a 304

#### Scenario: Through the CDN

- **WHEN** the CDN holds the list and a visitor requests it
- **THEN** the CDN confirms its copy with the site before answering, and the site answers that check with a 304 with no body

### Requirement: A marked change shows through a shared cache

After a change that marks the collection list as changed (a new collection, Refresh collection list, a colour save or reset, a media run), the next request for any form of the list, by artist, by `at`, with or without `originals` and `ids`, SHALL get the changed list, even when a shared cache holds the earlier one.

#### Scenario: A new collection drops

- **WHEN** the CDN holds the unfiltered list and a new collection is indexed
- **THEN** the next visitor to load the list, new or returning, gets it with the new collection

#### Scenario: A colour save

- **WHEN** the CDN holds the idntt list, an admin then saves the background of an idntt collection, and a visitor loads the idntt list
- **THEN** the visitor gets the list with the new background

#### Scenario: A past list

- **WHEN** the CDN holds `/api/v1/collections?at=2025-01-01T00:00:00Z` and an admin then saves the background of a collection created before that time
- **THEN** the next request for that address gets the new background

### Requirement: Collection list errors are not stored

Every response the site builds for `GET /api/v1/collections`, and for any other method on that address, with a status other than 200 and 304 SHALL tell every cache not to store it. That includes the web server's own error answer. A 502 or 504 made by a proxy in front of the site is not the site's response, and a shared cache does not store it by default.

#### Scenario: Invalid input

- **WHEN** a client requests `/api/v1/collections?originals=maybe` twice
- **THEN** both get 400 from the site with the error body, each marked not to be stored, and the CDN answers neither from a stored copy

#### Scenario: Server error

- **WHEN** the list fails with a 500 while the CDN holds no copy
- **THEN** the 500 is marked not to be stored, and the next request is answered by the site

#### Scenario: Another method

- **WHEN** a client sends `POST` or `HEAD` to `/api/v1/collections`
- **THEN** the answer is marked not to be stored
