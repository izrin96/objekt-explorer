# Design

## Context

See proposal.md for the motivation and specs/web-trade-browse/spec.md for the behaviour.

The sheet is `AddObjektsSheet` (`features/trade/composer/add-objekts.tsx`). `addSourceOf` (`add-objekts-request.ts`) sends a profile-bound have or sale list to `OwnedGrid` and a want list to `CollectionGrid` (`add-objekts-grids.tsx`).

- `OwnedGrid` wraps chat's `OwnedObjektsGrid` (`features/chat/attach/attach-owned-grid.tsx`), which reads `objekts.ownedBy`. That read is public. It takes an address, pages copies newest received first, and has no sort or transferable input. Filters run in the browser, which loads every page once a filter is set.
- Each copy is a `TickTile` (`tick-tile.tsx`). Ticks are `Ticked = Map<key, ValidObjekt>` (`ticked-tray.tsx`), keyed by token id here and by slug on a want list. Add sends the keys with `skipDups: true`.
- The sheet already loads the list through `listFindOptions(slug, true)` (`list.find`).
- `list_entries` has a unique index on `(list_id, objekt_id)`, so the server can test "already on this list" for a page of copies with one indexed read.

The offer picker stacks copies with `ownedGroupPage` (`packages/api/src/services/offer/picker/shared.ts`). It is a plain function of addresses, a cursor, filters, an extra `where` and an order. It returns whole collections, at most `CANDIDATE_PAGE_SIZE` (200) copies a page, unless one collection alone is larger. Everything above it is tied to offers:

- `mineCandidates` needs a partner and a conversation.
- `copy-groups.ts` models any-copy, asks, ratios and `OFFER_SIDE_LIMIT`.
- `CandidateGrid` throws outside `PickerSelectionContext`.
- `SerialDialog` takes an `OfferSide` and partner lists.

The Sort and Hide not transferable controls are inline children of `PickerFilterBar` in `PickerGrid` (`offer-picker-grids.tsx`). Their values are `offerPickerSort` and `offerPickerHideUntransferable` in the persisted settings store. `picker-view.ts` turns them into `sort` and `transferableOnly` and works out the empty reason.

## Goals / Non-Goals

**Goals:**

- One server read returns what a stack needs, including "on this list", so the browser never matches holdings against list entries.
- The stack rules (tile text, which copies can be ticked, the dialog's draft) live in one pure module with tests.
- The offer picker's behaviour and code paths stay as they are, apart from the controls moving into a shared component.

**Non-Goals:**

- No change to `objekts.ownedBy`. Chat attach and the profile page keep it.
- No change to `addToList`. It still skips duplicates and drops untransferable copies whatever is sent.
- No schema change and no migration.

## Decisions

### A new `list.addCandidates` read on `ownedGroupPage`

An `authed` procedure beside `addToList` in `routers/list-entries.ts`, with its service in a new `services/list/add-candidates.ts`.

- **Input** `{ slug, cursor?, filters?, sort?, transferableOnly? }`. The cursor, filters and sort reuse the offer schema's `candidateCursorSchema`, `collectionFiltersSchema` and `PICKER_SORTS`.
- **Ownership.** `findOwnedList(slug, user.id)` answers `NOT_FOUND` for anyone else's list. A list with no bound profile gets an empty page, which is the sheet's existing unbound state.
- **Rate limit.** 120 calls a minute per user, the same as `offer.candidates`. Search loads every page, and each page is an indexer read.
- **Holdings.** `ownedGroupPage([profileAddress], cursor, { filters, where, order })`. Here `where` is `objekts.transferable = true` when `transferableOnly` is set, and `order` is the `collectionNo` order with member ranks when sort asks for it, as `mineCandidates` builds it.
- **On this list.** One read: `select objekt_id from list_entries where list_id = $1 and objekt_id = any($2)` over the page's ids.
- **Output** `{ items, collections, nextCursor }`. Items are `{ objektId, collectionSlug, serial, serialEstimated, transferable, onList }`, and `collections` comes from `collectionsOf`.

`serialEstimated` comes from `anchoredSerialIds` (`services/objekt/serial-anchored.ts`) and `isSerialEstimated`, as in `toCandidate`, so a serial reads the same in both sheets.

Alternatives considered:

- *Extend `objekts.ownedBy`.* It is public and knows no list, so it can't mark "on this list" or check an owner. It also pages by copy, which splits collections.
- *Group `ownedBy` pages in the browser.* A stack stays whole only once every page is loaded, and Sort and Hide would still run in the browser over the whole holding.
- *Reuse `offer.candidates` (side `mine`).* It needs a partner, reads every linked address rather than the list's one profile, and mixes in have-list suggestions.

Importing `ownedGroupPage` from `services/offer/picker/shared.ts` into `services/list/` is a new edge between services. The function has no offer state, so moving it now would only widen the diff. If a third caller appears, it moves to a neutral module then. The worker never imports `services/list/add-candidates.ts`, so `apps/worker/src/import-boundary.test.ts` is unaffected.

### Small item shape, not `CandidateItem`

`CandidateItem` carries `listSlug`, `copies`, `bySerial`, `reserved`, `inOpenOffer` and ratios. Those are offer fields, and this sheet has none of them. A six-field item keeps the read honest and the composer's module free of offer types.

### A pure `copy-stacks.ts` in the composer

New `features/trade/composer/copy-stacks.ts`, with `copy-stacks.test.ts`.

- `stacksOf(items)` groups copies by collection, lowest serial first, keeping page order.
- `tileOf(stack, ticked)` returns one of three tiles:
  - `toggle` for one copy, with its block reason if any;
  - `dialog` for several, with lines `choose | picked | all` plus `onList` and `untransferable` counts;
  - `blocked` for several with nothing addable.
- `rowOf`, `selectAll`, `clearAll`, `confirmOf` and `applyStack` drive the dialog over a draft set of ids.

A copy can be added when it is transferable and not `onList`. The spec's tile text is a table over these values, so the tests list each case.

The offer picker's `copy-groups.ts` was the existing option. It does not fit. Every function there takes an offer `Selection` and a side room, and handles any-copy and asks. Threading "no room, no any-copy, onList" through it would add flags that only one caller uses.

### Tile: extend `TickTile`; dialog: a new `stack-dialog.tsx`

`TickTile` already draws a card with a check, a disabled state and a `caption` slot. The stack tile passes its lines as the caption, with a count mark in place of the check when several copies are ticked.

The dialog is new: `stack-dialog.tsx`, about 150 lines. It is built on the same `components/ui/dialog` primitives and checkbox row look as `SerialDialog`, and reuses its message keys where the words match: Select all, Clear, Cancel, "Pick {count} copies", "Remove all", "{picked} of {count} picked". `SerialDialog` itself does not fit. It requires `OfferSide`, `PartnerList`, the any-copy stepper, per-row price and ratio, and the 64 limit footer, and it reads `PickerSelectionContext`.

### Ticks keep their shape

`Ticked` stays `Map<key, ValidObjekt>`. For a copy, the key is its `objektId`, and the value is the collection row from `collections` merged with the copy's serial and id, which is the shape `ObjektCard` already draws. So `addObjektsRequest` and Add's count are unchanged.

`TickedTray` groups its entries by `collectionId` and draws one thumbnail with "×N" for a group of more than one. Its untick removes every key of the group. On a want list each key is a slug, so every group is one, and the tray looks as it does today.

### Shared Sort and Hide controls

The `SingleSelect` and `PickerSwitch` pair moves out of `PickerGrid` into `PickerViewControls` in `features/filters/`, beside `PickerFilterBar`. Both sheets render it as the bar's children and add `viewActiveCount` to `extraActive`, so below `sm` the Filters button counts Hide and not Sort. It reads and writes `offerPickerSort` and `offerPickerHideUntransferable`, the owner's choice to share them. The composer passes "Newest received" (`offer_picker_sort_newest`) as the default label.

The composer's empty state reuses `emptyReason` from `picker-view.ts`, with `matchOnly` false. "hide" gives "Nothing transferable to show" with Turn off. "filtered" and "plain" keep today's messages.

## Risks / Trade-offs

- [The grouped read is slower than `ownedBy` for a large holder] → `ownedGroupPage` already serves You give for the same people. Before deploy, time `list.addCandidates` read-only on production for the 8,194-objekt holder, with Newest and Collection No., Hide on and off, and record the numbers in tasks.md.
- ["On this list" is stale if another tab adds while the sheet is open] → `addToList` still skips duplicates, and the toast's skipped count says so. The sheet reads fresh each time it opens.
- [Sharing Sort and Hide surprises someone who wanted different orders in each sheet] → It was the owner's choice. Splitting later is one new settings key.
- [Search loads every page, as in the offer picker] → The same `useLoadAllPages` pattern, with the same cost profile as You give.

## Migration Plan

No data change. The read and the sheet ship in one web image. Rollback is a revert. `objekts.ownedBy` is untouched, so nothing else depends on the new read.
