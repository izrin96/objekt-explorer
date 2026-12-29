# Tasks

Build this after `another-price-on-a-list` and `reprint-marks-and-filter` are archived. Each task ends with lint, typecheck and build passing for the packages it touches (`packages/*` have no build). Tests cover pure modules only. Production is read-only: no task writes to it, and the owner runs every migration, on the local database too. Do not add a changelog entry: the owner has not announced RS yet.

## 1. The rule and the column

- [x] 1.1 Add `REPRINT_2026` and `canBeReprint` to `packages/lib/src/reprint.ts`, and build `ARTISTS_2026` and `SEASONS_2026` in `apps/worker/src/lib/reprint-rule.ts` from it (design.md, Decision 2). Verify: `packages/lib/src/reprint.test.ts` covers each season for both artists, an idntt objekt, an offline one, Atom02 and Cream02; `reprint-rule.test.ts` has every pair of `REPRINT_SEASONS` pass `canBeReprint`, and its other tests pass unchanged; the worker's import-boundary test passes.
- [x] 1.2 Add `version` and its check to `listEntries` in `packages/db/src/schema.ts`, and the migration `<timestamp>_list_entry_version` with the SQL of design.md, Decision 1. With the owner's OK, `db:generate` makes the snapshot (it reads the schema files and opens no connection); then write the SQL by hand. Verify: a second `db:generate` finds nothing to change; after the owner has run it on the local database, `\d list_entries` shows the column, the check and `list_entries_version_idx`, every row is null, and an insert with `version = 'first'` is refused.
- [x] 1.3 Add `versionSchema`, `takesVersion` and the refusal `list_version` to `schemas/list.ts`, its case in `apps/web/src/lib/refusal.ts`, and all strings of design.md, Decision 12, in en, ko and ja. Verify: `list.test.ts` covers `takesVersion` for the four types, bound and not; every key is in the three files, and paraglide is regenerated.

## 2. Writing asks

- [x] 2.1 Add `packages/lib/src/list-version.ts` with `sideAsk`, `planVersionAdds` and `planVersionPrices` (Decisions 4, 6 and 7). Verify: `list-version.test.ts` covers each row of the table in Decision 6; blank price, blank note and both blank; QYOP over a price; null rows beside a new Original and beside a new RS; old rows with two asks; and Skip duplicates for null, RS and Original.
- [x] 2.2 Add `readVersionRows` and `writeSideAsks` in `services/list/version-asks.ts`, and turn `knownSlugs` into `readCollections` (Decisions 3 and 5). Verify on the local database, in a transaction rolled back at the end: a side changes and the other doesn't, null rows become Original when asked, and a second run updates 0 rows.
- [x] 2.3 Add `versions` to the `collections` source and the new path to `addEntries`; keep the old path for input without it, and refuse a version where Decision 3 says. Verify on the local site: each scenario of "Adding a version already there" and "Duplicates by version"; two adds sent at once, 20 times over, always leave one ask for the version; the same call without `versions` leaves the first price alone; a want, have and general list add as before.
- [x] 2.4 Time an add of one objekt, an add of 5,000, and `EXPLAIN (ANALYZE, BUFFERS)` of `writeSideAsks`, on a local unlinked sale list of 50,000 entries. Verify: the plan reads `list_entries` once, through `list_entries_list_idx`; the add of one takes under 300 ms on the server and writes only that collection's rows. Write the numbers into design.md, Decision 5; if they are worse, stop and report.
- [x] 2.5 Add `list.setVersionPrices`, and `everyCopy` to `updateEntryPrices` (Decision 6). Verify on the local site by calling them: each scenario of "Saving prices by version" and "Set price on several collections"; Cream02, a bound list, someone else's list and a collection no longer there are refused with nothing written; without `everyCopy`, and on a bound list with it, only the named entries change.

## 3. Reading

- [x] 3.1 Add `version` to `ListEntryFields`, `listEntryFields`, `EntryPick` and `entryFields` (Decision 10). Verify: `GET /api/v1/lists/{slug}/entries` on the local site has it on the entries with one and on no other; the response of a list with no versions is byte for byte as before; `/api/v1` docs name the field.
- [x] 3.2 Add `version` to `listCsv` as the last column, empty on rule lines. Verify: `list-csv.test.ts` covers Original, RS, none, a bound reprint and a rule line, with the header order pinned.
- [x] 3.3 Carry versions through `planCopy` and `buildCopyRows` (Decision 9). Verify: `list-copy.test.ts` covers the four rows of its table, an RS-only collection the profile holds no reprint of (left out), and a source with RS and null rows of one collection (every copy); then each scenario of "Versions in copies" on the local site.
- [x] 3.4 Order and side the entries in `hydrateCards`, add `asks` to `CardView`, and draw them in `ObjektCardMessage`. Put the choice of sides in a pure function in `@repo/lib/list-version`. Verify: its test covers both sides, RS only, null and RS, null only with two asks, and an entry in a set; on the local site, a card from each kind of list reads as `specs/web-chat/spec.md` says, and a card from a bound list, with and without serials, is as before.

## 4. The list page

- [x] 4.1 Make `isReprint`, `versionOf` and `stackFront` read `version`, and draw versions in `notedPrices` and `PriceLines` (Decision 10). Verify: `reprint.test.ts` and `list-price.test.ts` cover Original and RS, RS alone twice, null and RS, a version with no price, old rows with notes, and that the lines keep RS last; on the local site at 1440 px and 390 px, light and dark, as owner and visitor, with Combine on and off, tiles and the drawer read as the specs say, and no unlinked list offers the Version filter.
- [x] 4.2 Add `pricedEntries` to `list-price.ts` and use it in `openPrice` in `list-view.tsx`; send `everyCopy: true` from `SetPriceForm` on such a list. Verify: `list-price.test.ts` covers one eligible collection from one of its tiles, three copies with no versions possible, two collections, one version of two ticked, and a bound list (unchanged); on the local site the dialog's count is the number of entries that change.
- [x] 4.3 Add `SetVersionPricesForm` and show it in `SetPriceDialog` for one eligible collection. Verify on the local site, by keyboard and with a screen reader, at 1440 px and 390 px: each scenario of "Set price by version", "Saving prices by version" and "Set price says what saving does"; the second group is read as Reprint; both boxes and the buttons can be reached at 390 px; focus goes back to what opened it. The trade composer's Set price and a bound list's are unchanged.
- [x] 4.4 Remove Add another price (Decision 11). Verify: a search for each removed name and key finds nothing in `apps/web/src` and `messages/`; the menu and Set price have no such item; ticks and Remove from list on a combined card work as before.
- [x] 4.5 Send `versions` from `toSource` and `addToListInput`, pass `stackFront(objekts)` from the list page's menu, and show `list_add_price_hint_same` (Decision 7). Verify: `add-to-list-source.test.ts` covers a reprint, an original, a collection, an RS entry, a combined tile of each kind, `copiesPartial`, a reprint of a season `canBeReprint` refuses, repeats with Skip duplicates on, and a want, bound and general target with no `versions`; then each scenario of "Adding from a tile that shows RS" on the local site.

## 5. Import and Discord

- [x] 5.1 Read the `version` column in `import-rows.ts` and give it to the template (Decision 8). Verify: `import-rows.test.ts` covers each accepted word and case, empty, "first", a file with no column, the column on a bound, want and general list, and `listCsv` output read back with both versions; `template.test.ts` has it for an unlinked sale list only.
- [x] 5.2 Add the third path to `planImport`, `repriced` and `overruled` to `ImportResult`, and `writeSideAsks` to `saveImport`. Verify: `list-import.test.ts` covers each scenario of "Import version", "Import changes asks" and "Import into an unbound list", a price and a note in two rows of one version, and the same file planned twice; every other test there passes unchanged.
- [x] 5.3 Keep repriced rows in `pinToPreview`, show the two new sections and the count of updates, and allow Import when only asks change. Verify: `save-rows.test.ts` covers a version whose ask comes from two rows, and a result without the new fields (an old server); on the local site, a file with new, repriced, overruled and faulty rows previews and saves as the spec says, and Cancel changes nothing.
- [x] 5.4 Write the marks in `features/discord/format.ts` and return `version` from `fetchPartialOwnedListCollections`. Verify: `format.test.ts` covers both versions, quantities, lower case, every grouping and style, and no version; the list page's dialog and the account menu's give the same text for one list, in English with the site in ko.

## 6. Check the whole

- [x] 6.1 On a local unlinked sale list with old rows (two asks, notes "Original" and "Reprint"), walk: open it, combine, export, import the file back, copy it. Then set the price, add and import. Verify: nothing changes until the last three, and each of those does what `specs/web-lists/spec.md` says.
- [x] 6.2 Run the web of the commit before this change against the migrated local database, and a tab of it against the new web. Verify: lists open, add, price, import and export; Add another price from the old tab leaves the first price alone.
- [x] 6.3 Add a Versions section to `packages/api/docs/lists.md`: the two sides, `lockList` before any write of an ask, `takesVersion`, and why no index holds the rule. In `apps/worker/AGENTS.md`, Reprints, say that a sale of another season or artist also goes in `canBeReprint`'s source. Say which other `AGENTS.md` files changed: none is expected. Verify: `bun run check` and `openspec validate original-and-reprint-price --strict` pass.

## Workflow follow-up

- A native reader checks the ko and ja strings.
- Before the deploy, the owner runs the migration on production at a quiet time. It gives up after 2 seconds if it can't get the lock; run it again.
- A day later, read-only on production: count the entries by `version`, count collections with more than one ask on a side (about 15 before the release), and check that Sentry is clean.
- After two weeks, remove the add path for input without `versions`.
- Archive this change before `want-a-version` is built.
