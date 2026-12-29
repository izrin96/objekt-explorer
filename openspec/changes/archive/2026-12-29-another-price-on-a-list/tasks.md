# Tasks

Each task ends with lint, typecheck and build passing for `web`.

## 1. Is it still wanted?

- [x] 1.1 Read the Cosmo metadata of the first Reprint Series token (the sale opens 2026-12-28 00:00 KST) and record its name, attributes, number and image in `design/backlog.md`, "Two prices for one objekt". If its name differs from the original's, stop and ask the owner whether to go on. Verify: the token id and what differs are in the backlog, and the owner has answered if asked.

## 2. The combined card

- [x] 2.1 In `features/list/list-price.ts`, add `entriesAsk`, `sharedNote`, `entriesDiffer` and the converted range, as design.md, Decisions 5 to 7 say. Verify: `list-price.test.ts` covers two prices, equal prices, one entry without a price, QYOP beside a price, QYOP alone, nothing set, conversion off, and notes that match, differ and are missing on one entry.
- [x] 2.2 Use them in `renderObjekt` in `list-view.tsx` for a card that stands for several entries. Verify on local lists, unbound and bound, with Combine on and off, as owner and visitor, at 1440 px and 390 px: the range fits the card, one-entry cards read as before, and a want list and a have list are unchanged.

## 3. Adding and setting

- [x] 3.1 Add the strings to `apps/web/messages/{en,ko,ja}.json` as design.md, Decision 8 lists them, and regenerate `src/paraglide/`. Verify: every key exists in all three languages.
- [x] 3.2 Add `add-price-dialog.tsx`, its state in `use-entry-dialogs.ts` and its item in `use-list-entry-actions.tsx`. Verify on a local unbound sale list: a second entry appears with its price and note and the first is unchanged; Save is disabled with only a note or with 0; QYOP alone saves; Cancel adds nothing; focus returns to the card, or to the list's title when a combined card was drawn again under its new entry. The item is missing on a bound sale list, have, want and general lists, while comparing, and for a visitor.
- [x] 3.3 Show `list_set_price_differ` in `set-price-dialog.tsx` when `entriesDiffer`, tied to the form for a screen reader. Verify: it shows for a combined card with two prices and for ticked cards that differ, not for one entry or equal ones, and Save still works.

- [x] 3.4 Make a combined card's tick cover all its copies, count them in the Remove from list dialog, keep Add another price open while it saves and return focus when the objekt view closes, as design.md, Decisions 9 and 10 say. Verify on a local sale list with Combine on: Set price and Remove from the select bar take every copy of a ticked card; Select all and one untick leaves that card alone; a shift-click range, the objekt view and the bar's list tick and untick whole cards; one copy ticked before Combine leaves nothing ticked; Combine off ticks one copy as before.

- [x] 3.5 List each price with its note on a combined card whose notes differ, as design.md, Decision 6 says. Verify on a local sale list, as owner and visitor, at 1440 px and 390 px: two lines, five prices as three and "+2 more", a long note cut and opened whole, a price pressed by the owner opens Set price for that line alone, and a card without notes keeps its range.

- [x] 3.6 Put Add another price in Set price as design.md, Decision 4 says; name the objekt in Set price when it changes one entry; and make the note's example in Add another price a version. Verify on a local sale list: the button swaps the form, saving adds an entry and leaves the first, focus is in the price field after the swap and back on the page after closing; the button is missing for two collections, on a bound list and in the composer.

- [x] 3.7 On a list bound to a profile, say in Set price, where Add another price would be, that each copy has its own price (`list_set_price_by_copy`): the owner looked for the button there on 2026-12-28. Verify on a local bound sale list: the line shows for one copy and for ticked copies of one collection, and not for two collections, on an unbound list or in the trade composer.

## 4. Check

- [x] 4.1 With two prices on a local unbound sale list, check Copy as new list, CSV export, import of that file into an empty list, Remove from list on a combined card and on one card, and sort by price. Verify: both prices and notes survive the copy, the export and the import, and one card's Remove leaves the other entry.
- [x] 4.2 Say whether any `AGENTS.md` changed (none did). No changelog entry yet: the owner is not ready to announce it (2026-12-28). Verify: `bun run check` passes.

## Workflow follow-up

- A native reader checks the new ko and ja strings.
- Add the changelog entry, in English, when the owner wants to announce it.
- Tell Neaylis once it is live, and ask whether the two prices were for the original and the reprint.
