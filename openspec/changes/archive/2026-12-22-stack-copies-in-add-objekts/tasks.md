# Tasks

Every task ends with `bun run lint`, `bun run typecheck` and `bun run build` passing in each package it touches (`packages/api`, `apps/web`).

## 1. Server read

- [x] 1.1 Read `packages/api/docs/lists.md` first. In `packages/api/src/schemas/list.ts`, add `addCandidatesInputSchema` (`slug`, `cursor?` from `candidateCursorSchema`, `filters?` from `collectionFiltersSchema.partial()`, `sort?` from `PICKER_SORTS`, `transferableOnly?`) and its output: items `{ objektId, collectionSlug, serial, serialEstimated, transferable, onList }`, plus `collections` and `nextCursor`. In a new `packages/api/src/services/list/add-candidates.ts`:
  - resolve the list with `findOwnedList(slug, userId)`;
  - return an empty page for a list with no bound profile;
  - call `ownedGroupPage([profileAddress], cursor, …)` with the transferable `where` and the `collectionNo` order, as `mineCandidates` builds them;
  - mark `onList` with one `inArray` read of `list_entries` by `list_id` over the page's ids;
  - fill `serialEstimated` through `anchoredSerialIds`.

  Expose it as `addCandidates: authed…` in `packages/api/src/routers/list-entries.ts`, with no `.route`, so it stays out of the public OpenAPI. Verify that lint, typecheck and build pass in `packages/api`, and that `bun test` passes in `apps/worker` (the import-boundary test).

## 2. Stack rules

- [x] 2.1 Add `apps/web/src/features/trade/composer/copy-stacks.ts` as design.md describes:
  - `stacksOf`;
  - `tileOf`, returning `toggle | dialog | blocked` with its lines;
  - `rowOf`, `selectAll`, `clearAll`, `confirmOf` (`pick` with a count, `remove`, or `idle`) and `applyStack`.

  Add `copy-stacks.test.ts` with one case per tile text in specs "What a stacked tile reads in Add objekts" and "Copies already on the list in Add objekts":
  - a single copy, plain, on the list, and not transferable;
  - several with none ticked, some ticked, and all ticked;
  - mixed blocked lines;
  - every copy on the list;
  - every copy not transferable;
  - nothing addable for both reasons.

  Also cover `selectAll` skipping blocked rows, and `confirmOf` for each footer state. Assert the returned values, not internals. Verify with `bun test src/features/trade/composer/copy-stacks.test.ts` in `apps/web`.

## 3. Sheet

- [x] 3.1 Move the Sort `SingleSelect` and the Hide not transferable `PickerSwitch` out of `PickerGrid` (`apps/web/src/features/offers/offer-picker-grids.tsx`) into `PickerViewControls` in `apps/web/src/features/filters/picker-view-controls.tsx`. It reads and writes `offerPickerSort` and `offerPickerHideUntransferable` and takes the default sort label. `PickerGrid` renders it in the same place. Verify that lint, typecheck and build pass, and that `rg "offerPickerSort" apps/web/src/features/offers` finds only the view hook that feeds the picker queries.
- [x] 3.2 In the composer, add an infinite query for `list.addCandidates`, keyed by slug, filters and view, using `viewInput` from `features/offers/picker-view.ts`. Replace `OwnedGrid` with a stack grid:
  - `stacksOf` and `tileOf` over the loaded pages;
  - `TickTile` with the lines as its caption and a count mark;
  - `useLoadAllPages` and `candidateMatcher` for search;
  - `emptyReason` (`matchOnly` false) for the empty state, with Turn off for "hide".

  Render `PickerViewControls` as `PickerFilterBar`'s children on a have or sale side only, and add `viewActiveCount` to `extraActive`. Ticks stay `Map<objektId, ValidObjekt>`, each value the collection row merged with the copy's id and serial. `CollectionGrid` is unchanged. Verify that lint, typecheck and build pass, and that `rg "OwnedObjektsGrid" apps/web/src/features/trade` finds nothing.
- [x] 3.3 Add `apps/web/src/features/trade/composer/stack-dialog.tsx`. It uses the `components/ui/dialog` and `Checkbox` primitives that `SerialDialog` uses, and is driven by the `copy-stacks.ts` functions over a draft set of ids.
  - Title, artist and season. Rows in ascending serial, each with its block mark.
  - Select all and Clear. A footer with "{picked} of {count} picked", Cancel, and Pick, Remove all or a disabled Pick copies.
  - Focus on the first row that can be checked. On confirm or leave, focus returns to the tile. Escape closes only the dialog. Enter never confirms.

  Verify that lint, typecheck and build pass.
- [x] 3.4 In `ticked-tray.tsx`, group entries by `collectionId`, draw one thumbnail per group with "×{count}" when the group holds more than one, and make its untick remove every key of the group. Keep the focus rule (the next thumbnail, else the heading). A want side's tray looks as it does today. Verify that lint, typecheck and build pass.
- [x] 3.5 Add the new messages to `apps/web/messages/en.json`, `ko.json` and `ja.json`: the tile lines, "On this list", "×{count}" and the group untick label. Reuse the existing `offer_picker_*` keys where the words match: "Choose from {count} serials", "{picked} of {count} picked", Select all, Clear, Pick, Remove all, "Nothing transferable to show", Turn off and "Newest received". Follow the ko and ja tone rules. Run `bun run paraglide:compile`. Verify that each new key is in all three files and that typecheck passes.

## 4. Checks

- [x] 4.1 Browser pass on the local dev server against the local database (`prodcopy`), with browser-use in a tab of your own, following the browser rules in `~/.claude/CLAUDE.md`. Signing in needs a local session row, so ask the owner before making one and delete it after. Wait for hydration before you submit any form.
  - Check each scenario of the ADDED requirements and of the MODIFIED "Ticked tray", "What Add objekts offers" and "Add objekts leaves out what can't be transferred" in specs/web-trade-browse/spec.md, on a profile-bound have list with several copies of a collection, one copy already on the list, and an untransferable copy.
  - Confirm that an add sends only ticked token ids, and that a want side still shows no Sort and no Hide.
  - In the offer builder, confirm that You give's and You get's Sort and Hide still work and follow what was set in the composer.

  Record each result under this task.
  - Pass 2026-12-22 on the local dev server against `prodcopy` (production indexer read-only), signed in as westphalia through one local session row, approved by the owner and deleted after. Have list "New post" (`IM3fEAlAX`, opened with `?kind=swap&have=IM3fEAlAX`) and sale list "WTS" (`JHFTKv_tw`), both bound to westphalia's profile (218 objekts, 24 not transferable).
  - Passed: every scenario of "Copies stacked", "What a stacked tile reads", "Serial dialog", "Select all and Clear", "Confirming or leaving", "Copies already on the list", "Sort", "Shared with the offer pickers" (both directions, and "Filters 1" at 390 px with Sort not counted), "Copies left out of a tile", "No Sort on a want side", the MODIFIED "Ticked tray" (including ×5 and the group untick), "Have list offers its profile's holdings", "Want list offers the catalogue", and all three "can't be transferred" scenarios. Keyboard: focus starts on the first row that can be checked (it skips a blocked row), Space toggles, Enter never confirms, and Escape closes only the dialog. "A large collection is never split" passed on the data available: pages of 200 and 18 under both sorts, with no collection crossing the break. No 150-copy collection exists to try.
  - Not run: "Sale price on add", which needs an Add on WTS (outside the approval; the price, QYOP and note fields are there). "Profile holds nothing" and "Nothing transferable left", for which there is no data.
  - The one approved Add, on "New post", sent `tokenIds` 31645903, 28600954 and 28618916: exactly the three ticked (TaeIn 107Z #847, HaSeul 112Z #712 and #721). The toast read "3 objekts added to list". On reopening, HaSeul 112Z read "Choose from 3 serials" and "2 on this list", and TaeIn read "#847" and "On this list". The three entries were deleted locally afterwards, and no draft or post was created. The only console messages were ResizeObserver loop warnings.
  - Existing behaviour, not changed here: unticking the last of several thumbnails moves focus to the previous one, not to the heading. The old tray did the same.
- [x] 4.2 Time `list.addCandidates` read-only on production (`PGOPTIONS='-c default_transaction_read_only=on'`, both databases checked as read-only, Redis on the local Valkey), from a scratch script outside the repo. Use a profile-bound list of the 8,194-objekt holder. Time the first page under Newest and under Collection No., each with Hide off and on, plus one later page. Record the numbers under this task. If a first page is much slower than You give's (about 0.85 to 1 s for this holder), stop and report before deploying.
  - Done 2026-12-22, read-only on production (`default_transaction_read_only` checked as `on` for both databases, Redis on the local Valkey), the service called from a scratch script on the laptop over Tailscale, three rounds. Holder `W27SNjRWOH0EL7LmMOxR2pTqrSgjkr0F` (8,194 objekts), have list `_UrbRtmtU` (804 entries) bound to its profile.
  - Warm rounds (2 and 3): Newest 532 ms (199 copies, 68 stacks), its second page 429 to 440 ms, Newest with Hide 422 to 423 ms, Collection No. 549 to 557 ms (200 copies, 173 stacks), Collection No. with Hide 521 to 537 ms. You give's first page for the same holder in the same run: 921 to 1,006 ms.
  - Verdict: every first page is about half of You give's. No stop before deploy.
- [x] 4.3 Run `bun run check` from the root. Verify that it passes.
  - Passes 27 of 27 (2026-12-22, after the browser pass, with paraglide recompiled).

## 5. Docs

- [x] 5.1 In `design/backlog.md`, remove the entries "Picker filters when adding objekts to a list" and "Stack copies of one objekt when adding to a have list", or point them at this change if anything is left open. Verify that neither entry still lists stacking, Sort or Hide as open.
  - Done 2026-12-22: "Stack copies of one objekt when adding to a have list" is removed. "Picker filters when adding objekts to a list" now points at this change and keeps one open question: which screen the reporter meant, since the list page and profile adds are not covered.
- [x] 5.2 Check the `AGENTS.md` of `apps/web`, `packages/api` and the root, plus `apps/web/docs/trade.md` (Post composer) and `packages/api/docs/lists.md`. Add a line only for a trap the change creates. Likely candidates: that Add objekts' Sort and Hide not transferable are the offer pickers' settings, and that `list.addCandidates` answers only the list's owner. Otherwise say none changed under this task. Verify that `bun run check` passes from the root.
  - Done 2026-12-22: one line added to `packages/api/docs/lists.md`. `list.addCandidates` pages through the offer picker's `ownedGroupPage`, so a change there changes Add objekts too. No `AGENTS.md` changes, and `apps/web/docs/trade.md` needs nothing new: the shared Sort and Hide are spec behaviour, held by `PickerViewControls`. Owner-only is enforced by `findOwnedList`. `bun run check` passes.

## Workflow follow-up

- Archive `post-offer-rules`, then `only-what-they-want-starts-on`, before or after this change. None of them modifies a requirement this change touches.
- Deploy is manual: pushing to main builds the web image, and the owner deploys it in Dokploy.
