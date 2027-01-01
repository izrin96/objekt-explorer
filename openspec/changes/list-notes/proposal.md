# Proposal

## Why

On a sale list an owner can write a short note on an objekt ("small dent", "only with #12"). On have, want and general lists they can't, so traders put it in the list's description or answer it in chat, one person at a time.

## What Changes

- **Set note**, a new action in a card's menu and on the select bar, on have, want and general lists. 255 characters at most; an empty field removes the note. A sale list keeps its note in Set price.
- A card with a note shows the note icon sale lists have, which opens on hover or a tap, for everyone who can see the list.
- A want list has one note per tile, so "3 wanted" shares it. An objekt only a rule adds takes no note.
- Have and want sides of Trade posts show notes where sale sides do: in the sheet of all of a side's objekts. The post composer gets Set note too, since a post's own list has no page.
- Copy as new list carries notes between all types. Until now only an entry copied one to one between sale lists kept its note.
- Import reads the `note` column into every type. A note already on the list is never changed, except on an unbound sale list, as today.
- The CSV export already has the column for every type, and now has something in it.
- `/api/v1`: items of a have or want side can carry `notes`. An addition; nothing is removed.

It ships as one release (design.md, Decision 1).

## Non-goals

- Anything that reads a note: matching, alerts, ranking, offers, search and filters don't, and it blocks nothing.
- A note field in Add to list for have, want and general lists.
- Notes on rules, or on a set as a whole.
- Notes on a strip's thumbnails, on Trade's set tiles, in the offer page's pickers, in the Discord format or on social cards. Sale notes aren't there either.
- Any change to Set price, or to how an unbound sale list shares one ask per version.
- Staff tools for notes (design.md, Open Questions).

## Routes

- `/list/{slug}` and a profile's list page: cards, Set note, import and copy.
- `/trade`, `/trade/for-you`, a person's page and a post's page: the sheet of a side.
- `/trade/new` and Edit post: Set note, and the note in All objekts.
- `/api/v1/trade/lists/{listId}/items`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: Set note, one note per want tile, notes on combined cards and in sets, in copies, import and the CSV.
- `web-want-versions`: Set version keeps notes.
- `web-trade-browse`: notes on have and want sides, and Set note in the composer.
- `api-openapi`: `notes` on have and want items.

## Impact

- `packages/db`: none. `list_entries.note` is on every entry already, so there is no migration.
- `packages/api`: one new route, `list.setNote`; `lib/{want-count,list-copy,list-import}.ts`, `services/list/{entries,wants,copy}.ts`, `services/trade/feed/sides.ts`.
- `apps/web`: `features/list/`, `features/objekt/objekt-card.tsx`, `features/trade/side-items-sheet.tsx`, `features/trade/composer/`, messages in three languages.
- No worker deploy.
- Notes already stored on lists that aren't sale lists become visible (design.md, Decision 8).
- Open changes: `trade-row-hints` changes the requirement Trade card too, so it is archived first (design.md, Decision 10). `social-cards` only adds to `web-lists`.
