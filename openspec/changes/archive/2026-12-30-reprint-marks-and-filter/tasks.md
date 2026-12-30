# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` and `packages/lib` have no build). Production is read-only: no task writes to it. Do not add a changelog entry: the owner has not announced RS yet.

## 1. Trade notifications

- [x] 1.1 In `packages/api/src/schemas/offer.ts`, turn `shownSerialSchema` into `shownCopySchema` with `reprint: reprintSchema`, make `ShownCopy` its type and drop `ShownSerial`; change the type in the four worker files of design.md, Decision 1. Verify: `offer.test.ts` parses a `wrong_copy` and an `away` payload with `reprint: true` and keeps it, and one without the field and adds none.
- [x] 1.2 In `shownCopies` (`packages/api/src/services/offer/verify.ts`), read `isReprint` and spread `reprintField`. Say in `packages/api/docs/notifications.md`, Trade notes, that a named copy carries `reprint`, absent on an original and on older rows. Verify: a throwaway script, run with `.env.local` (indexer read-only), gets `reprint: true` for a known reprint, no such key for an original, and the same serials as before; the worker's import-boundary test passes.
- [x] 1.3 Test the texts in `apps/web/src/features/offers/format.test.ts`: `wrong_copy`, `wrong_copy_declined`, `wrong_copy_due`, `wrong_copy_auto_accepted` and both `away` texts with a reprint, and `wrong_copy` with no `reprint` key. Verify: they pass with no change to `tradeNotificationText`; then, with rows inserted in the local database, the bell, as a popover and as the phone's sheet, reads as `specs/web-reprints/spec.md` says in en, ko and ja.

## 2. My trades and collapsed offers

- [x] 2.1 Mark the names in `offerSummary` (design.md, Decision 2). Verify: `format.test.ts` covers a reprint, an original, an ask for any copy, and four objekts of which the last is a reprint; on a local copy, My trades shows it at 1440 px and 390 px.
- [x] 2.2 Mark the thumbnails in `ThumbStrip` (`offer-card.tsx`) with `asReprint`. Verify on a local copy: a collapsed offer shows RS on the reprint only, the whole chip fits the 24 px thumbnail at 1440 px and 390 px, light and dark, and the accessibility tree has Reprint once, in the summary. Show the owner a screenshot.

## 3. The Version filter

- [x] 3.1 Add `OBJEKT_VERSIONS` and `ObjektVersion` to `packages/lib/src/reprint.ts`, and `versionOf` to `apps/web/src/features/objekt/reprint.ts` (design.md, Decision 4). Verify: `reprint.test.ts` covers a marked copy, an unmarked copy, a hidden-serial entry with and without the mark, a collection, and a counted row with `copies`.
- [x] 3.2 Add `version` to `filterSearchSchema` and its line to `filterObjekts`. Verify: `filter-utils.test.ts` covers both values over the six rows of 3.1, together with `transferable` and a search, and an unknown value read as none.
- [x] 3.3 Add `VersionFilter` (`apps/web/src/features/filters/version-filter.tsx`), its chip in `use-active-chips.ts`, and `filter_version` and `objekt_original` in en, ko and ja (design.md, Decisions 6 and 8). Put it in the `extras` of `CollectionView` and `ListView` under their conditions. Verify at 1440 px and 390 px, by keyboard and with a screen reader: each scenario of "Version filter" and "Version filter on the URL"; the console shows no facet parity error; want lists, unbound lists and the spin account's page have no control.
- [x] 3.4 Pass `oneVersion` from `CollectionView`, send the loaded copies in `toSource` when it is set, and say so in the dialog while copies are still loading (`list_add_copies_loading`, en, ko and ja). Verify: `add-to-list-source.test.ts` has a combined tile with one version's copies still loading or not, which sends those token ids, and `add-to-list-text.test.ts` has the text; on a local copy, each scenario of "Adding one version to a list" is checked, with a held-back second page for "Still loading".

## 4. Check the whole

- [x] 4.1 On a local copy, with a profile that holds an original and two reprints of one collection, walk "What the Version filter matches" and "Version filter with Combine": hidden serials, Show missing, Compare, a checkpoint, a set with both versions, a pinned copy, Show my matches and Discord format. Verify: each matches the spec, and with All chosen the pages are as they were.
- [x] 4.2 On a local bound sale list with originals, reprints and a set of both, run RS, Select all, Set price, with Combine off and on. Verify: the local database has the new price on the loose reprints only, and the set and the originals are unchanged. Production is not written to.
- [x] 4.3 State which `AGENTS.md` files changed: none is expected, since no convention, trap or workflow changes. Verify: `bun run check` and `openspec validate reprint-marks-and-filter --strict` pass.

## Workflow follow-up

- A native reader checks the ko and ja strings.
- Deploy the web and the worker, in either order. A day later, read-only: a new wrong-copy notification of a reprint carries `reprint` in its payload, and Sentry is clean. Read on 2026-12-30: Sentry clean; 10 wrong copies since the release, none of their 20 objekts a reprint, so the payload is still to be seen.
- Archive this change before `original-and-reprint-price`, which reuses `ObjektVersion` and `versionOf`.
