# Tasks

Every task ends with `bun run check` (lint, typecheck, test) passing at the root and `bun run build` passing for the packages it touches. Nothing here writes to production: the root `.env` is production, local runs use `.env.local`, and a production read uses `PGOPTIONS='-c default_transaction_read_only=on'`. No `git stash`; use a WIP commit. Read `packages/api/docs/lists.md` before task 1 and `apps/web/DESIGN.md` before task 4.

## 1. API: the planner

- [x] 1.1 Add `packages/api/src/schemas/list-import.ts`: the row, input and output schemas of design Decision 4, `IMPORT_ROWS_MAX` (20,000) and the problem reasons. Verify: `bun run check` passes.
- [x] 1.2 Add `packages/api/src/lib/list-import.ts` with `planImport` (Decision 3) and `list-import.test.ts` beside it. Cases, bound: each pass, named copies claimed before unnamed ones whatever the row order, highest serial first, unknown serials last, a listed copy used up first, each reason, a listed copy that can't be transferred. Unbound: repeats with their own values, collection already listed, `tokenId` over `slug`, 20 of a want, an objekt there only through a rule. Values: ratio equal to the list's, columns the type doesn't use. Planning a file, then planning it again with the result listed, adds nothing. Verify: `bun test packages/api/src/lib/list-import.test.ts` passes.

## 2. API: preview and save

- [x] 2.1 `insertCopyRows` in `services/list/copy.ts` returns the number inserted. Add `services/list/import.ts` (Decision 5) and the two procedures in `routers/list-entries.ts`, sharing the `list-import` limit. Verify: `bun run check` passes, the worker's `import-boundary.test.ts` included, and `/api/v1`'s OpenAPI document is unchanged.
- [x] 2.2 Document import in `packages/api/docs/lists.md`, Lists: one planner for preview and save, why listed copies are used up first, why the save is pinned to the preview's token ids, and `lockList` around the second read. Verify: `bunx oxfmt --check` passes on the file and the structure test passes.

## 3. Web: reading a file

- [x] 3.1 Add `parse-csv.ts` and `import-rows.ts` in `apps/web/src/features/list/import/` with tests (Decisions 1 and 2): quotes, line breaks in a cell, BOM, each delimiter, header case and spacing, each identifier and their order, every value rule, rule lines, blank rows, row numbers, the row limit, no usable column. One test feeds `listCsv`'s own output for a general, sale, have and want list through both and gets the same objekts and values back. Verify: `bun test apps/web/src/features/list/import` passes.
- [x] 3.2 Add `read-excel-file` to `apps/web` and `read-file.ts`. Its test reads small `.xlsx` fixtures: two sheets, number, text and true/false cells, and a blank row in the middle with the row numbers after it still right. Refusals: `.xls`, over 5 MB, not UTF-8, a damaged workbook. Verify: the tests pass, and after `bun run build` for `apps/web` the Excel reader is in a chunk of its own that the list route doesn't load.

## 4. Web: the dialog

- [x] 4.1 Add `import-list-dialog.tsx`, the template and `useImportEntries` (Decision 6), and open the dialog from `list-header.tsx` (owner only, beside Export) and from the owner's branches of `list-empty.tsx`. The rows to save, with their pinned token ids, come from a tested pure function beside `import-rows.ts`. Verify: `bun run check` passes.
- [x] 4.2 Messages in `apps/web/messages/{en,ko,ja}.json` for every text of the dialog, ko in 합니다체, ja with full-width ？ and ending in 。 exactly where en ends in a full stop. File headers, the template and the CSV export stay English. The owner can't review the languages, so a second reviewer, an AI that didn't write them, checks every key against the code and the site's existing terms before the task is ticked; no native speaker has read them. Verify: the structure test's message checks pass.

## 5. Proof

- [x] 5.1 On the local database, as the local test account, with the owner's approval for the rows it creates: run every scenario of the spec delta that a person can see, on a bound sale list, an unbound sale list, a have list and a want list, with a CSV and an `.xlsx`, in en, ko and ja, at phone width, and by keyboard alone. Export a list and import it into an empty one. Time a preview and a save of 20,000 rows. In the browser use browser-use with its own tab, and sign in only after the page has hydrated. Record the results in design.md under "Local proof".
- [x] 5.2 Find the request size limit of the production proxy, read-only (Dokploy and Traefik settings, and the CDN's documented limit). It must pass a 20,000-row request, measured in 5.1; if not, stop and bring the choice to the owner. Record it in design.md.
- [x] 5.3 State whether any `AGENTS.md` changes. Result: none change. Expected: none, since `packages/api/AGENTS.md`'s Domain docs row already covers `services/list/` and `lib/list-*.ts`; add `schemas/list-import.ts` only if its `schemas/list*.ts` pattern does not match. Verify: `bun run check` passes.

## Workflow follow-up

- Review the diff against this change's specs, then the owner deploys the web.
- After the deploy, check on production, read-only: Sentry shows no new issue on `list.importPreview` or `list.importEntries` after 24 hours. Any import on a production list needs the owner's approval for that action.
- Remove "Import objekts into a list from CSV or Excel" from `design/backlog.md`. The file is uncommitted in the main checkout, so this is done there.
- Archive the change.
