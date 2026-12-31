# Design

## Context

See proposal.md for the motivation and the spec file for the behaviour. Step 3, Only extras, moved to `offer-builder-rework` on 2027-01-01. What the code does today:

- **Want side.** `CollectionGrid` (`apps/web/src/features/trade/composer/add-objekts-grids.tsx`) reads every collection of the selected artists with `collectionOptions` (`features/objekt/queries.ts`) and filters in the browser with `filterObjekts`. Nothing is paged. It does not know the list or the viewer's holdings.
- **Have and sale side.** `StackGrid`, in the same file, pages through `list.addCandidates` (`packages/api/src/services/list/add-candidates.ts`), which reads the list's one bound profile.
- **You give.** `MineGrid` (`features/offers/offer-picker-grids.tsx`) pages through `offer.candidates` with side `mine`, which is `mineCandidates` (`packages/api/src/services/offer/picker/mine.ts`) over all linked profiles.
- **Both page through `ownedGroupPage`** (`services/offer/picker/shared.ts`). Its first CTE, `g`, groups what the addresses hold by collection. The running count that cuts pages is built on `g`. Whatever is left out has to be left out in `g` or pages come back short.
- **The shared view.** `PickerViewControls` draws Sort and Hide not transferable for You give, You get and the composer. `usePickerView`, `viewInput`, `viewActiveCount` and `emptyReason` (`features/offers/use-picker-view.ts`, `picker-view.ts`) read the two values from `useSettings`.

Two facts that shaped the choices:

- `addToList` on a want list compares hand-added rows only (`rule_id IS NULL`), and an Any add is skipped when any version is there (`isWanted`, `packages/api/src/lib/want-count.ts`). So the mark follows that same test.
- The English line above the want grid says that what is on the list "is skipped". The Korean and Japanese lines already say it "is marked", which becomes true with step 1.

## Goals / Non-Goals

**Goals:**

- Each step ships alone and is useful alone.
- What decides a tile, a count or an empty message is in pure modules with tests.

**Non-Goals:**

- No schema change, no new index, no migration. Nothing here writes.
- No change to `addToList` or any other rule about what may be added.
- No change to `objekts.ownedBy`, `compare.heldSlugs`'s answer, or You get's read.

## Product answers

One answer each.

- **Hide ones I have and versions.** Holding either version hides the collection. Add objekts adds Any, which either version meets. Someone after the RS of an objekt they own turns the switch off.
- **Hide ones I have and copies that can't be transferred.** They count as held: the question is whether the viewer has the objekt, not whether they can trade it.
- **Objekts already ticked.** Kept, counted and added, as with Hide not transferable. Ticks live in `Ticked` and are not read from the grid.
- **Remembered (settled by the owner, 2026-12-30).** Hide ones I have: yes, in this browser, starting off, like Hide not transferable. Someone who wants less clutter on a want side wants it each time.
- **Empty state.** The browser knows both answers, so "You have all of these" shows only when the switch is what emptied the grid.
- **No linked profile.** The switch does not show, and a stored Hide ones I have is ignored. There is nothing to count.
- **Want side marks.** A marked tile looks like one on a have side: the card, with "On this list" under it, not tickable. It names no count. To want more copies the owner uses Set count, since a second add would be skipped. Any hand-added version marks it. The match key does not matter here: the add is always Any, and Any fits every key of the collection.
- **Only a rule wants it.** No mark. Adding by hand does something there: the want stays when the rule goes, and it can take a count or a version.
- **Place on a phone.** In the fold behind Filters, below `sm`, as Hide not transferable is. The bar itself gains nothing at 390 or 320 px, and the count on the button says that a switch is on.

## Decisions

### Step 1: marks come from the list's own entries, in the browser

`CollectionGrid` takes the list's slug and reads `listEntriesOptions(slug, [])`, which the side's preview has already loaded and which holds hand-added entries only. Its slugs are the marked set. The grid shows its skeleton until both reads are in. If the entries fail to load, it draws without marks: the add still skips.

A marked tile is `TickTile` with `disabled`, the "On this list" caption that `StackTile` uses (`BlockText`), and a label from `labelOf`. `ticked` still reads the ticks, so a tile ticked before a refetch marked it keeps its check, and the tray unticks it.

*Not chosen:* a server read of marks, as `addCandidates` does. The entries are already in the browser.

### Step 2: one read of what the caller holds, on all linked profiles

`compare.linkedHeldSlugs`, an `authed` procedure with no input beside `compare.heldSlugs` (`packages/api/src/routers/compare.ts`):

- It takes the caller's addresses from `linkedAddresses` (`services/offer/core.ts`) and never from the client.
- `fetchHeldSlugs` (`services/compare.ts`) takes a list of addresses instead of one. Its `EXISTS` becomes `owner IN (…)`. The two callers of today pass one address.
- It answers `{ slugs }`. With no linked address it answers an empty list without a query.
- `idx_objekt_owner_collection_id` (owner, collection_id) holds all it reads of `objekt`.

The rows go through a new pure module, `composer/want-rows.ts`: `wantRows(rows, held)` leaves out the held ones and says `allHeld` when that emptied a non-empty input. The marks of step 1 are drawn on what is left.

The web asks only while the switch is on, on a want side, with `staleTime` 30 s. Filtering is the browser's, since the whole catalogue is there.

*Not chosen:* one `compare.heldSlugs` call for each profile. It works with no server change, but it is a request a profile, a half-loaded state to handle, and addresses taken from a cached session. *Not chosen:* `heldSlugs(addresses, slugs)` of the rules (`services/list/rules/expand.ts`), which needs every catalogue slug sent up.

`useSettings` gains `pickerHideHeld`, `false`. The store's `merge` spreads what was saved over the defaults, so a browser from before gets `false`. No existing component is replaced and none is added: `PickerSwitch`, `TickTile` and `EmptyState` do all of it.

### Specs

- "What Add objekts offers" was over the validator's 500 characters. Its text is shortened and its behaviour kept. Two cross-references went with the cut.
- "Copies already on the list in Add objekts" is not modified: it still says what is true. The want side's mark and how the new switch starts are requirements of their own.

## UI words

The Korean and Japanese are drafts that no native reader has checked. Keys are proposals.

| Key | English | Korean | Japanese |
| --- | --- | --- | --- |
| `trade_composer_add_on_list` (exists) | On this list | 이 목록에 있음 | このリストにあります |
| `trade_composer_add_source_want` (English changes) | Every collection of the artists you've selected. What's already on the list is marked. | unchanged | unchanged |
| `trade_composer_add_hide_held` | Hide ones I have | 보유한 것 숨기기 | 持っているものを隠す |
| `trade_composer_add_all_held` | You have all of these | 모두 보유하고 있습니다 | すべて持っています |
| `offer_picker_match_off` (exists) | Turn off | 끄기 | オフにする |

## Cost

Nothing was measured for this plan. What to time is in task 2.4, read-only on production, before that step is deployed:

- **`compare.linkedHeldSlugs`:** its time, the number of slugs and the compressed size.
- **For whom:** the largest holder with one profile (the 2026-12-22 timing used one of 8,194 objekts), the person whose linked profiles hold the most together, the person who holds the most different collections, and an ordinary trader.
- **When to stop:** a held-slugs read over 1 s or 300 kB compressed.

## Risks / Trade-offs

- [Hide ones I have, forgotten, hides collections] → The Filters count on a phone, the switch itself on wider screens, and Turn off in the empty state. A grid that is only shorter says nothing more, as with Hide not transferable.
- [Holdings lag behind the chain by seconds] → Same as every picker. Nothing is decided on them.
- [`fetchHeldSlugs` also serves Compare and Market] → Same answer for one address. Task 2.1 checks both.

## Deploy

No order matters. The web image holds the API, so each step is one deploy of web. The worker and the indexer change in nothing. While old and new web processes overlap, a new tab may reach an old process: `linkedHeldSlugs` then answers not found, which the sheet shows as its load error with Try again. Rollback is a revert; a stored setting that nothing reads does no harm.

## Other active changes

None in `openspec/changes` modifies a requirement this change modifies, so no archive order is needed. `offer-builder-rework` holds what was step 3. `want-a-version` adds the versions of a want, which the marks rely on. Its code is on `main`; its capability `web-want-versions` is not in `openspec/specs` until it is archived, so the specs here do not point to it.
