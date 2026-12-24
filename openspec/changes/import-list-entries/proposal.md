# Proposal

## Why

A list can be downloaded as CSV, but nothing reads a file back in. Users who keep their collection or prices in a spreadsheet add objekts to a list by hand, and an exported list can't be restored or moved. Users asked to fill a list from a CSV or Excel file.

## What Changes

- The owner of a list gets **Import** beside Export in the list's menu, and as a button on an empty list. It adds a file's objekts to that list.
- It reads `.csv` and `.xlsx` (first sheet), up to 20,000 rows and 5 MB. The browser reads the file; the file itself is never uploaded.
- It takes the export's own headers, in any order, and ignores columns it doesn't know. A row needs one identifier: `token_id`, `collection_slug`, `collection_id`, or `season` + `member` + `collection_no`. The dialog offers a template.
- On a list bound to a profile, a row adds one copy that profile holds: the one its `token_id` or `serial` names, else the held copy with the highest serial. On any other list, a row adds one entry, so repeated rows give a want count.
- A preview shows how many objekts will be added, how many are already on the list, which serials were chosen, and each row that can't be added with its row number and reason. Nothing is saved before the owner presses Import.
- Import only adds. A row whose objekt is already on the list is skipped, and its entry keeps its price, note and ratio. Rows that can't be added are left out; the others are saved together or not at all.
- Price, quote-your-own-price and note are read on sale lists, ratio on have and want lists. Rule lines in an export are skipped and counted.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: new requirements for importing a file into a list: where it is offered, which files and columns it reads, how a row finds its objekt, what is skipped or left out, the preview, and the save. No existing requirement changes.

## Impact

- **Routes:** `/list/$slug` and `/@$nickname/list/$slug`, for the list's owner.
- **API:** two signed-in procedures on `/rpc`, `list.importPreview` and `list.importEntries`; a pure planner in `packages/api/src/lib/`, a service in `services/list/`, input and output schemas in `schemas/`. No `/api/v1` operation, no schema migration.
- **Web:** a new `features/list/import/`, `list-header.tsx`, `list-empty.tsx`, `actions.ts`, messages in en, ko and ja.
- **Dependency:** `read-excel-file` (MIT) in `apps/web`, loaded only after an `.xlsx` file is picked.
- **Alerts and matches:** imported entries count as entries added by hand, so a large import into a list on Trade can raise as many matches and alerts as adding them by hand would.
- **Overlap:** `slim-list-entries` (planned) edits `features/list/actions.ts` too; whichever lands second adds its line to the same invalidation.

## Non-goals

- Updating or removing entries from a file, including bulk price edits.
- Creating a list from a file.
- A column-mapping step, or guessing short names such as `CC366`.
- Importing want-list rules.
- Changing the CSV export, including what a hidden-serial list leaves out.
- `.xls` files, and sheets after the first.
