# Tasks

Each group is a release of its own, and groups 1 and 2 can be built in either order. Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` and `packages/lib` have no build). Tests cover pure modules only. Production is read-only: a count or a timing there needs the owner's go-ahead for that run, uses `PGOPTIONS='-c default_transaction_read_only=on'`, and is written down here with the median and the range. The owner runs every migration. No changelog entry: the owner has not announced RS yet. No `git stash`: use a WIP commit.

## 1. Floors apart (web)

- [ ] 1.1 **Needs the owner's go-ahead.** Count on production, read-only: listings created since the sale opened in collections that can be a reprint, those marked RS, and the collections with RS alone and with both versions for sale. Verify: the numbers are in design.md, How much it touches.
- [ ] 1.2 Add `services/market/versions.ts` (design.md, Decision 1), with the choice of what is `reprint` and `unknown` in a pure function. Verify: its test covers a marked copy, an unmarked one, one too new, and a token the indexer lacks; the worker's import-boundary test passes with the module imported from the job.
- [ ] 1.3 Give the summary and the stats their figures per version (Decisions 2, 3 and 9), and update their schemas and descriptions. Verify on a throwaway local copy with marks set by hand: the "Version of a listing" scenarios and those of "Market figures per version" hold; over all of Market, every field that exists today is equal before and after; with no marks no row has `versions`; `/api/v1/spec.json` describes the field.
- [ ] 1.4 Add `version` to the listings read, for the site and `/api/v1`. Verify on the same copy: Original, RS and the listings too new add up to all of them, with no listing twice; paging with `limit=2` reaches the end; `version=first` is 400; without it the answer is the same as before.
- [ ] 1.5 **Needs the owner's go-ahead.** Time the summary on production, read-only, old and new in turns, five rounds, with the two added reads timed apart, and `stats` for a collection with many listings. Verify: the numbers are here; the new summary takes at most 15% more than the old, or is changed and timed again; the owner agrees before the release.
- [ ] 1.6 Add `marketFigures` and draw the lines on the tile, with the sort and the floor range of two floors (Decision 4). Verify: its test covers both versions, RS alone, Original beside one too new, only too new, QYOP on either side, and no `versions`; `filter-utils.test.ts` covers a range around either floor, between them and around none. In a browser at 1440 px and 390 px, light and dark, in ko and ja too, each scenario of "Floor per version" and "Sorting and filtering two floors" holds.
- [ ] 1.7 Add the Version dropdown and the All view to the Market tab, with the History row on All only (Decision 5). Verify in a browser, by keyboard and at 390 px: each scenario of "Version on the Market tab" and "Market tab with both versions", but the start from a filtered Market and the one about its history; a collection with no RS sends the same requests and looks as before.

## 2. Recorded apart (migration, worker)

- [ ] 2.1 Add the six columns to `packages/db/src/schema.ts` and write the migration (Decision 7). Verify: a second `db:generate` finds nothing to change; on a throwaway local copy it runs in under a second, every existing row has nulls, the web and the worker of the commit before it read and write the table, and with the table locked by another session it gives up after 2 seconds.
- [ ] 2.2 Fill them in `fetchPriceSnapshot` and `snapshotPriceHistory`, the new columns in `setWhere` too (Decision 6). Verify, through `apps/worker/src/index.ts` on a throwaway copy with the other jobs mocked: each scenario of "Daily record per version" holds; the four old columns equal those the job of `main` writes; a second run changes no row; a copy that becomes marked between two runs changes only the versions; with the indexer out of reach nothing is written or removed and an error is logged.
- [ ] 2.3 In `apps/worker/AGENTS.md`, Price history, say what a null `original_listing_count` means and that the job needs the indexer. Verify: `bun run check` passes.

## 3. Version filter (web)

- [ ] 3.1 Move the rule for when the filter shows to `features/filters/`, and offer `VersionFilter` on `/market` (Decision 10). Verify: the tests of `offersVersion` pass from the new place; Trade shows and hides its filter as before; in a browser each scenario of "Version filter on Market" holds, with the filter sheet and its count at 390 px, Reset, and a shared link.
- [ ] 3.2 Start the Market tab on the version chosen on the page. Verify: scenario "From a filtered Market" holds, and the drawer from a profile, a list and Trade starts on All.

## 4. History by version (web, after group 2 is live)

- [ ] 4.1 Add `version`, `tracking.hasReprint` and `mixed` to the history read, with the choice per day in a pure function (Decisions 6 and 8). Verify: its test covers each cell of the table in Decision 6, a version with no floor on a split day, 26 and 27 December 2026, a collection that can't be a reprint, and `mixed` for a range that holds all, some and none of those days; without `version` the points equal those of before; the scenarios of "Market reads of one version" hold on a local copy.
- [ ] 4.2 Let the History row, the trend, the change and the chart follow the dropdown, add the two strings in en, ko and ja, and keep the dropdown when only the history has an RS. Verify: `market-listing.test.ts` covers the trend on each choice; in a browser at 1440 px and 390 px each scenario of "Price history of one version" and "Days recorded before the split" holds, and a collection with no RS looks as before.
- [ ] 4.3 Say which `AGENTS.md` files changed over the four releases. `packages/api/AGENTS.md` gains one line: a Market read of a version goes through `services/market/versions.ts`, joined, never `= ANY`, on the full summary. Verify: `bun run check`, `bun run build --filter=web` and `openspec validate market-by-version --strict` pass.

## Workflow follow-up

- Archive only after release 4. It changes none of the requirements that `trade-version-filter` changes, so their order does not matter.
- A native reader checks the ko and ja strings.
