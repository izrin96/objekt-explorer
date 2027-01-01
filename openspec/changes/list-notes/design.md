# Design

## Context

`list_entries.note` (`varchar(255)`) exists on every entry, whatever the list's type, and the list page's data, `/api/v1/lists/{slug}/entries` and the CSV export already return it. What is limited to sale lists today is:

- writing it: only Set price and the import of a sale list do;
- showing it: `list-view.tsx` passes a note to the card only on a sale list, and `ObjektCard` draws it only inside the price caption;
- carrying it: a copy keeps it only one to one between sale lists;
- Trade: the sheet of a side reads prices and notes together, for sale sides only.

The web image serves both the site and the API. The worker refreshes rules and takes received wants off lists; neither writes a note.

## Goals / Non-Goals

**Goals:** one way to write, show and carry a note on all four list types; no note lost or spread without its owner seeing it.

**Non-Goals:** anything that reads a note's words, notes on rules or whole sets, staff tools, changes to Set price.

## Decisions

### 1. One release, Trade included

Trade's sheet, its data path and the public item schema already carry notes for sale sides. The rest is one read for the other types, one line in the sheet and Set note in the composer. Splitting would also leave a gap: Copy from a list… and Keep a copy put notes into lists that belong to a post, which have no page, so only the composer can show or clear them.

On Trade, notes show exactly where sale notes do today: in the sheet of all of a side's objekts. Thumbnails, set tiles and the objekt view opened from a strip stay without.

### 2. One new route, `list.setNote`

Input `{ slug, entryIds, note }`, the note trimmed, at most 255 characters, blank stored as null. `setEntryNote` in `services/list/entries.ts` follows `setEntryRatio`: one transaction, `lockList`, and nothing written unless every id is an entry of this list that no rule made (`list_note_entry`). It calls `touchList` but doesn't bump the list, and alerts nobody. A sale list is refused (`list_note_list_type`), because its note is part of the ask that Set price writes.

On a want list it writes every hand-added entry of the same collection and version, not only the ids sent, so a copy added in another tab gets the note too. `setSideAsks` widens an ask in the same way.

`updateEntryPrices` was not reused: it writes the price with the note, and would need a second meaning on three list types.

### 3. A want tile has one note, and differing ones are shown, not resolved

All entries of a tile hold the note, as they do the ratio. So:

| Change | Note |
| --- | --- |
| Set note | every entry of the tile |
| Set count raised, or added again with Skip duplicates off | a new entry takes the tile's oldest note |
| Set count lowered, or a trade delivers one | the rest keep it; it goes with the last |
| Set version to one version | each entry keeps its own; one without takes the oldest |
| Set version to Both | each tile has the note of the tile it came from |
| Set version to Both, onto a tile already there | a copy that moves takes that tile's note, or none |

Entries of one tile can still differ: Set version merged two noted tiles, or the notes are from before this change. The tile then shows each distinct note once, oldest first. Picking a winner would delete words the owner wrote. Set note makes them one. While they differ, a lowered count or a delivery takes an entry's own note with it, as it takes its ratio.

The rules go in `lib/want-count.ts`, beside the ratio's.

### 4. A combined card lists each note once

On have and general lists the icon opens each distinct note, a line each, in the order added. There is no price to pair a note with; to see which copy has which, the viewer turns Combine duplicates off. On Trade's sheet the order stays newest first, as for sale.

### 5. Set note over entries that differ warns in the dialog

The dialog says that the notes differ and that saving gives all the same one. Its field starts with the oldest note there is, so that saving without typing never clears every note. There is no second confirmation: the line is enough for an edit that can be typed again.

The dialog is new, `set-note-dialog.tsx`, modelled on `set-ratio-dialog.tsx`. `SetPriceDialog` doesn't fit: it is built around a currency and versions. The note itself is drawn with the existing `ObjektNote`.

### 6. An objekt in a set can be noted

Set price and Set ratio are off for an objekt in a set, because the set has one ask. A note is no part of the ask, and without Set note the owner would have to ungroup the set to fix a typo. So on a have list Set note is in the set member's menu and works on ticked sets. The opened set tile shows notes, as it does on a sale list. On a sale list nothing changes.

### 7. Copies: a shared note survives a merge, others don't

| From → to | Note |
| --- | --- |
| one entry → one entry | kept, whatever the two types |
| unbound → bound, one → several copies | each copy gets it; where entries name a version, its own version's |
| bound → unbound, several → one | the note they all had, else none |
| to a want list, or to an unbound sale list from another type | the same rule, per tile or per ask |
| unbound sale → unbound sale | each entry its own price and note, as today |

A note such as "small dent" is about one copy, so it must not come to describe the others. The source list still has every note, so nothing is lost. Notes go to sale lists and back too: the owner agreed to every type, and Set note clears many at once. The rule is one small pure helper in `lib/list-copy.ts`.

**Import.** A row sets the note of the entry it adds. An entry already on the list keeps its note, on every type but an unbound sale list. Import only adds, and a file row can't say which of several copies it means. "Import changes asks" stays as it is: an unbound sale list has one ask per version, so there the row is unambiguous. On a want list the rows of one tile share the last note given, and the preview lists the rows whose note is not used, as it does for asks. A note over 255 characters leaves its row out on every type, as on sale lists today.

### 8. Notes already stored on other lists stay

Notes came on 2026-02-28. Until 2026-05-26 the write didn't check the list's type, and a list whose currency was later cleared became a general list with its notes and prices left in place. Such notes will show. They are kept: their owner wrote them for visitors to read, and the public API and CSV have shown them all along. Set note now lets the owner remove them.

On Trade, a side that isn't a sale takes only the note, never such a leftover price.

To count them, with the owner's yes, before the deploy:

```sh
bun run db:read prod "SELECT l.list_type, l.post_only, count(*) AS entries, count(DISTINCT l.id) AS lists FROM list_entries e JOIN lists l ON l.id = e.list_id WHERE btrim(e.note) <> '' AND l.list_type <> 'sale' GROUP BY 1, 2"
```

### 9. Pages open from before the deploy

Site and API ship in one image, so there is no order to keep.

- An old page with the new API shows no notes outside sale lists. Its import sends none and says the column isn't used. Its copies carry notes, since the server makes them.
- A new page that reaches an old server during the rollout gets an error from Set note, which the dialog shows, keeping the text. An import or a copy made then adds its objekts without notes.

### 10. `trade-row-hints` is archived first

It changes the requirement Trade card, whose code is on `main` but whose text isn't in `openspec/specs/` yet. This change's Trade card starts from that text. Archived the other way round, `trade-row-hints` would overwrite the note rules.

## Risks / Trade-offs

- [A note copied to another type may read oddly there, such as "price firm" on a have list] → the icon shows on the new list, and Set note clears any number at once.
- [A merge drops notes that differ, without saying so] → the source list is unchanged. Listing them in the copy dialog was left out as more text than the case is worth.
- [One more read for each page of a have or want side's sheet] → a primary-key lookup of the ids already in hand, for entries with a note only. Sale sides already pay the same.
- [More free text in public] → the same words can go in a list's description today. See Open Questions.
- [Set note adds a button to the select bar] → below `lg` the bar already folds extra actions into a menu.

## Migration Plan

No migration and no worker deploy: deploy the web image. To roll back, deploy the previous one. Notes written meanwhile stay stored, are hidden on the site outside sale lists, and come back with the next deploy.

## After the deploy

- On an own have list: set a note, read it signed out, remove it. Each write on production needs the owner's yes.
- Open the sheet of a have side that has a note on `/trade`, at 390 and 1280 px.
- `/api/v1/trade/lists/{listId}/items` of that list has `notes` and no `price`.
- Sentry: no new errors from `list.setNote`, and no note text in any event.

## Open Questions

1. **Staff can't remove a note.** They can read it on the list page, and warn, mute or ban its owner, but not delete the words. A report keeps a post's tags, list names and descriptions, not its notes. List names and descriptions have the same gap. Advice: ship, then plan one staff action that removes text from a list, covering all three.
2. **Notes on Trade show only in the sheet.** A strip that fits all its objekts has no "+N", so its notes are read on the list page. Sale prices and notes work this way today. Advice: accept it now, and change both together if people ask.
3. **Counting stored notes** (Decision 8) needs a read of production. Advice: yes, before the deploy, to know how many lists change.
4. **Archiving `trade-row-hints`** (Decision 10) waits for the owner. Advice: yes, before this change is archived. Its one open task is a later clean-up.
