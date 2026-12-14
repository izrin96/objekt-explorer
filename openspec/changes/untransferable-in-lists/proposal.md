# Proposal

## Why

A user added objekts that can't be transferred to one of their have lists by accident, and asked that such objekts be kept out of have and sale lists automatically, and unobtainable ones out of want lists.

Trade already skips these entries in the feed, post pages, For you, alerts and offers. The list does not: its page shows them unmarked, the Discord format lists them under Have, and every add path takes them. On 2026-12-14, 12,603 entries of bound have and sale lists (3.4%) could not be transferred, across 313 lists of 224 users, and about 95% of them could not be transferred when they were added (design, Measurements).

## What Changes

- **Adding skips them.** Adding to a bound have or sale list (Add to list, the composer's Add objekts, Copy as new list, Copy into) takes only copies that can be transferred. The add message counts the rest as "N not transferable", apart from duplicates and unowned objekts. The copy form counts them as left out.
- **Pickers show them.** In Add to list's copy chips and the composer's Add objekts grid, such a copy shows Not transferable and can't be picked.
- **The list marks them.** On a bound list's page every viewer sees Not transferable on such an entry, hidden-serial lists included.
- **The owner removes them in one step.** Above the grid the owner reads "N of these can't be transferred, so they can't be traded." with Remove from list, which opens the existing remove confirmation for exactly those entries.
- **The Discord format leaves them out** of the Have part, from the list page and from the profile and account menus.
- Nothing is deleted without the owner's action. No migration.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: adds "Bound lists take transferable copies only", "Not transferable mark", "Remove what can't be transferred" and "Discord format leaves out what can't be transferred"; modifies "Copied entries".
- `web-trade-browse`: adds "Add objekts leaves out what can't be transferred".

## Routes

`/list/<slug>`, `/@<nickname>/list/<slug>`, the Add to list dialog on every objekt grid, the composer's Add objekts sheet (`/trade/new`), and the Discord format dialog. `/rpc`:

- `list.addToList` returns `untransferable`, a count, beside `skipped` and `unowned`.
- `list.copy`, `list.copyInto` and their previews count such copies in `leftOut`; the shape is unchanged.
- `list.listEntries` (also `GET /api/v1/lists/{slug}/entries`) adds an optional `transferable` to hidden-serial entries; other bound-list entries already carry it.
- `list.generateDiscordFormat` leaves such copies out of `have`.

## Non-goals

- **Want lists.** "Can't be obtained" has no cheap, stable meaning in the data (design Decision 7), and Trade never matches a want no one can send.
- Deleting existing entries, or removing an entry automatically when its objekt stops being transferable (design Open Questions 1 and 2).
- Unbound have and sale lists, which name collections with no profile and can't be on Trade; general lists.
- The CSV export, which already has a `transferable` column, and the composer's "won't show on Trade" note.
- Discord format output, the CSV export and the changelog stay English; this change adds no text to them.
- Trade, For you, alerts and offers, which already leave these entries out.

## Impact

- `packages/api`: list services (`entries.ts`, `copy.ts`, `entry-view.ts`), `routers/list-entries.ts`, `schemas/list.ts`, a pure `lib/list-transferable.ts` with its test, `docs/lists.md`.
- `apps/web`: `features/list/` (list view, remove dialog, add dialog, a pure `untransferable.ts` with its test), `objekt-card.tsx`, the composer's `tick-tile.tsx`, messages in en, ko and ja.
- No new query; no worker or indexer change; a web deploy only.
