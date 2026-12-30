# Design

## Context

See proposal.md for why. What the code does today:

- **The mark is already in the data the web reads.** `OfferItemView.reprint` comes from `itemViews` (`packages/api/src/services/offer/view.ts`), which offers, trades and My trades (`trade-history.ts`) share. It is absent on an ask for any copy (`objektId === null`). `offerSummary` and `ThumbStrip` drop it.
- **A notification has no mark to show.** `serialText` takes `reprint`, but `shownCopies` (`services/offer/verify.ts`) doesn't read it, and `shownSerialSchema` (`schemas/offer.ts`) has no field for it, so the output check would strip it.
- **Every row a filter sees has `reprint` where its copy is marked:** owned copies (`joinOwned`), a checkpoint's copies (the same columns), bound list entries with and without serials (`buildProfileListEntries`), and Compare, which builds its rows with the same function.
- **A row with hidden serials has no `serial`, so `isObjektOwned` is false for it.** It has `transferable`. A collection never has `transferable` (`features/list/untransferable.ts` already relies on that), and neither has a counted row of the spin account (`HeldObjekt`).
- **One schema serves many pages.** `filterSearchSchema` is the search of the collection, list, home, market, activity, trade, progress and statistics routes. `filterObjekts` runs on the collection page, lists, home, market, progress, statistics and, through `toFilterSearch`, the pickers.

## Goals / Non-Goals

**Goals:** one place that says which version a row is, one new key in the existing filter system, and no new read.

**Non-Goals:** the shared rule `canBeReprint` and `list_entries.version`, which come with `original-and-reprint-price`; any change to `SetPriceDialog`, to `SelectBar` or to how sets are filtered.

## Decisions

### 1. The payload carries the mark, written once

`shownSerialSchema` becomes `shownCopySchema` with `reprint: reprintSchema`, and `ShownCopy` is its type. `ShownSerial` goes: the two would be the same. Its users are four worker files, by type only (`job/trade-verifier/index.ts`, `lib/leg-marks.ts`, `lib/wrong-copies.ts`, `lib/copy-accept.ts`).

`shownCopies` (`shownSerials` before this change) selects `isReprint` in the read it already makes and spreads `reprintField(row.reprint)`, so an original's payload stays byte for byte as it is. Every writer passes the object through: `wrongCopyNote`, `awayNotes`, `autoAcceptNotes`. `tradeNotificationText` needs no change.

*Alternative:* store token ids and look the mark up when the bell opens. It would mark old rows and follow later corrections, but it adds an indexer read to every bell, and the owner chose to leave stored rows alone.

### 2. The summary says "(Reprint)" in words

In `offerSummary` (`features/offers/format.ts`) each name becomes `reprintName(itemName(item, collections), item.reprint)`. `itemLabel` already names a copy this way. `itemName` itself stays bare: the offer builder and the "still wanted" line use it too, and they are not part of this change.

*Alternative:* the RS chip inside the line. `offerSummary` would have to return nodes instead of a string for both callers, and a chip in a line that is cut off can be cut in half.

### 3. The thumbnails use the card's own chip

`ThumbStrip` (`features/offers/offer-card.tsx`) passes `asReprint(collections[item.collectionSlug], item.reprint)`, as `offer-side-list.tsx` does. The strip is `aria-hidden`, so a screen reader hears only the summary. At `w-6` (24 px) the chip takes about 20 by 16 px of a 24 by 37 px thumbnail, so it fits by a little; task 2.2 checks it.

### 4. One function says which version a row is

In `packages/lib/src/reprint.ts`, `OBJEKT_VERSIONS = ["original", "reprint"] as const` and its type `ObjektVersion`: the words the next two changes store and read.

In `features/objekt/reprint.ts`, `versionOf(objekt: ValidObjekt): ObjektVersion | null`:

1. `isReprint(objekt)`: `"reprint"`.
2. `isObjektOwned(objekt)`, or `"transferable" in objekt`: `"original"`.
3. Otherwise `null`: the row is no copy.

`filterObjekts` gets one line: with `filters.version` set, a row passes when `versionOf(row) === filters.version`. This gives most of the spec with no other code:

- **Show missing:** catalogue rows are `null`, so none passes.
- **Combine:** `buildVirtualData` groups after filtering, so counts, prices, `allReprints` and `ownedCopiesOf` see one version.
- **Sets:** `splitSets` keeps a set whole when one member passes, as for every filter.
- **Pins:** `isFiltering` reads every key, so pins lose their place and can't be dragged, as with any filter.
- **Discord format:** it is built from the filtered rows, so it lists the chosen version.
- **Show my matches:** it narrows the filtered rows.

### 5. The URL key

`version: z.enum(OBJEKT_VERSIONS).optional().catch(undefined)` in `filterSearchSchema`. `FILTER_KEYS` comes from the schema, so `pickFilters`, Reset, `isFiltering` and `canReset` follow. An old open tab ignores the key. It is one value, not a list, since both together would mean All.

### 6. The control is an extra facet

New `features/filters/version-filter.tsx`: `VersionFilter`, on `SingleSelect` and `useSetFilters`, passed in `extras` as `{ key: "version", active: version !== undefined, Control: VersionFilter }` without `quick`. `FilterBar` then shows it in the toolbar from `md`, in the sheet below it, counts it on the Filters button, and keeps the facet parity check happy.

- **Options:** All, Original, and RS with `label: <ReprintChip />` and `text: "RS"`.
- **Collection page:** in `extras`, unless `isSpinAddress(address)`.
- **List page:** in `extras` when `list.isProfileBind`. A want list is never bound.
- **Shown always there,** also when no copy is a reprint. Hiding it would make it appear while pages load.
- **Chip:** `buildChips` adds `key: "version"`, name Version, value "RS" or Original. Its `label`, which the remove button reads, says Reprint.

*Alternatives:* a `LONG_TAIL` field needs two renderings, a row for the sheet and a select for the toolbar, and a second list of fields for bound lists. A toggle like Transferable can't say Original.

### 7. Add to list while the collection loads

On a combined tile, `toSource` sends the collection, not the copies, while `copiesPartial` is true, and the server then adds every copy the profile holds. With RS chosen that would add originals. `CollectionView` also passes `oneVersion` when a version is chosen, and `toSource` then sends the loaded copies. The dialog says that only those are listed and added (`list_add_copies_loading`), since the usual text promises every copy.

### 8. Strings

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `filter_version` | Version | 버전 | バージョン |
| `objekt_original` | Original | Original | Original |

Original stays in Latin letters, as Reprint does in ko and ja. RS is not a message (`ReprintChip`). All is `filter_all`, and Reprint is `objekt_reprint` and `objekt_reprint_name`.

### What does not pick the filter up

- **Auto rules:** `listRuleInputSchema` and the rule dialog have their own fields. Nothing makes a rule from a page's filters.
- **Pickers:** `toFilterSearch` copies six named facets and the search.
- **Server reads:** Trade, activity and trade history send named facets (`collectionFiltersSchema`), which have no version.
- **Saved filters:** there are none, only URLs.

## Risks / Trade-offs

- [A hand-edited `?version=` on a page without the control: home, market, Progress, want lists and unlinked lists show nothing, Statistics counts only that version, and activity and Trade history show the chip without filtering] → No link in the app carries filters from one page to another. The chip or Reset removes it, as with a stray `priced` today.
- [A reprint too new to be marked counts as Original, so an owner may price it as one] → Accepted by the owner. It moves to RS after the next read, once the job has run.
- [Ticks made before choosing a version stay, and the bar counts them, though Set price skips what is hidden] → As with every filter today. Select all replaces the ticks, so the flow in the spec counts right.
- [Select all also ticks an original that is in a set with a reprint] → Set price leaves sets out (`looseOf`). Remove from list would take the whole set, as it does under any filter.
- [A notification written before the copy was marked never gets the mark] → Accepted; the trade page shows the current mark.

## Migration Plan

No migration. Web and worker deploy in either order: `reprint` is optional, an old web strips it, and a new web reads an old row as unmarked. A rollback of either needs no clean-up.
