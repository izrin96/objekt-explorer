# Proposal

## Why

A reprint (RS) and an original of one objekt sell for different prices, but Market keeps one floor for both. One cheap RS sets the floor shown for the Original, and the price history then shows a fall that never happened. Buyers and sellers read a wrong price.

## What Changes

It ships in four releases, each useful without the next.

1. **Floors apart.** A Market tile shows an Original floor and an RS floor when RS copies are for sale. The Market tab shows both, and a Version dropdown there shows the figures and listings of one version. `/api/v1` gains the same figures.
2. **Recorded apart.** The hourly job also stores the floor, median and number of listings of each version. Nothing shows yet. Each day it waits is a day that can never be split.
3. **Version filter on Market.** All, Original or RS, as on list pages and Trade. Count, floor, sorts and floor range follow it.
4. **History by version.** The chart, the trend and the change under Floor follow the Version dropdown.

Rules that hold throughout:

- **The copy decides.** Every listing on Market names a copy, and its mark says Original or RS, with or without its serial shown.
- **A copy too new to be marked** (about 25 minutes) counts under All and in neither version.
- **A collection with no RS for sale looks as it does today.**
- **History from before the split** stays whole under All. Original shows the days before the reprint sale opened, and leaves out the days when both were recorded together.
- **Nothing in `/api/v1` changes meaning.** Existing fields still cover both versions. New fields and one optional parameter tell them apart.

Routes: `/market`, the objekt drawer's Market tab wherever it opens, and `/api/v1/market`, `/market/{collectionSlug}/listings`, `/stats` and `/history`.

## Non-goals

- Splitting days already recorded. The listings of those days are gone.
- Two tiles for one collection.
- Compare and Show my matches on Market. Compare still asks per collection whether it is for sale; Show my matches already goes by version.
- A version on Make offer, on the drawer's On Trade line, or when adding a Market tile to a list.
- Sets in Market.
- A changelog entry, until the owner announces RS.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-market`: the tile, the Market tab, the filter, the daily record and the chart, per version.
- `web-reprints`: RS may stand beside a price on a tile that names no copy.
- `api-openapi`: figures per version, and `version` on listings and history.

## Impact

- **Database:** six nullable columns on `collection_price_history`, for release 2. The web and the worker running now ignore them, so the migration can run any time before the new worker.
- `packages/api`: `services/market/`, `routers/market.ts`, `schemas/market.ts`, one new file for the versions of listings.
- `apps/worker`: `job/snapshot-price-history.ts`, which now also reads the indexer.
- `apps/web`: `features/market/`, `features/objekt/drawer/market.tsx`, `features/filters/`, and two strings in en, ko and ja.
- **Query cost:** Market's summary gains one read of recent listings and one of the indexer, at most once a minute (design.md, Decision 2).
- Independent of `compare-by-version`.
