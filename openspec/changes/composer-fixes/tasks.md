# Tasks

"Checks pass" means `bun run check`; the `web` build runs once, at the end. Each numbered task is one commit.

## 1. Server

- [x] 1.1 `packages/api`: `copyIntoPreview` and `copyInto` return `rules`, the rules the copy adds, 0 when either list is not a want list. Verify on a local copy of the database: a list of rules only, the same list copied twice, and a have list. Checks pass.
  Done: on a local copy, want list "Jinsoul Want" (one rule, nothing by hand) into an empty Wants plans 0 collections and 1 rule and adds the rule with its 317 objekts; the same copy again plans 0 rules and adds none; a have list and a want list without rules plan 0.

## 2. A side

- [x] 2.1 The labelled buttons on every side that holds nothing, the side menu, Select with its word, and no count of 0. Focus returns to the menu's button, and to Add objekts when a side empties. Verify at 320, 390 and 1280 px in en, ko and ja, with a followed list, an own side, an empty followed list, and by keyboard. Checks pass.
  Done: on the local copy, a followed have list of 62 reads Select and one menu button (Edit list, Stop following, Follow a list…, Copy from a list…) at 390 and 1280 px in en and at 320 px in ko and ja; a side of the post's own offers Follow and Copy in the menu; an empty followed list shows the three worded buttons with Edit list and Stop following in its menu; Add objekts opened and closed leaves the same buttons with focus on Add objekts. By keyboard, cancelling Stop following, Edit list, Follow and Copy returns focus to the menu button; removing the last objekt or rule lands on Add objekts, and cancelling the rule form on a side it just started lands on Add rule. Checks pass.
- [x] 2.2 "2 have no price." with Set price, which opens All objekts with those ticked. A tested pure function picks them: priced, QYOP, in a set, and a list with no currency. Checks pass.
  Done: unpricedIds is tested (priced, QYOP, in a set, no currency). On the local copy, a Sell post with 5 objekts in MYR (2 priced, 1 QYOP) reads "2 have no price." at 390 and 1280 px; Set price by keyboard opens All objekts with exactly those 2 ticked; closing without a change returns focus to Set price, and after pricing both through Change the line is gone and focus is on Add objekts of Selling. Checks pass.
- [x] 2.3 Remove for the objekts no longer yours, for that group alone. Verify on a local copy: they leave, the others stay, and no Remove shows where the reason is not certain. Checks pass.
  Done: on the local copy, a followed have list of 62 read "17 no longer yours" with Remove and "1 not transferable" with its own; Cancel (Escape) returned focus to Remove, and confirming left the other 45 entries, with the line gone. With the list's profile set to an unlinked address, the "won't show" line has no Remove (the address was restored). RemoveUntransferable is now RemoveLeftOut, used by the list page with its old words. Checks pass.

## 3. Sheets and dialogs

- [x] 3.1 Ticks, price and note kept by side until added, cleared or the page is left; ticks the side has come to hold are dropped on opening. Tests for what is dropped. Verify at 390 px by closing with ×, the strip, Escape and back, and on a second side. Checks pass.
  Done: withoutHeld is tested (copies by token id, collections by slug). On the local copy at 390 px, 3 ticked copies with the price 5 were still ticked, with "MYR 5.00", after closing with the X button, the strip above the sheet and Escape; Wants kept its 2 while Has had its 3; adding cleared Has, and a collection put on Wants from outside was no longer ticked on reopening. The sheet does not close on back: back leaves the composer, which drops the ticks. Clear drops the ticks and leaves the typed price in its field. Added after review: the drop on opening read the entry row id, so a copy put on the list outside the sheet stayed ticked; it now goes by token id (heldKeys, tested with ids that differ), checked with a copy not on the first loaded page. A finished Add drops only what it sent (afterAdd, tested), shows its toast after the sheet is closed too and leaves a sheet opened meanwhile alone, checked with the Add request slowed. Checks pass.
- [x] 3.2 The copy dialog and its message, built from tested parts: rules only, copies, collections, left out, already there, nothing to add, and a server that returns no `rules`. Checks pass.
  Done: copy-text is tested (rules only, copies, collections with rules, left out, already there, nothing to add, and no `rules` in the reply). On the local copy at 390 px, picking "Jinsoul Want" for an empty Wants read "Adds 1 rule" (ko "추가: 규칙 1개", ja "追加: ルール1件"); Copy told "Copied. Added: 1 rule"; picking it again read "Nothing to add", and a want list of 6 read "Adds 6 collections". A server that returns no `rules` was checked by the test only. Checks pass.
- [x] 3.3 The rule form's text in the composer; the list page's stays. Checks pass.
  Done: on the local copy at 390 px, Add rule from Wants reads "Wants every objekt that fits, new ones too. For single ones, use Add objekts.", and Add rule on the want list's own page still reads "To Jinsoul Want. Exact objekts are still added from Objekts, Collection or Progress." Checks pass.

## 4. Settings and offers

- [x] 4.1 The currency filled in from the newest sale list, else Settings; an emptied field stays empty. Tests for the three cases. Verify `/trade/new?kind=sell` for hydration errors. Checks pass.
  Done: withCurrency is tested (newest sale list, else Settings, emptied stays empty and blocks). On the local copy, New post Sell showed the newest sale list's MYR with Add objekts enabled at 390 and 1280 px; emptied, Add objekts and Copy from a list… were disabled with "Set a currency first."; an account whose sale list had its currency cleared (restored after) showed EUR from Settings. The page is server rendered with the field and the console showed no hydration error in either case. Checks pass.
- [x] 4.2 What "Open to other offers" does, by post type, read with the item, and the Sell wording while Wants is empty. Checks pass.
  Done: on the local copy, under "Open to other offers" a Swap post with a want list in Wants reads "People can also offer objekts that aren't on Want." and a Sell post without swaps reads "People can offer objekts, not only money." (en, ko, ja at 390 px; no overflow at 320). The item and its Remove button are both described by the line, read from the DOM; no screen reader was run. Checks pass. Review found two lines missing, both now done: a Sell post also open to swaps with Wants empty says to turn off "Also open to swaps" (it said to make a Sell post), and a Buy post speaks of what isn't on Want whether Wants is empty or not, with an unread Wants read as held.

## 5. Close

- [x] 5.1 Update `apps/web/docs/trade.md` (Post composer) for the ticks kept by side and the filled-in currency, and say which `AGENTS.md` lines changed, or that none did.
  Done: `apps/web/docs/trade.md` (Post composer) now says how ticks are kept by side and how the currency is filled in, and that an empty side's button carries `data-add-tile`. No `AGENTS.md` line changed.
- [x] 5.2 The `web` build passes.
  Done: `turbo run build --filter=web` passed, and `bun run check` on the same tree.
