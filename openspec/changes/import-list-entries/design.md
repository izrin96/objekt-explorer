# Design

## Context

See proposal.md, Why. What shapes the approach:

- `list.addToList` (`services/list/entries.ts`) takes one price and note for the whole batch and, on a bound list, turns a collection into every held copy. Import needs values per row and one copy per row, so it can't call `addEntries`.
- `planCopyInto` / `writeCopyInto` (`services/list/copy.ts`) already have the right shape: plan outside a transaction, then read what the list holds again under `lockList` and insert. `insertCopyRows` takes full rows (slug, token, price, note, ratio).
- `slugifyObjekt(collection_id)` is the slug. Checked read-only on the production indexer on 2026-12-24: it holds for all 17,699 collections, and slugs, collection ids and season + member + number are each unique. Building the id from season, member and number holds for all but one: `Summer25 idntt 201Z`, whose member is `unevermet`.
- The largest list on production has 15,985 hand-added entries (2026-12-24), so 20,000 rows lets every export come back.
- `list_entries.ratio` is null or 2 to 5; null follows the list. `list_entries_list_objekt_uniq` makes a copy unique per list; a collection entry has no unique key.

## Goals / Non-Goals

**Goals:**
- All rules about rows live in pure modules with tests; the service only reads and writes.
- Preview and save run the same planner.

**Non-Goals:**
- A general spreadsheet layer. The parsers serve this dialog only.
- Changing `addToList`, Copy into or the export.

## Decisions

### 1. The browser reads the file, the server plans the rows

`apps/web/src/features/list/import/` holds:

- `read-file.ts`: checks type and size, decodes CSV with `new TextDecoder("utf-8", { fatal: true })`, and loads `read-excel-file/browser` with a dynamic `import()` for `.xlsx`. Both give rows of cells.
- `parse-csv.ts`: a small RFC 4180 parser. The delimiter is whichever of `,`, `;` and tab occurs most in the header line outside quotes. A leading BOM is dropped. A quote that never closes refuses the file, since every row after it would vanish into one cell.
- `import-rows.ts`: cells and the list's type to `{ rows, problems, ruleRows, unusedColumns }`, or a refusal of the whole file.

`import-rows.ts` resolves `collection_id`, or season + member + number, to a slug with `slugifyObjekt`, so a row reaches the server with a `tokenId` or a `slug` and nothing else about its objekt. It also parses the values, so a price that can't be read never leaves the browser.

*Alternative:* upload the file. The server would then open untrusted archives, including small ones that unpack to a huge size, for no gain.

*Alternative:* `papaparse`. It covers far more than one header line and quoted cells, and the encoding check is ours either way.

*Alternative:* `xlsx` from npm is stuck at 0.18.5, and `exceljs` last changed in 2024 and is about ten times the unpacked size of `read-excel-file`, which reads only.

### 2. Value rules

| Column | Read as |
| --- | --- |
| headers | trimmed, lower case, spaces and hyphens as `_`; the first of two equal headers wins |
| `token_id`, `serial` | digits; a serial is above 0. The export writes an unknown serial as 0 or below, so with a `token_id` that reads as none |
| `price` | `5000`, `5,000`, `5000.50`; blank or 0 is no price, as in `addToList`; anything else, a symbol or currency code included, can't be read |
| `is_qyop` | `true` or `false`, any case, or blank; true clears the price, which must still be readable |
| `note` | trimmed; one apostrophe before `=`, `+`, `-`, `@`, tab or carriage return is dropped; over 255 characters can't be read |
| `ratio` | 2 to 5; blank or 1 is none |

The apostrophe rule undoes `escapeCSV`. A note typed as `'=x` also loses its apostrophe, which nothing in the file can tell apart.

A value is checked only where the list's type uses its column, and `serial` only on a bound list. Row numbers are the spreadsheet's: the header is row 1. A row with a filled `rule` and no identifier is a rule line.

### 3. One planner, `planImport` in `packages/api/src/lib/list-import.ts`

It takes the list (type, binding, ratio), the rows, what the reads found and what the list holds. It returns the entries to insert, the copies it chose, the number already on the list and the problems, by row.

Bound list, in three passes, so a row that names a copy gets it before a row that doesn't:

1. `tokenId`: already listed, the same copy as another row, not held, not transferable, or take it.
2. `slug` + `serial`: among the held copies with that serial.
3. `slug` alone: among all held copies of the collection.

Passes 2 and 3 first use up a listed copy no other row has used (already on the list), then take the highest serial that is free and transferable. With none left, the reason is *not transferable* if a free copy can't be transferred, *same copy* if pass 2 lost it to another row, else *not held*. Copies with no known serial (stored as 0 or less) come last. Using up listed copies first is what makes a second import of the same file add nothing.

Unbound list: a `tokenId` gives its objekt's collection, whoever holds it, and wins over `slug`. A collection with an entry of its own before the import is already on the list for all its rows. A want list then takes rows up to `WANT_COUNT_MAX`.

A ratio equal to the list's own is stored as null, so an export with Ratio for all doesn't pin every entry. Columns the list's type doesn't use are dropped here too, since a request need not come from our dialog.

### 4. Two procedures, and the save is pinned to the preview

`list.importPreview` and `list.importEntries`, both `authed`, take `{ slug, rows }` with 1 to 20,000 rows:

```ts
{ row: number, tokenId?: string, slug?: string, serial?: number,
  price?: number, isQyop?: boolean, note?: string, ratio?: number }
```

They return `{ added: number, onListRows: number[], problems: { row, reason }[], pins: { row, tokenId, serial, serialEstimated }[] }`, where `onListRows` holds the row numbers already on the list.

For the save, the browser sends only the rows the preview would add, and puts the chosen `tokenId` on each row that had none, a row with a serial included, since serials repeat and estimated ones move. A copy sent away in between is then *not held*; without the pin the planner would quietly pick another. The rows to add are those sent that are in neither `onListRows` nor `problems`.

`serial` goes through `shownSerial` and `serialEstimated` through `isSerialEstimated` with `anchoredSerialIds`, as `addCandidates` does.

They are not on `/api/v1`: they serve the dialog, and the shape may change.

### 5. Service, `services/list/import.ts`

- `findHeldList`, then reads outside any transaction: for a bound list `ownedCopiesOf` for the slugs and one read by token id with owner and transferability; for an unbound list the collections of the slugs and of the token ids. All in `TOKEN_CHUNK_SIZE` batches.
- The preview reads the list's own entries (`rule_id` null) and plans.
- The save opens a transaction, takes `lockList`, reads the list's own entries again, plans with them, and inserts in batches with `onConflictDoNothing`. `added` is the number of rows the insert returned. Then `touchList`, after the commit and only when something was added.
- `insertCopyRows` returns nothing today. It gains a return of the inserted count; its two callers ignore it.

`addToList` on a bound or an unbound non-want list doesn't take `lockList`. The unique index covers a copy. Two writes of one collection to an unbound list at the same moment can still both add it, as two `addToList` calls can today.

Both procedures share a `list-import` limit of 60 a minute per user, the figure `list-add` has.

### 6. The dialog

`import-list-dialog.tsx`, opened from `list-header.tsx` and `list-empty.tsx`, in the existing `Dialog` with the vendored `file-upload` that the banner field uses. States: pick a file (with the template link and which columns to fill), checking, preview, saving. A refused file shows its reason in the picking state.

The preview shows, top to bottom: the number to be added; already on the list; rules not imported; unused columns; the problem rows as "Row 14 · Atom01 JinSoul 101Z · reason"; then the copies chosen for rows with no serial, under one line saying that the file gave none. Chosen copies and problem rows render 200 at a time with a Show more button. Focus moves to the count when the preview replaces the drop zone, so it is read out; checking and refusals are announced through live regions.

The template is a CSV built in the browser with a header line only, so nobody imports example rows: `collection_id`, then `serial` on a bound list, `price,is_qyop,note` on a sale list, `ratio` on a have or want list.

`useImportEntries` in `actions.ts` reuses `useListInvalidation(slug)`.

## Risks / Trade-offs

- [`read-excel-file/browser` starts a Web Worker] → the site's CSP has no `worker-src` or `default-src`, so it loads today. If one is added, `read-excel-file/universal-single-thread` works without a worker.
- [The Excel reader gives a formula error such as `#REF!` as an empty cell, with no way to tell them apart] → accepted by the owner as a known limit (2026-12-24): an errored price imports as no price, which the owner of the list can see and set there. Catching it would take another reader or our own pass over the sheet's XML.
- [A cell a spreadsheet turned into a number or date] → numbers become text; token ids have at most 8 digits, well inside what a spreadsheet keeps exact. A date in any column we read can't be read, and says so.
- [20,000 rows with every field filled is 2.4 MB of JSON] → every hop passes it, see Request size below.
- [`Summer25 idntt 201Z` written as season, member and number is reported as unknown] → one collection; its `collection_id` and `collection_slug` work.
- [A price with a decimal comma, `5,50`, can't be read] → reported by row, never guessed.
- [An import of thousands of wants raises many alerts] → the same as adding them by hand, and the alert job's own limits apply.

## Migration Plan

No migration and no worker change. Deploy the web. To roll back, redeploy the previous image; entries already imported are ordinary entries.

## Request size

Checked read-only on 2026-12-24 (task 5.2). A 20,000-row request with every field filled is 2.42 MB.

- Cloudflare, in front of the site, allows at least 100 MB on every plan (its documented limits).
- Traefik on the production host has no `buffering` middleware, so it sets no body limit.
- `apps/web/server.ts` leaves Bun's `maxRequestBodySize` alone; a local `Bun.serve` on the same Bun version (1.5.0) took a 50 MB body. Its `idleTimeout` is 120 seconds, which bounds how long a preview or a save may run.

## Local proof

Preview only, 2026-12-24, through `previewImport` against the local copy of production and the production indexer over a read-only connection. Nothing was written.

- The largest have, sale, want and general lists, each with its own entries as the file (5,707, 15,235, 12,288 and 15,985 rows): every row read as already on the list, nothing to add, in 0.1 to 3.0 seconds.
- An unknown slug and an unknown token gave their reasons on each type.
- 20,000 rows naming only a collection, for a profile holding 47,447 transferable copies: 8,659 copies chosen, 5,139 of them with an estimated serial, in 4.4 seconds. The same rows pinned as a save sends them: all 8,659 still added, none chosen anew, in 0.4 seconds.

In the browser, 2026-12-24, on the local database as the local test account, with four unbound lists (want, sale, general, have) created for it and deleted after:

- Refused with their own message: `.xls`, 20,001 rows, EUC-KR, an unclosed quote, no objekt column.
- A semicolon CSV into the sale list: two rows of one collection kept their own prices (5000 and 1250.5), `'=1+1` was stored as `=1+1`, a Korean note survived, and "ask me" and an unknown collection were left out as rows 4 and 6. The same file again: nothing to add, Import disabled.
- The want list took a count of 3, and 20 of 22 rows of another collection. An `.xlsx` with two sheets and a blank row read its first sheet, with the row after the gap numbered 4.
- The sale list's export went into the general list with the same collections and counts; Cancel at the preview added nothing. The export of the want list with a rule reported 1 rule not imported.
- 20,000 rows into the general list: preview 1.8 seconds, save request 1.5 seconds, 16,996 entries added and 3,004 skipped, as the preview said.
- By keyboard: menu, drop zone, template and buttons are reachable, Escape closes, and focus returns to the menu button. At 390 pixels in ko and ja nothing overflows. A visitor sees no Import, and a signed-out call gets 401.

Bound lists, 2026-12-24, on a temporary copy of the local database (dropped after) with the test account linked to a profile holding 241 objekts, through the dialog, stored rows compared:

- A have list with Ratio for all 2: two rows of a collection held twice took both copies, highest serial first, and a third was not held. Serial 28 took that copy and serial 77 was not held, though #29 was. A token id beat a disagreeing `collection_id`; its repeat was the same copy as another row; an untransferable copy and an unreadable serial were left out. Ratio 2 was stored as none and 3 as 3.
- The same file again: nothing to add, 7 rows already on the list.
- Its export went into a sale list and into a hidden-serial have list with the same six copies. The hidden list's export went into a fresh list as six copies of the same collections, chosen by highest serial.
- A save naming a copy the profile no longer holds added nothing and took no other copy.

Not tried: a workbook saved by Excel or Google Sheets itself; the `.xlsx` files were built by script. A save failing partway was not forced; it rests on the single transaction.
