# Proposal

## Why

A collector asked to "price some objekt with 2 price" on a list, because Cosmo sells season 01 objekts again as the Reprint Series from 2026-12-28. We read it as one price for the original and one for the reprint; that is not confirmed with them.

An unbound sale list can already hold an objekt twice, each entry with its own price and note. The only ways in are an import file, or turning Skip duplicates off in Add to list, and nobody finds those. With Combine on, the card then shows the first entry's price alone.

## What Changes

- On an unbound sale list, a card's menu gains **Add another price** for the owner. It asks for a price (or QYOP) and a note, and adds the same objekt again with them. The entry already there keeps its own.
- With Combine on, a sale list's card shows the range of its copies' prices ("$5.00–$12.00") in place of the first one's. When its copies' notes differ, it lists each price with its note instead.
- Set price warns when the copies it is about to change have different prices or notes, since saving gives them all the same ones.
- The note says which version a price is for, such as "Reprint". Its hint in the new dialog says so.

The Set price dialog is shared with the post composer, so its warning shows there too. The rest covers the list page: `/list/$slug` and `/@$nickname/list/$slug`.

## Non-goals

- A second price field on one entry. It could not say which version each price is for, and Market, sets, import and the CSV would each have to learn it.
- An Original / Reprint choice, or any mark on an objekt. That waits until we know how Cosmo's metadata shows a reprint (`design/backlog.md`, "Two prices for one objekt").
- Add another price on a bound list. Each owned copy is its own entry there with its own price.
- Trade, Market and offers. An unbound sale list is in none of them.
- The CSV export and the Discord format.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: adding an objekt again at another price, what a combined card on a sale list shows, and the warning in Set price.

## Impact

- `apps/web/src/features/list/`: a new `add-price-dialog.tsx`; `list-price.ts` and its test, `use-list-entry-actions.tsx`, `use-entry-dialogs.ts`, `list-view.tsx`, `set-price-dialog.tsx`.
- `apps/web/messages/`: seven new strings in en, ko and ja.
- No API, database, worker or indexer change. `list.addToList` already takes a price, a note and `skipDups: false`.
