# Proposal

## Why

Cosmo sells season 01 objekts again as reprints (RS), so a seller now has two prices for one objekt. On a sale list not bound to a profile, the only way to say so is a second entry with a note typed by hand. Nothing reads that note: two entries look like a mistake when it is missing, and the CSV and the Discord format can't tell the versions apart.

## What Changes

- **A version on an entry.** On an unbound sale list, an entry can be Original, RS or not said. The choice exists only where Cosmo has sold a reprint: online tripleS and ARTMS objekts of Atom01, Binary01, Cream01, Divine01 and Ever01.
- **One ask per version.** An ask is a price or QYOP, and a note. All copies of one version share it, so a collection has an Original ask and an RS ask at most. The number of copies stays free.
- **Set price** for one such collection shows an Original box and an RS box. Filling a box puts that version on the list. For other collections, and for several at once, it stays one ask.
- **Newest wins.** Adding or importing a version that is already there gives all its copies the new ask. The import preview says so before anything is saved.
- **RS by itself.** Adding from a tile that shows RS adds an RS entry.
- **Combined tiles** show a line per version. Not combined, an RS entry has the RS chip.
- **Discord format and CSV** name the version, import reads it, and Copy as new list keeps it.
- **Chat.** An objekt card from such a list shows both asks, where it showed any one of them.
- **BREAKING for owners:** Add another price goes, with its menu item, dialog and texts.

Existing entries keep what they have. Nothing is converted, and nothing is guessed from a note, until the owner sets, adds or imports that collection again.

Routes: `/list/$slug`, `/@$nickname/list/$slug`, `/messages/$id`, and Add to list wherever it opens.

## Non-goals

- Lists bound to a profile: the copy says its version, and each copy keeps its own price. General, have and want lists have no version here. `want-a-version` brings it to want lists.
- The Version filter on unbound lists.
- Any limit on the number of copies.
- Trade, Market, offers and alerts. An unbound sale list is in none of them.
- A changelog entry, until the owner announces RS.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: versions and their asks on an unbound sale list, in Set price, Add to list, import, copies, the CSV, the Discord format and combined tiles; Add another price is removed.
- `web-reprints`: the RS mark on an entry that its owner marked as RS.
- `web-chat`: the asks on an objekt card from such a list.
- `api-openapi`: the version of a list entry.

## Impact

- **Database:** one nullable column, `list_entries.version`, with a check and a partial index for `want-a-version`. The migration must run before the web and the worker are deployed.
- `packages/lib/src/reprint.ts`: the shared rule for which collections can be a reprint. The worker's sale table takes its seasons from it.
- `packages/api`: list schemas, `lib/list-{version,import,copy,csv}.ts`, `services/list/`, `services/chat/cards.ts`, `docs/lists.md`.
- `apps/web`: `features/list/`, `features/objekt/`, `features/discord/format.ts`, the chat objekt card, and strings in en, ko and ja.
- Builds on `another-price-on-a-list` and `reprint-marks-and-filter`, both archived first.
