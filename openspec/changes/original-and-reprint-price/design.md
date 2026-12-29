# Design

## Context

See proposal.md for why. In this document an **unlinked** list is one not bound to a profile (`isProfileBind` false). What the code does today:

- **Rows are copies.** `list_entries` (`packages/db/src/schema.ts`) is unique on `(list_id, objekt_id)` only, so an unlinked list can hold a collection many times, each row with its own `price`, `is_qyop` and `note`.
- **Adding takes no lock.** For an unlinked have, sale or general list, `addEntries` (`services/list/entries.ts`) reads the slugs already there on the pool, then inserts in a transaction. Two adds at once don't see each other. Only want lists go through `lockList`.
- **Import takes the lock.** `saveImport` plans again under `lockList` with `planImport`, which skips every row whose collection the list already has.
- **The browser drops rows before the save.** `pinToPreview` (`features/list/import/save-rows.ts`) leaves out every row in `onListRows`, so today a row on the list can't change anything.
- **Set price writes entries by id.** `updateEntryPrices` takes up to 50,000 of them and writes one `UPDATE … FROM unnest(…)` (`setEntryPrices`), with no lock.
- **The chat card picks any row.** `hydrateCards` (`services/chat/cards.ts`) reads the entries with no order and takes the first loose one that fits.
- **From `reprint-marks-and-filter`, archived first:** `OBJEKT_VERSIONS` and `ObjektVersion` in `packages/lib/src/reprint.ts`, `versionOf` in `features/objekt/reprint.ts`, and the message `objekt_original`.

Confirmed in the code: matching and Market read a have or sale list only when it is bound (`canBeOnTrade`, `services/trade/lists.ts`), so nothing there reads an unlinked sale list.

## Goals / Non-Goals

**Goals:** one place that decides which copies share an ask; one statement that writes it; no new query on the list page; names that `want-a-version` can extend.

**Non-Goals:** a version on want lists, and a check in the database that one version has one ask. Old rows break that rule on purpose, so no unique index or exclusion can hold it.

## Decisions

### 1. The column

`version: text("version", { enum: ["original", "reprint"] })` on `listEntries`, with a check `list_entries_version_check`. `packages/db` can't import `@repo/lib`, which depends on it, so the two words are written there too; `ObjektVersion` and the column's type fail typecheck when they drift, because `ListEntryFields.version` is assigned from the row.

The migration is `packages/db/migrations/<timestamp>_list_entry_version/`, with this SQL:

```sql
-- Any lock on list_entries this waits on would queue every later reader behind it, so give up
-- after 2 s; rerun at a quiet time.
SELECT set_config('lock_timeout', '2s', true);--> statement-breakpoint
ALTER TABLE "list_entries" ADD COLUMN "version" text;--> statement-breakpoint
-- NOT VALID: every row is null, and checking them would hold the lock for a full scan.
ALTER TABLE "list_entries" ADD CONSTRAINT "list_entries_version_check" CHECK ("version" IN ('original', 'reprint')) NOT VALID;--> statement-breakpoint
CREATE INDEX "list_entries_version_idx" ON "list_entries" ("list_id", "collection_slug", "version") WHERE version IS NOT NULL;
```

Nothing here reads the index. `want-a-version` does, and having it in this migration saves the owner a second one. It is empty, but building it scans the table once under the lock, as `list_entries_bundle_idx` did in `trade_sets`. `CREATE INDEX CONCURRENTLY` is impossible, since Drizzle runs the pending migrations in one transaction.

**`ANALYZE list_entries (version)` runs right after it**, by the owner. After `trade_sets` Postgres had no statistics for its new column and guessed 8,433 rows of 1.69 million, and `market.summary` went from 1.9 to 4.0 s until `ANALYZE list_entries (bundle_id)` ran, in 1.1 s.

A nullable column with no default is a catalogue change only. `NOT VALID` still checks every new write. `VALIDATE` in the same migration would add a second scan under the lock and prove nothing, so it is left out.

*Alternative:* a boolean `is_reprint`. It can't say Original apart from not said.

### 2. One source for what can be a reprint

`packages/lib/src/reprint.ts` gains:

```ts
export const REPRINT_2026 = {
  artists: ["triples", "artms"],
  seasons: ["Atom01", "Binary01", "Cream01", "Divine01", "Ever01"],
} as const;
export function canBeReprint(c: Pick<ValidObjekt, "artist" | "season" | "onOffline">): boolean;
```

`apps/worker/src/lib/reprint-rule.ts` replaces its `ARTISTS_2026` and `SEASONS_2026` lists with these (the order of the seasons is the order of the sale's days, which needs a comment). `REPRINT_SALES` and `REPRINT_SEASONS` are derived as today, so `reprint-db.ts` does not change. A test in `reprint-rule.test.ts` checks that every pair in `REPRINT_SEASONS` passes `canBeReprint`, so a later sale of another season can't be added to the worker alone.

*Alternative:* derive the rule from `REPRINT_SALES` itself. The sale table holds dates and classes and is the worker's; the browser needs none of it.

### 3. Which lists take a version, and the refusal

In `packages/api/src/schemas/list.ts`:

- `versionSchema = z.enum(OBJEKT_VERSIONS)`;
- `takesVersion(type: ListType, isProfileBind: boolean)`: true for a sale list that is not bound. `want-a-version` adds want lists here;
- one new entry in `LIST_REFUSALS`, `list_version`, for a version on a list or a collection that takes none.

`knownSlugs` (`entries.ts`) becomes `readCollections(slugs)`, which selects `slug`, `artist`, `season` and `on_offline` and returns `{ known, versioned }`, both sets of slugs. It is the read each add already makes, with three more columns. A write checks `versioned` before it opens its transaction.

### 4. Two sides, one ask each

New pure module `packages/lib/src/list-version.ts`. A collection on a list has two **sides**: `reprint` (rows with `version = 'reprint'`) and the rest (`original` and null). Every rule follows from that:

- All rows of a side share one ask. So there are two asks at most, and null never makes a third.
- A side that has, or gets, an Original row makes its null rows Original. Null rows are never made RS by an add or an import, only by Set price (Decision 6).

```ts
type Ask = { price: number | null; isQyop: boolean; note: string | null };
type VersionRow = Ask & { id: number; slug: string; version: ObjektVersion | null };
type SideAsk = Ask & { slug: string; reprint: boolean; original: boolean };
sideAsk(held: VersionRow[], given: GivenAsk[]): Ask | null
planVersionAdds(held, adds, { skipDups }): { add, asks: SideAsk[], skipped }
planVersionPrices(held, boxes): { label: ObjektVersion | null, add: ObjektVersion[], asks: SideAsk[] }
```

**The parts of an ask.** An ask has a price part (price or QYOP) and a note part. A part left blank keeps the one already there, taken from the row with the highest id. So an add with only a note doesn't wipe a price. With both parts blank, `asks` is empty and no row on the list changes: the new row just copies the newest ask.

*Alternative:* treat the ask as a whole, so that a blank note clears the note. Rejected: the add form starts empty, so an owner who types only a price would lose the note without being told.

### 5. Newest wins, and what makes it atomic

New `packages/api/src/services/list/version-asks.ts`:

- `readVersionRows(from, listId, slugs)`: the hand-added rows of those slugs, by `id`, with `collection_slug = ANY($1::text[])`.
- `writeSideAsks(tx, listId, asks)`: one statement for any number of collections.

```sql
UPDATE list_entries e
SET price = v.price, is_qyop = v.is_qyop, note = v.note,
    version = CASE WHEN v.original THEN 'original' ELSE e.version END
FROM unnest($2::text[], $3::boolean[], $4::real[], $5::boolean[], $6::varchar[], $7::boolean[])
  AS v(slug, reprint, price, is_qyop, note, original)
WHERE e.list_id = $1 AND e.rule_id IS NULL AND e.collection_slug = v.slug
  AND (e.version IS NOT DISTINCT FROM 'reprint') = v.reprint
  AND (e.price, e.is_qyop, e.note, e.version) IS DISTINCT FROM
      (v.price, v.is_qyop, v.note, CASE WHEN v.original THEN 'original' ELSE e.version END)
```

An add runs in one transaction: `lockList` → `readVersionRows` → `planVersionAdds` → `writeSideAsks` → `INSERT`. **The statement that makes two adds safe is `lockList`'s `SELECT … FOR NO KEY UPDATE` on the `lists` row.** The second add waits there. Its next statement takes a new snapshot (READ COMMITTED), so it reads the first one's rows, and its `UPDATE` then covers them. The add that gets the lock last is the newest. The lock order is `lists` before `list_entries`, as `packages/api/docs/lists.md` asks. Indexer reads stay outside the transaction.

*Alternative:* one SQL statement that inserts and updates, with no lock. A data-modifying CTE doesn't see rows another transaction is inserting, so both adds could commit with different asks.

**Speed on a 50,000-entry list.** Each write makes one read and one `UPDATE` through `list_entries_list_idx`, joined to the arrays, whatever the number of collections, plus inserts of 5,000 rows a statement as today. The last condition of the `UPDATE` skips rows that already have the ask, so an add of one objekt writes one collection's rows. Of the columns written only `version` is in an index (`list_entries_version_idx`), and it changes only when rows are labelled.

Measured on 2026-12-29 on a local copy, an unbound sale list of 50,000 entries (5,000 collections, 10 each), with the indexer read over the internet:

| | Whole call | Transaction |
| --- | --- | --- |
| Add one objekt with a new price, 11 rows written | 191 to 268 ms in 16 of 17 runs, one 722 ms | 10 to 31 ms, one 530 ms |
| Add 5,000, no price (5,000 rows written) | 1.8 s | 0.26 s |
| Add 5,000, a new price (about 60,000 rows written) | 2.5 s | 1.1 s |
| Add 5,000, the same price again (5,000 rows written) | 1.4 s | 0.32 s |

One indexer read of one collection took 88 ms of each call, so a server beside the database pays less than these totals. The slow run came right after the 50,000 rows were inserted and did not recur in 12 more. `writeSideAsks` for 5,000 collections reads `list_entries` once, by `Bitmap Index Scan on list_entries_list_idx` (50,008 rows, 6 ms of 1.06 s; the rest is the writing). For one collection Postgres reads it once by `list_entries_collection_slug_idx` instead: 2.7 ms, and 3.4 ms for the most listed collection (12,530 entries on all lists).

### 6. Set price

**Two boxes.** New `list.setVersionPrices` (`routers/list-utils.ts`), input `setVersionPricesInputSchema`: `{ slug, collectionSlug, original: ask | null, reprint: ask | null }`, where null is an empty box. The service locks the list, reads the collection's rows, runs `planVersionPrices`, then writes: the label on null rows, `writeSideAsks`, and at most one insert. It uses the `list-add` limit (60 a minute), since it can add a row. When the collection has left the list it answers `NOT_FOUND`: otherwise a dialog left open would bring it back.

| Unlabelled copies | Original box | RS box | Result |
| --- | --- | --- | --- |
| yes | filled | filled | they become Original; an RS copy is added if there is none |
| yes | filled | empty | they become Original |
| yes, and no RS copy | empty | filled | they become RS |
| yes, and RS copies too | empty | filled | they stay with no version, and lose their ask |
| yes | empty | empty | they stay with no version, and lose their ask |
| no | filled, no Original there | any | an Original copy is added |

A box is filled when it has a price above 0, QYOP or a note. The brief says a filled box puts its version on the list, so an Original is added the same way as an RS. Unlabelled copies become RS only when the list has no RS copy yet: then the RS box can only mean them. With RS copies there, emptying Original means clearing its price, and turning those copies into RS would sell originals as reprints.

**One ask for several.** `updateEntryPrices` keeps its shape and gains an optional `everyCopy: true`. On a list that `takesVersion`, it reads the slug and version of the named entries under `lockList` and writes through `writeSideAsks`, so every copy of each named side changes, also one added in another tab. When two entries of one side are named with different asks, the last wins. Without the flag it works as today: an old tab that sets one of two old prices must not flatten the other. A bound list ignores it.

**What several ticked cards do.** They get one ask, and versions stay as they are. With Combine on, a ticked card is all its copies, so both its versions get it. It adds nothing, since one form can't say for which of the collections an RS copy is wanted. *Alternative:* two boxes for a tick of eligible collections only. Rejected: it could add hundreds of RS entries in one save.

**The dialog.** `SetPriceDialog` stays the one dialog. In `list-view.tsx`, `openPrice` first widens what was pressed on an unlinked sale list, through a new pure `pricedEntries(pressed, entries)` in `list-price.ts`:

- one eligible collection: all its entries on the list, and `SetPriceDialog` shows the new `SetVersionPricesForm` (`set-version-prices-form.tsx`);
- anything else: every entry on the same side of the same collection. `SetPriceForm` counts them and shows `list_set_price_differ`, as it does today.

It reads `objekts`, not the filtered rows, so a filter can't hide a copy that changes. `SetVersionPricesForm` has two `fieldset`s, each with the shared `PriceFields`: the first with the legend `objekt_original`, the second with `ReprintChip`. Each starts from its side's newest ask. A `role="status"` line under them says what Save will do, worked out with `planVersionPrices` itself, so the dialog and the server can't disagree. The trade composer uses `SetPriceDialog` with bound sides only and does not change.

### 7. Adding

**The input.** The `collections` source of `addSourceSchema` gains `versions?: (ObjektVersion | null)[]`, the same length as `slugs`. The browser sends it for every list that `takesVersion`, also when all are null.

- **With `versions`:** the new path (Decisions 4 and 5).
- **Without it:** an old tab. The old path runs, which adds rows with their own ask. An old tab's Add another price would otherwise overwrite the first price.
- An old server drops the unknown key and adds unlabelled rows.

*Alternative:* a list of RS slugs beside `slugs`. An old server would drop those objekts without a word.

**Which version.** `toSource` (`add-to-list-source.ts`) sends `reprint` for an objekt when the tile it comes from shows RS and `canBeReprint` is true, and null otherwise. So a marked copy gives RS, and so does an RS entry of an unlinked sale list. On a profile with Combine on, only the tile's first copy is passed, so the answer comes from `target.copies` of that collection: RS when all are reprints and `copiesPartial` is false. The list page's card menu passes `stackFront(objekts)` in place of `objekts[0]`, so a mixed card gives null. An original copy gives null, not Original, as the brief says.

**Skip duplicates.** An objekt with no version is a duplicate when any row of its collection is there: it says nothing about the version, and this is what happens today. An RS one is a duplicate only of an RS row. `addToListInput` removes repeats by slug and version. A skipped objekt changes nothing, even with a price typed in, since nothing was added.

**The hint.** With Skip duplicates off on such a list, the text under the price fields is `list_add_price_hint_same`; `list_add_price_hint` says that entries already there keep their own price, which is then false.

### 8. Import

`ImportRow` gains `version`, read by `import-rows.ts` from the column `version`: `original`, `reprint` or `rs`, in any case; anything else is `bad_version`. `valueColumnsOf` takes the list's binding too, and returns `version` where `takesVersion` is true. Everywhere else the filled column is named as unused. The template gets it as well. A row with a `token_id` and no version has no version, also when that copy is a reprint: the brief says empty means null, and a file must not mean two things.

`planImport` gets a third path for a list that `takesVersion`, beside `boundOutcomes` and `unboundOutcomes`:

1. A version on a collection that has only one gives the problem `one_version`, for `original` as well as `reprint`. The server must check this, since the browser doesn't know the collection.
2. A row whose side is on the list adds nothing. With an unversioned row, or an Original one, that is the Original side.
3. Rows of one side are read in file order. Each given part replaces the one before; blank parts come from the list's newest row.
4. For a side on the list: when one of its rows already has the final ask, or each of the file's rows says exactly what one of them says, nothing changes. This is what makes a second import of the same file, or of the list's own old export, change nothing.

`ImportResult` gains two optional fields: `repriced: { row, rows, price, isQyop, note }[]`, one for each side that changes (`row` is the last row, `rows` all of them), and `overruled: number[]`, the rows whose own ask gave way to a later row's. `onListRows` leaves out the rows in `repriced`. `pinToPreview` keeps them, all of `rows`, since the ask may come from several. `saveImport` plans again under the lock it takes today and calls `writeSideAsks` before `insertCopyRows`.

In the dialog, two `RowSection`s show them: `repriced` with the new price (`stackPriceText`, so `ImportTarget` gains `currency`) and `overruled`. Import can be pressed when `added` or `repriced` is not empty. The message subtracts the repriced rows before it says that fewer were added.

`importEntriesInputSchema` gains optional `reprices: true`, sent by the new dialog. Without it, an old tab, whose preview can't show a price change, `planImport` changes no ask and counts such a row as already on the list.

*Alternative:* let an imported row of a version already there also add a copy. Rejected: importing a file twice would double the list, which `web-lists` forbids.

### 9. Copying a list

`planCopy` reads `version`, and `buildCopyRows` gains a `versions` argument:

| From | To | Version |
| --- | --- | --- |
| unlinked sale | unlinked sale | kept, row by row, with its ask. Old rows that differ stay as they are |
| unlinked sale | general, have or want, unlinked | null |
| bound | unlinked sale | one row with no version for a collection's originals, one RS row for its reprints. No price, as today |
| unlinked sale | bound | null. The profile's copies are filtered to the versions named, unless a row of the collection has none |

For the third row, `planCopy` asks `reprintsAmong` for the source's tokens and `readCollections` for their slugs, only when the target `takesVersion`. For the fourth, `ownedCopiesOf` already returns `reprint`. An owner who sells only reprints should not find their originals on Trade after a copy.

`writeCopyInto` does not change. `withoutHeld` skips a collection the target has in any version, so it can never bring a second ask, and the composer, its only caller in the app, has bound sale sides only.

### 10. Reading and drawing

- **API.** `ListEntryFields` and `listEntryFields` gain `version?: ObjektVersion`, set by `entryFields` (`entry-view.ts`) only when it is not null, as `reprint` is. A list with no version sends the same bytes as today. `/api/v1` gets it from the same schema.
- **Marks.** `isReprint` (`features/objekt/reprint.ts`) also returns true for an entry whose `version` is `reprint`, so the tile, the select bar, `copyName`, `allReprints` and the drawer's card follow with no change of their own. `stackFront` clears `version` as it clears `reprint`. `versionOf` returns an entry's own `version` first. The Version filter stays off unlinked lists.
- **Combined tiles.** `notedPrices` (`list-price.ts`) returns lines when versions differ, as well as when notes do. Its key gains the version, RS lines go last, and a row with a version is kept even with no price. `PriceLine` gains `version`, and `PriceLines` draws `objekt_original` or `ReprintChip` before the price, also in "+N more". The range, the three-line limit, `sharedNote`, `entriesDiffer` and the whole-card ticks (`card-ticks.ts`) stay: old rows and bound lists still need them. `everyCopyOf` keeps a card's menu up to date when a copy is added.
- **Discord.** `DiscordFormatObjekt` gains `version`; `formatCollectionsById` groups by `collectionId` and `version`, and writes the mark after the collection and before `(xN)`, outside the lower-casing. `fetchPartialOwnedListCollections` returns `version` for an unlinked list. The words are constants, not messages.
- **CSV.** `version` is the last column, so a reader that goes by position still works. It holds the entry's own `version` only, so it is empty for a bound list, reprints included: those lists don't change.
- **Chat card.** `hydrateCards` also reads `id` and `version`, ordered by `id` descending. `CardView` gains optional `asks: { version: ObjektVersion | null, price, isQyop }[]`, set when one of the entries that fit has a version: one per side, Original first. `ObjektCardMessage` draws them in place of `price`. `price` and `isQyop` stay, from the newest entry, for old tabs and for lists with no version.

### 11. What goes

`add-price-dialog.tsx`; `SetOrAddPrice`, `onAddPrice` and `canAddPrice` in `set-price-dialog.tsx`; `addPriceTarget`, `addPriceOpen`, `openAddPrice` and `addPrice` in `use-entry-dialogs.ts`; `canAddPrice` and `openAddPrice` in `use-list-entry-actions.tsx` and `list-view.tsx`; `notePlaceholder` of `PriceFields`; `isSaving` in `actions.ts` when nothing else uses it; and the messages `objekt_menu_add_price`, `list_add_another_price_desc`, `list_add_another_price_note_hint`, `list_add_another_price_note_placeholder` and `list_add_another_price_success`. `list_set_price_by_copy` stays, for bound lists.

### 12. Strings

`objekt_original` and `objekt_reprint` exist. RS and Original stay in Latin letters in ko and ja.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `list_set_price_version_desc` | Set a price for Original, RS or both ({currency}) | Original과 RS의 가격을 각각 설정({currency}) | OriginalとRSの価格をそれぞれ設定（{currency}） |
| `list_version_become_original` | Copies with no version become Original. | 버전이 없는 오브젝트는 Original이 됩니다. | バージョンのないObjektはOriginalになります。 |
| `list_version_become_reprint` | Copies with no version become RS. | 버전이 없는 오브젝트는 RS가 됩니다. | バージョンのないObjektはRSになります。 |
| `list_version_add_original` | Saving adds one Original to the list. | 저장하면 목록에 Original 1개가 추가됩니다. | 保存すると、Originalが1枚リストに追加されます。 |
| `list_version_add_reprint` | Saving adds one RS to the list. | 저장하면 목록에 RS 1개가 추가됩니다. | 保存すると、RSが1枚リストに追加されます。 |
| `list_add_price_hint_same` | Optional. Copies of the same version already in the list change to it too. | 선택 사항. 이미 목록에 있는 같은 버전의 오브젝트에도 적용됩니다. | 任意。リストにすでにある同じバージョンのObjektにも適用されます。 |
| `list_import_repriced` | Prices or notes to change: {count} | 변경할 가격 또는 메모: {count}개 | 変更する価格またはメモ: {count}件 |
| `list_import_repriced_hint` | These are already on the list. Every copy of the same version gets the price and note in the file. | 이미 목록에 있는 오브젝트입니다. 같은 버전은 모두 파일의 가격과 메모로 바뀝니다. | すでにリストにあるObjektです。同じバージョンはすべてファイルの価格とメモに変わります。 |
| `list_import_overruled` | Rows whose price or note isn't used: {count} | 가격이나 메모를 사용하지 않는 행: {count}개 | 価格またはメモを使わない行: {count}件 |
| `list_import_overruled_hint` | Each version of an objekt has one price and note on this list, so the last row is used. | 이 목록에서는 오브젝트의 버전마다 가격과 메모가 하나이므로 마지막 행을 사용합니다. | このリストではObjektのバージョンごとに価格とメモは1つなので、最後の行を使います。 |
| `list_import_problem_version` | version must be original or reprint | version에는 original 또는 reprint를 입력하세요 | versionはoriginalかreprintで入力してください |
| `list_import_problem_one_version` | This objekt has only one version. Leave version empty | 버전이 하나뿐인 오브젝트입니다. version을 비워 두세요 | バージョンが1つだけのObjektです。versionを空欄にしてください |
| `list_import_updated` | Prices or notes updated: {count} | 변경된 가격 또는 메모: {count}개 | 変更した価格またはメモ: {count}件 |
| `api_errors_list_version` | This objekt or list doesn't take Original or RS | 이 오브젝트나 목록에는 Original 또는 RS를 지정할 수 없습니다 | このObjektまたはリストにはOriginalやRSを指定できません |

## Risks / Trade-offs

- [Newest wins overwrites a price the owner meant to keep, such as a low serial noted by hand] → One ask per version is the owner's decision. The add dialog, Set price and the import preview each say what changes. A list bound to a profile keeps a price for each copy.
- [Old rows with two prices and notes "Original" and "Reprint": Set price starts from the newer one, and saving gives both rows one ask] → `list_set_price_differ` shows in the dialog. About 15 collections in production have copies with different asks.
- [An export of such old rows, imported into an empty list, keeps one price] → The preview lists the row that is not used.
- [Emptying the Original box and filling RS turns unlabelled copies into RS when the list has no RS copy, also when the owner only meant to clear a price] → The dialog says so before Save.
- [An old tab open after the deploy can still add a second ask with no version] → As today. The next price, add or import of that collection settles it.
- [The owner says RS, and the site can't check it] → The list names no copy. A buyer sees what the owner claims, as with a note.
- [`slim-list-entries` builds list rows in the browser field by field] → Whichever is built second must carry `version` in `joinListEntries`. Its schema spreads `listEntryFields`, so the server side follows by itself.

## Migration Plan

1. The owner runs the migration, then `ANALYZE list_entries (version)`. The web and the worker read `list_entries` by the columns in the schema, so new code fails on a database without it, and old code ignores the column.
2. Deploy the web and the worker, in either order. The worker's behaviour does not change.
3. Old and new web side by side: Decisions 6 to 8 say what an old tab and an old server do. No row can break the check.

Rollback: go back to the old images and leave the column. Entries keep their price and note and show as today's separate entries. No clean-up is needed.
