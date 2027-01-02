# Tasks

Each task ends with lint, typecheck and build passing for the packages it touched. Screens are looked at in the browser at 1280, 390 and 320 px, in light and dark, on a copy of the local database.

## 1. Server

- [x] 1.1 `packages/api`: export `dealFor`; `offer.mine` returns `deal` on each row, read once a page by `readDeals`, and sorts running trades into Needs you or In progress by it, Needs you by what ends soonest. Verify: unit tests for the sorting and its order as a pure function (an offer, each running state, two trades with one partner), and on the copy of the database every trade in Needs you is one whose conversation `needsYouSql` lists, and the reverse.
- [x] 1.2 `offer.mine` takes `history` (`all`, `trades`, `offers`; `all` when absent) and lists that kind alone, paging as before. Verify: on the copy, Trades and Offers together give the same rows as All for three accounts, across pages.
- [x] 1.3 Measure `offer.mine` before and after on the copy, for the account with the most history and one with running trades. Verify: times in this file. Median of 15 reads on a laptop, two runs each, old then new: one with running trades 200 and 135 ms, then 179 and 161; the most history 310 and 150, then 160 and 157; a third account 126 and 126, then 155 and 128. The runs differ more among themselves than old from new.

## 2. My trades

- [ ] 2.1 Chips from the row's deal, in the Inbox's words and tones, without "n of m"; today's words where a row has no deal. Verify: unit tests for each state; at 320 px in en, ko and ja the name and the whole chip are readable.
- [ ] 2.2 All, Trades and Offers over History, in the address, with an empty line and Show all. Verify in the browser: picking one leaves the groups on screen and in place, back from a trade keeps it, an unknown value reads as All, keyboard and focus work.
- [ ] 2.3 The placeholder rows stand under Needs you. Verify in the browser with a slow answer: the first rows don't move when they arrive.

## 3. Trade page

- [ ] 3.1 The deadline in one line under the status chip below `sm`, unchanged from `sm` up; the page's placeholder has the same shape. Verify in the browser for a running, a held, a different-copy, a rateable and an ended trade.
- [ ] 3.2 One box per want list, each Remove naming its objekt to assistive technology, the switch once, focus kept after a line goes. Verify: unit tests for the grouping (one list with three objekts, one objekt on two lists, two versions of one objekt); in the browser, both buttons work and focus lands where the spec says.
- [ ] 3.3 Ask to cancel on the stuck card by the menu's own rule, and You get without "After you send" when everything owed is stuck. Verify: unit tests for `sideStatus` and the rule; in the browser on a seeded stuck trade, the dialog opens from the card and focus returns to the button.

## 4. Finish

- [ ] 4.1 A before and after page for the owner: My trades and the trade page, at 1280 and 390 px.
- [ ] 4.2 `bun run check` passes; `apps/web/docs/offers.md` names the shared rule if a later change could break it, or this task states that no doc changed.
