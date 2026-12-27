# Design

## Context

See proposal.md for why. The owner asked for previews on every page on 2026-12-26 and chose to show artworks on trade posts, which the trade pages' spec used to forbid.

The web's Docker image ships `dist` and `server.js`, with no `node_modules` and no system fonts, and the build bundles every dependency (`ssr.noExternal`).

## Decisions

### 1. A URL names what to draw, never the text

`/og/<kind>/<name>[/<name>].png`, built and read by `apps/web/src/features/og/target.ts`. The server reads the data itself, so nobody can make the site draw a text of their own.

*Alternative: title and description in the query.* No database read, but anyone could publish a card in the site's name.

### 2. One read, as a signed-out visitor

`loadOgCard` (`lib/server/og/load-card.ts`) turns a target into an `OgCard`, the closed set of card kinds in `features/og/card.ts`, or null for no card. A page can name a card that its visitor-only read then refuses, so null answers with a redirect to the home card, alike for unknown, hidden and unlinked; only a malformed path is a 404. It never reads the request's session and reuses each page's own rule:

| Card | Rule | Code |
|---|---|---|
| list | not post-only, its owner still holds its profile | `fetchListForCard`, sharing its rule with `heldProfileLists` |
| person, post | what Trade shows a signed-out visitor | `resolveTradePerson`, `peopleFeed(null, …)`, `slugTarget` |
| profile | a stored row, or a valid address | `fetchStoredProfile` |
| objekt | the collection exists | `fetchCollectionsBySlug` |

`fetchUserByIdentifier` may ask Cosmo and write rows, so its database read is split out as `fetchStoredProfile`.

### 3. Takumi draws, from local files

`renderOgCard` (`lib/server/og/render.tsx`) uses `@takumi-rs/core`, which draws JSX off the main thread. A build step in `vite.config.ts` copies its native package for the building machine, and the font files, into `dist/server/node_modules`. The Dockerfile does not change.

*Alternative: `takumi-js`.* It also depends on the WebAssembly build. *Alternative: a font service.* Every new name would wait for another company's server.

Fonts add about 21 MB: Noto Sans SC 9.3, JP 5.3, KR 5.2, the rest under 2. A card loads only the files its characters need. Emoji are Twemoji, because Noto Color Emoji draws blank in Takumi.

### 4. Artwork comes from the site's own hosts

The renderer fetches only over HTTPS from the three artwork hosts, up to 5 MB and 3 seconds each. A failed one leaves its colour.

### 5. The cache is the edge, then the process

Images last an hour at most, process and edge together; 404s and fallbacks a minute, and "no card" a minute in each. The process keeps 60 images for five minutes, shares one drawing between simultaneous requests, draws three at once and queues 30. The fallback card has a place of its own, so stuck cards can't hold it up. A drawing keeps its place until it ends, even past its 20 s deadline, so slow reads can't pile up. Neither database pool has a query timeout, so a place is taken back after 60 s at the latest. More than that answers 503, which nothing caches.

*Alternative: Redis.* Images of 23 to 605 KB would push out the entries pages depend on.

### 6. Tags

`generateMetadata` (`lib/meta.ts`) takes one `social` object and writes the Open Graph and X tags together. The root route writes the home card's, and a page's tags replace them by name. The root gives the cards' size, except on a route that sets `staticData.previewSizeMayBeUnknown`: a live session's thumbnail has a size we don't know.

## Measured, 2026-12-26

Inside the container on a 10-core Mac, arm64, artwork already cached unless said:

- First card with its downloads: 256 ms. After that: median 10.7 ms, worst 14.1 ms over 40 cards with new text.
- Longest event-loop gap with three cards at once: 10 ms.
- The image grows by 28.6 MB (30.1 MB on x64).

Reads, from a machine about 95 ms from the indexer: 100 to 360 ms for most cards, 1.3 s for the first read of a profile with 108,846 objekts.

## Risks

- **Discord and X keep their own copy**, so a changed list may show its old card longer than an hour.
- **Scripts with no font** (Arabic, Hebrew, Hindi) draw as boxes when a whole name is written in them.
- **Twemoji is CC-BY 4.0** and asks for a credit. Its licence file ships in the image, and the About dialog credits it.
