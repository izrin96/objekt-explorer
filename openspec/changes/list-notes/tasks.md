# Tasks

"Gate" is lint, typecheck, test and build passing for each package the task touched. Saves are tried on a local database only; production is neither read nor written.

## 1. Writing a note

- [x] 1.1 Add the `setNote` input to `packages/api/src/schemas/list.ts` (trimmed, 255 at most, blank to null, no NUL) and the refusals `list_note_list_type` and `list_note_entry`. Verify: schema tests for blank, 255, 256 and NUL; Gate.
- [x] 1.2 Add `setEntryNote` to `services/list/entries.ts` and the `list.setNote` route (Decision 2). Verify on a local database: one and several entries, a whole want tile, a rule's entry, a sale list, another owner's list and a missing id, the last four writing nothing; the list isn't bumped; Gate.

## 2. Want tiles

- [x] 2.1 Give added and re-versioned wants their note in `lib/want-count.ts` (`countChange`, `versionChange`, `fitWants`), by the table in Decision 3. Verify: tests for each row of the table and for a tile whose notes differ; Gate.
- [x] 2.2 Write those notes in `services/list/entries.ts` and, through an optional field, `writeVersions` in `services/list/wants.ts`; a rule's refresh passes none. Verify on a local database: Set count 1 to 3 to 2, Set version to Both and back, adding again with Skip duplicates off; the worker's tests pass; Gate.

## 3. Copies

- [x] 3.1 Carry notes in `buildCopyRows` apart from prices (`lib/list-copy.ts`, `services/list/copy.ts`), by the table in Decision 7. Verify: tests for each row of the table, including equal, differing and partly missing notes, and each version's note on a reprint; sale to sale tests unchanged; Gate.
- [x] 3.2 Check that Copy as new list, Copy from a list… and Keep a copy all use it. Verify on a local database: each of the three from a noted have list; Gate.

## 4. Import and export

- [x] 4.1 Keep a row's note for every type in `lib/list-import.ts`, with one note per want tile and its unused rows in `overruled`. Verify: tests for the scenarios of Import values, Import into an unbound list and Import skips what the list holds; Gate.
- [ ] 4.2 Read the `note` column for every type in `features/list/import/import-rows.ts`, and word the preview's unused-note rows for want lists, in three languages. Verify: `import-rows.test.ts`; a CSV exported from a noted have list imports into an empty one with its notes; Gate.

## 5. List page

Built by the `ui-builder` agent, with the `better-writing` skill for text in English, Korean and Japanese.

- [ ] 5.1 Show notes on have, want and general cards: `ObjektCard` takes a note without a price, also with card names hidden; combined cards and want tiles list each distinct note once, oldest first (`list-view.tsx`, `list-price.ts`). Verify: tests for the joined note; seen at 390 and 1280 px by hover, tap and keyboard, with and without a ratio badge; Gate.
- [ ] 5.2 Add `set-note-dialog.tsx` and its hook in `features/list/actions.ts`: the line for different notes, the starting value, Save disabled while nothing would change, a refusal shown with the text kept. Verify: tests for the starting value and the Save rule in a pure module; the dialog in three languages at 390 px; Gate.
- [ ] 5.3 Offer Set note in the card menu and on the select bar (`use-list-entry-actions.tsx`, `use-entry-dialogs.ts`), on set members and ticked sets of a have list too; not on sale lists, rule objekts, while comparing, or for visitors. Verify: each of those cases seen on a local list; Gate.
- [ ] 5.4 List notes in an opened set tile on have lists (`set-tile-view.ts`). Verify: `set-tile-view.test.ts`; Gate.

## 6. Trade

- [x] 6.1 Read notes for have and want sides in `services/trade/feed/sides.ts`, entries with a note only, and never a price; update the comment on `notes` in `schemas/trade.ts`. Verify: a test that a leftover price on a have entry isn't returned; the OpenAPI output describes `notes` on any side; Gate.
- [ ] 6.2 Show the note button in `side-items-sheet.tsx` on every type. Verify: a noted have side and want side on a local database at 390 and 1280 px; a card without a note shows no button; Gate.
- [ ] 6.3 Offer Set note in the composer's objekt menu, the Ticked column and the phone's Change menu, and the note button in All objekts, for have and want sides. Verify: on a post's own list and on a normal one, set, change and clear a note; opening a note doesn't tick the card; focus returns as the spec says; Gate.

## 7. Whole change

- [ ] 7.1 Go through every scenario of the four spec deltas against the running app or its test, and fix what differs. Verify: a list of scenarios with how each was checked; `bun run check` passes.
- [ ] 7.2 Update `packages/api/docs/lists.md` (notes: who writes them, want tiles, copies, import), `packages/api/docs/trade.md` and `apps/web/docs/trade.md` where they say what sale sides alone carry, and the `AGENTS.md` of each touched package, or state that none changed. Verify: `openspec validate list-notes --strict`; Gate.

## Workflow follow-up

- Run `deslop`, then the reviews `AGENTS.md` names: `code-reviewer`, `pstack:no-comments` and `ui-reviewer`.
- Merge, push and deploy only when the owner asks. Before the deploy, ask for the count in Decision 8.
- Archive `trade-row-hints` before this change, and check that Trade card in `openspec/specs/web-trade-browse/spec.md` then matches the text this delta started from.
