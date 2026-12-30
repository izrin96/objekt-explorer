# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` and `packages/lib` have no build). Start only when `want-a-version` is archived. Production is read-only. A timing on production needs the owner's go-ahead for that run, uses `PGOPTIONS='-c default_transaction_read_only=on'`, and is written down here with the median and the range. Do not add a changelog entry: the owner has not announced RS yet. No `git stash`: use a WIP commit.

## 1. The rule

- [x] 1.1 Compare this change with the specs after the archive of `want-a-version`: the text of "Reset on Browse" and what "Filters" says of a collection filter (`web-trade-browse`), and the text of "Version filter" and "What the Version filter matches" (`web-reprints`). Verify: each difference from the text the deltas started from is carried into them, and `openspec validate trade-version-filter --strict` passes.
  - Done: compared the deltas with `web-trade-browse` and `web-reprints` as they read after the archive (`ef911bb91`): "Reset on Browse", "Version filter" and "What the Version filter matches" differ from the deltas only by what the deltas add, and nothing "Filters" says of a collection filter conflicts. Nothing to carry. `openspec validate trade-version-filter --strict`: valid.
- [x] 1.2 Add `keepsVersion` and `version` on `PostFilter`, and call it in `isRelated` (`packages/api/src/lib/trade-feed.ts`; design.md, Decision 1). Verify: `trade-feed.test.ts` covers, for Original and RS: a marked copy, an unmarked one, an undecided one, an entry with no copy, a want for each version and for Any, each in a collection that can and one that can't be a reprint; and a covered rule entry. The tests there today pass unchanged but for `version: null` in `NO_FILTER`.
  - Done: `bun test src/lib/trade-feed.test.ts`: 158 pass, 0 fail, with every listed case for both versions. Old tests unchanged but for `version: null` (in `NO_FILTER` and the one filter written out in full).
- [x] 1.3 Test what follows from the rule in `trade-feed.test.ts`. Verify: a mixed stack gives one tile with the right count and mark; a set with one reprint stays whole; a rule tile counts and pictures only what is kept; `others` gives "of N"; a post with nothing left is null.
  - Done: same run: "assemblePost with a version" covers the mixed stack, the set, the rule tile, `others` and the null post.
- [x] 1.4 On a want side with `onlyMatches`, look up `wantKey(slug, chosen)` for a collection that can be a reprint (Decision 3). Verify: `trade-feed.test.ts` covers a viewer with an Original only, with both, and with an undecided copy, against wants for Any and for RS; the same post without `onlyMatches` keeps the want; and `match` is the same with and without a version.
  - Done: same run: "assemblePost with a version and Only matches". `bun run check` exit 0.

## 2. The feed

- [x] 2.1 Move the opening time of the reprint sale to `REPRINT_2026` in `packages/lib/src/reprint.ts` and read it in `apps/worker/src/lib/reprint-rule.ts`. Verify: the worker's tests pass unchanged.
  - Done: `REPRINT_2026.opensAt`; `bun test` in `apps/worker`: 988 pass, 0 fail, no test changed.
- [x] 2.2 Add `version` to `browseFiltersSchema`, with a description that says a copy whose version is not known is left out. Verify: `schemas/trade.test.ts` covers both values, none and an unknown one, which is refused.
  - Done: `schemas/trade.test.ts` "version filter": both values, none, and `first` refused. Passes.
- [x] 2.3 Add `version` to `ordersFingerprint`, left out of the JSON when none is chosen, and pass it from `peopleFeed`. Verify: `trade-people-order.test.ts` has the fingerprint of a fixed input without a version equal to a value written down from `main`, and a different one for each version.
  - Done: `trade-people-order.test.ts`: the expected `c29be465bf9b3d45e1a2217a0e339cc49be6f7e3` was computed by running `git show main:packages/api/src/lib/trade-people-order.ts`; unchanged with no version, different for each version. Passes.
- [x] 2.4 Add `services/trade/feed/reprints.ts` with `reprintableSlugs` and `reprintSides` (Decision 4). Keep the facets, and the choice of `slugs` and `reprintLists` from the pairs, in a pure module. Verify: unit tests cover that the facets agree with `canBeReprint` for every artist, season and type, and the choice with a member filter, with `slug`, and with nothing left; the worker's import-boundary test passes.
  - Done: `lib/trade-reprint.ts` with `trade-reprint.test.ts`; the worker's tests, the import-boundary one among them, pass. `resolveFilterSlugs` moved to its own `feed/filter-slugs.ts`, so that `reprints.ts` and `posts.ts` don't import each other.
- [x] 2.5 Resolve the version in `resolveFeed`, pass it to `assemblePost`, set `narrowed`, and add `reprintLists` to `FeedQuery` and `feedWhere`. Verify on a local copy: with no version, the SQL text of the three feed reads is the same as on `main`; with RS, `EXPLAIN` of `fetchBumpPeople` shows no nested loop over `on_trade`; every post stage 2 keeps for RS with the new test removed is also listed with it.
  - Done: a script captured the SQL of `fetchBumpPeople`, `fetchFeedOwners` and `fetchPersonRows` over 192 combinations of viewer, type, slugs, slug, matches and cursor, before and after: byte-identical. On the local database, `EXPLAIN (ANALYZE)` of `fetchBumpPeople` with RS (34 ms) has no nested loop over `on_trade`: its three CTE scans feed hash joins. Over everything on Trade there, the posts stage 2 keeps with and without the new test are the same ids: all 684, WTS 71, WTT 613, WTB 64 (rows stage 1 lists: 1134 to 684, 412 to 71).
- [x] 2.6 Check the feed on a local copy, with rows set by hand: an original, a reprint and an undecided copy of one collection, wants for each version and for Any, a rule, and a set of both. Verify: each scenario of `specs/web-trade-browse/spec.md` about what a side keeps, and of `specs/api-openapi/spec.md`, holds in the answer of `/api/v1/trade/people`; with 60 sellers of whom 40 hold a reprint, WTS and RS give 12, 12, 12 and 4 people.
  - Done: a script set the rows inside one transaction on the local database and rolled it back (row counts unchanged), with real tokens read from the indexer: an original, a reprint and an unmarked copy of one collection, wants for each version and Any, a rule, a set of both, and a `slug` link. Each listed scenario held in the handler of `/api/v1/trade/people` (signed out) or in `peopleFeed` (signed in), `version=first` was 400 and `spec.json` lists `version`. With no version, 32 answers holding 361 people were identical to `main`'s code on the same rows. 60 sellers of whom 40 hold a reprint: WTS and RS gave 12, 12, 12, 4 as a viewer who hid the database's own 30 matching people; signed out, with them, 12, 12, 12, 12, 12, 10.

## 3. Timing

- [ ] 3.1 **Needs the owner's go-ahead.** Time on production, read-only, five rounds each: `reprintSides()` without its cache; Browse with RS, and with RS and WTS; For you with RS for an account with many wants and one with many haves; Browse and For you with All, on `main` and on the branch. Verify: the numbers are here; `reprintSides()` takes under 1 second, or is changed as design.md, Risks says and timed again; All is no slower than its own spread; the owner agrees before the release.

## 4. The page

- [x] 4.1 Pass `version` through `toBrowseInput`, and add `offersVersion` (`apps/web/src/features/trade/browse-search.ts`). Verify: `browse-search.test.ts` covers the input with and without a version, `version` kept by `browseRedirect`, `forYouNormalise` and `forYouFallback`, and `offersVersion` for idntt alone, for idntt with ARTMS, with `slug`, and with a version in the URL.
  - Done: `browse-search.test.ts` "version": the input with, without and with an unknown version, the three redirects, and `offersVersion` for idntt alone, idntt with ARTMS, `slug` and a version. 42 pass. An empty artist selection means every artist, so it offers the filter too.
- [ ] 4.2 Put `VersionFilter`, unchanged, in `BrowseFilters` as an extra of the sheet and of the row, with its chip, and count it in `collectionFiltering` (Decision 5). Verify: Tab goes through the facets, Version, the Post type menu, then Reset; the console shows no facet parity error; on Browse and For you, choosing, removing the chip and Reset each change the URL and the feed.
  - Built, not verified, so left open: the Tab walk, the console and the clicks need a browser. Seen in the server-rendered `/trade` on a local dev server: the row reads Type, Version, Post type, Reset; `version=reprint` and `original` add the chip; `first` adds none; idntt alone has no dropdown, and with `version=reprint` has it, the chip and "Nobody has a list on Trade that fits these filters."
- [ ] 4.3 Check Browse and For you in a browser at 1280, 390 and 320 px, light and dark, in en, ko and ja, on a local copy. Verify: each scenario of "Where the Version filter sits", "Version filter on Trade" and "The whole list under Version"; the page doesn't scroll sideways at any width; the dropdown and the chip read Reprint to a screen reader; Back returns to the same choice.

## 5. Close

- [ ] 5.1 Walk the flow on a local copy with two accounts: rin.trades lists an original and a reprint and wants one collection as Any, and mia has only an original of it. Verify: Browse and For you, under All, Original, RS and Can swap, agree with "The version the viewer would give" and "Version changes no match", and a list page's own Version filter still shows a new copy under Original.
- [x] 5.2 Add to `packages/api/docs/trade.md`, Versions: the version filter runs in stage 2, `reprintSides` is only stage 1's wider set, and a version not known shows under neither. Say whether `apps/web/docs/trade.md` and any `AGENTS.md` changed (none is expected). Verify: `bun run check` and `openspec validate trade-version-filter --strict` pass.
  - Done: added to `packages/api/docs/trade.md`, Versions. `apps/web/docs/trade.md` and the `AGENTS.md` files are unchanged. `bun run check` exit 0; `openspec validate trade-version-filter --strict`: valid.

## Workflow follow-up

- Archive after `want-a-version`.
- In the owner's notes: take what this change built out of "RS (reprints): what was left over", and add a version on Make offer for this objekt.
