# Tasks

"Gate" is lint, typecheck, tests and build of the touched package. Production is off limits throughout: sends are tried with a throwaway local database, and the local server's production reads need the owner's word. "Three languages" is en, ko, ja. Every new or changed text is in design.md, Decision 11.

Groups 1 to 5 are finished and committed before group 6 starts, so that they could be deployed alone from their last commit. One branch and one merge for all of it.

## 1. The post's name and text

- [x] 1.1 In `packages/api`, join a post's list texts in one helper, `postText`, add `name?` and `text?` to `PartnerPost`, and read both in `postChoices` (`services/offer/picker/theirs.ts`), as Decision 8 says. Verify: a test of the helper has one text, two different, two equal, none, and one that needs `normalizeUserText`; the Trade feed's tests pass unchanged; gate.
- [x] 1.2 Show the name under Offer on and in its choices, and the text on one line with More, in a new `builder/post-says.tsx`. Verify: at 390 and 1440 px in three languages, a post with no text takes no room, nine lines open and close with focus on the button, a web address is not a link, and a response without the two fields shows the list's name; gate.

## 2. The ratio in words

- [x] 2.1 Add the two sentences for the builder in `ask-text.ts` and show them under Offer on, from the post's ratio alone. Verify: `ask-text.test.ts` has 1 for 2, 2 for 1, 1 for 1, no ratio, a Sell post, a Buy post, a counter and no post; gate.
- [x] 2.2 Show `ratio_post` beside or under the badge in `trade-row.tsx`, `post-block.tsx` and `post-side.tsx`, read once by a screen reader, with the shorter ko and ja. Verify: at 390 and 1440 px in three languages a swap post is no taller than with the badge alone, "99:99" wraps under its badge, and the list page and side sheet still read well; gate.

## 3. You get first

- [x] 3.1 Put You get before You give in the builder, the offer card (open and collapsed) and the trade page with its phone tabs, which open on You get unless You give needs the viewer. Add the in and out marks to the card's labels. Verify: each scenario of the `web-chat` and `web-verified-trades` deltas at 390 and 1440 px, with Tab following the same order; tests that name the order are changed and no other; gate.

## 4. One sum, one line, three bugs

- [x] 4.1 Hide the line under You get while the line above Send says what is missing, drop "Any G for T of yours." there, and add "You give nothing yet." Take out `offer_builder_description`, `offer_ask_any` and `offer_rule_one_post`. Verify: `ask-text.test.ts` and `draft.test.ts` have each case of Decision 7, and in none do both lines show; no unused message is left; gate.
- [x] 4.2 Count only a chosen List in the Filters button of `offer-picker-grids.tsx`. Verify: no number with nothing set, 1 with one filter; gate.
- [x] 4.3 Add `builder/live-text.ts` and one always-mounted status region to the form. Verify: its test has a pick, several within a second, a hint that changes, typing an amount, and opening the page (silent); in the browser one pick writes the region once; gate. VoiceOver itself is the owner's check (After the deploy).
- [x] 4.4 Give focus back to Send in `use-send-offer.ts` after a refusal or a failed call. Verify: by keyboard on a local database, a refusal leaves focus on Send, and focus moved to the note meanwhile stays there; gate.

## 5. End of the first group

- [x] 5.1 Correct `apps/web/docs/offers.md`, `apps/web/docs/trade.md` and `packages/api/docs/offers.md` for groups 1 to 4. Verify: a search for "You give and You get" and "Any G for T" in the docs finds nothing out of date; format check passes.
- [x] 5.2 On a local database, send an offer on a post at 1 for 2, on one with no ratio, on a Sell post and on a Buy post, counter one and fix one, at 390 and 1440 px, light and dark. Run the web of the commit before against the new API. Verify: the scenarios of groups 1 to 4 hold, and the old page works.
- [x] 5.3 `bun run check` and `bun run build` pass at the root. Update the `AGENTS.md` of each touched package whose conventions or traps changed, or state in the commit that none did.

## 6. Only extras

- [ ] 6.1 In `services/offer/picker/shared.ts`, add `isExtra(addresses)` and the `groupsWhere` option of `ownedGroupPage`, applied in `g` only. Verify: with the option absent, the SQL of a You give page is the same text as before; gate.
- [ ] 6.2 Add `extrasOnly` to `addCandidatesInputSchema` and `pickerNarrowingSchema`, and use it in `addCandidates` and `mineCandidates` (page and `narrow`) as Decision 15 says. Verify: a scratch script calls both services for a local user with two profiles and compares every page with a plain count of transferable copies by collection: no extra missing, none too many, no collection twice, no short page before the last; gate.
- [ ] 6.3 Add `onlyExtras` to `PickerView` and the reason `extras` to `emptyReason`, checked first. Verify: `picker-view.test.ts` covers the input sent, the count, and `extras` beside a search, a facet and Hide not transferable; its cases of today pass with `onlyExtras: false`; gate.
- [ ] 6.4 Offer the switch in the composer's Add objekts sheet for a bound have or sale side, with the empty state and the three messages in three languages. Verify: each scenario of the `web-trade-browse` delta about Only extras at 390 and 1280 px; a sheet closed with the switch on opens with it off; gate.

## 7. The logic, without a screen

- [ ] 7.1 `builder/pick-actions.ts`: press a tile, set a count, set a serial group, press a set, clear, undo, and the 200 limit, with what Done did today. Verify: its test covers each, an added set with a loose copy of it, `replaces`, and an undo after another change; `set-picks`, `quantity` and `copy-groups` tests pass unchanged; gate.
- [ ] 7.2 `builder/their-list.ts` and the optional `listOrder` from the API: You get's tiles from the whole read. Verify: its test has each filter, each Sort, Hide not transferable, a collection on two lists with and without `listOrder`, and 2,133 entries; on a local list it gives the same tiles as the paged read; gate for both packages.
- [ ] 7.3 `builder/lists-view.ts`: usable sides, the tab to open on, You give's parts and headings. Verify: its test has every row of Decision 6 that changes one of the three; gate.
- [ ] 7.4 `builder/bar-button.ts`: which main button the bar shows and whether Send is held, as Decision 4 says. Verify: its test has every scenario of "The main button of the bar", a press during the second, and a check that finishes just after the tab changed; gate.

## 8. The lists in the page

- [ ] 8.1 Add `PageCardGrid` to `virtual-card-grid.tsx`, and a `folded` prop to `PickerFilterBar`. Verify: the pickers of chat and the composer are as before; gate.
- [ ] 8.2 Build You get's list with sets, filters, "Only what I want", prices, the serial dialog and its own empty, loading and failed states. Verify: the scenarios of "The pickers are in the page", "Filters in a picker", "The Filters button in the builder" and "An empty picker says why"; confirming the dialog returns focus to the tile of the same side; gate.
- [ ] 8.3 Build You give's list from the two chained reads, waiting for the posts, with List, Only extras and the headings. Verify: the scenarios of the four "Only extras" requirements, "What they want comes first in You give", "Nothing held that they want", "You give waits for the post" and the grouped picker; the network shows at most two `mine` reads at opening, and none on a phone before its tab; gate.

## 9. The page around them

- [ ] 9.1 Build `your-offer.tsx`: cards, fold at 8, remove, Clear and Undo, money, note, addresses, the line above Send with its buttons, and Send. Verify: the scenarios of "Your offer", "A long side in Your offer", "Clear a side", "Picks without a tile" and "Picks that can't be sent"; gate.
- [ ] 9.2 Lay the page out from `lg` up: the column, the two lists, what stays in view, the skip buttons. Verify: "Offer page layout" and "Past the tiles with a keyboard" at 1024, 1280 by 640 and 1440 px, and at 200% zoom; gate.
- [ ] 9.3 Lay it out below `lg`: take `side-tabs.tsx` out of `trade-exchange.tsx`, then tabs, the bar with its main button and Your offer as a sheet, with a counter and a fix opening on it. Verify: "Two tabs on a phone", "The bar at the foot of a phone", "The main button of the bar" and "A counter or a fix opens on the offer" at 320, 390 and 820 px in three languages; the trade page's tabs are as before; resizing across 1024 px keeps every pick; gate.
- [ ] 9.4 Take out what Decision 14 and Decision 11 list for this group. Verify: a search for each file and message name finds nothing; gate.

## 10. Whole change

- [ ] 10.1 On a local database with a list of 2,133 entries and a sender holding 5,000: scroll both lists, filter far down, change tabs, search, resize. This is the gate for the whole change. Verify, with numbers written here: rows drawn at the top, middle and end; how far a row moves while scrolling; the time to the first tiles; memory; "Where focus and the page go" holds. If two window lists in one page don't hold, stop and report.
- [ ] 10.2 Send, counter and fix again through every row of Decision 6, by pointer and by keyboard. Verify: each row reads as written, and a first 1 for 1 at 390 px takes four presses.
- [ ] 10.3 Correct `apps/web/docs/offers.md`, `apps/web/docs/chat.md` where they describe the picker sheets, and `packages/api/docs/offers.md` ("With Only what they want on"; a condition on whole collections goes in `groupsWhere`, one on copies in `where`), and `packages/api/docs/lists.md` (`list.addCandidates` counts extras over all linked profiles). Add one changelog entry, short and in English, in `components/layout/changelog-entries.ts`: the new offer page, You get first, and that an offer must meet the ratio a post sets, 1 for 1 included, or pay a top-up. Verify: the entry opens in the app; a search for "Only what they want" in the docs finds nothing; format check passes.
- [ ] 10.4 `bun run check` and `bun run build` pass at the root. Update the `AGENTS.md` of each touched package whose conventions or traps changed, or state in the commit that none did.

## Workflow follow-up

- `deslop` on the branch, then `code-reviewer`, `pstack:no-comments` and `ui-reviewer` before the merge. Screens are built by `ui-builder`.
- The owner merges, deploys the web and gives the word for the timings (design.md, After the deploy).
- Archive after the deploy. Only extras and the want side's filters can then leave the owner's backlog; the Original or RS filter stays.
