# Design

## Context

See proposal.md for the motivation and the two spec files for the behaviour. What the code does today:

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
- The count behind Only extras is made on the server, before paging, in one place for both pickers.
- What decides a tile, a count or an empty message is in pure modules with tests.

**Non-Goals:**

- No schema change, no new index, no migration. Nothing here writes.
- No change to `addToList`, `createOffer`, `checkItems` or any other rule about what may be added or sent.
- No change to `objekts.ownedBy`, `compare.heldSlugs`'s answer, or You get's read.

## Product answers

One answer each. Those marked (owner) are product choices the owner can overrule without changing the rest.

- **One copy on each of two linked profiles.** Both are extras, each on its own list's sheet. The count spans every linked profile, and the tile still offers only what the list can take: the copies of its own profile. A profile that isn't the list's own counts and is never offered.
- **A list bound to no profile.** Its sheet offers nothing already, so it shows no switch.
- **What counts towards two (owner).** Everything a linked profile holds now and can transfer: copies on this list, in a post, in an open offer and in an unfinished trade all count until they leave the wallet. It is the one rule a trader can check by looking at their profile. The tile already tells the rest ("1 on this list", "1 can't be offered"). Taking promised copies off would also need trade rows from the main database inside a count that runs in the indexer's. The cost: with two copies, one promised, the other still shows as an extra.
- **Words under the switch.** None. The empty picker explains what an extra is, which is the moment someone needs it.
- **Original and RS (owner).** One of each makes an extra. The site counts copies by collection: Combine draws one tile for both, and so do both pickers ("Choose from 2 serials", RS marked by row).
- **Hide ones I have and versions.** Holding either version hides the collection. Add objekts adds Any, which either version meets. Someone after the RS of an objekt they own turns the switch off.
- **Hide ones I have and copies that can't be transferred.** They count as held: the question is whether the viewer has the objekt, not whether they can trade it.
- **Copies the tile stands for.** Unchanged. A copy that can't be transferred still shows with its mark inside an extra's tile, unless Hide not transferable is on. The two switches work on their own.
- **Select all (owner).** It still takes every copy that can be taken. Only extras chooses collections. Holding one back would mean choosing which serial to keep, and the trader has to do that.
- **Objekts already ticked or picked.** Kept, counted and added, as with Hide not transferable. Ticks live in `Ticked`, picks in the picker's selection, and neither is read from the grid.
- **Hidden serials.** No effect. Both pickers show the person's own copies, always by serial.
- **Sets.** A copy in a set on this list reads "On this list" as today, and counts as held.
- **Near matches, matches and grouped pickers.** The switch narrows the grid and "From your have lists", grouped or not. What the builder adds by itself (matches, near matches, a counter, a fix) does not follow it, since those are the post's wants and not browsing.
- **Remembered (settled by the owner, 2026-12-30).** Hide ones I have: yes, in this browser, starting off, like Hide not transferable. Someone who wants less clutter on a want side wants it each time. Only extras: no. It is off every time a picker opens. Left on from last week, it would hide the one copy the partner wants, and nothing would say so while the picker still shows something else.
- **Empty state.** Only extras wins over every other reason. With any of them it reads "No extras to show" with Turn off, because "Nothing matches these filters" would hide the cause: "Only what they want" starts on at every opening, so the two are nearly always on together, and today's rule for two switches offers no way back. After Turn off the next reason shows. On a want side the browser knows both answers, so "You have all of these" shows only when the switch is what emptied the grid.
- **No linked profile.** Neither switch shows, and a stored Hide ones I have is ignored. There is nothing to count.
- **Want side marks.** A marked tile looks like one on a have side: the card, with "On this list" under it, not tickable. It names no count. To want more copies the owner uses Set count, since a second add would be skipped. Any hand-added version marks it. The match key does not matter here: the add is always Any, and Any fits every key of the collection.
- **Only a rule wants it.** No mark. Adding by hand does something there: the want stays when the rule goes, and it can take a count or a version.
- **Place on a phone.** In the fold behind Filters, below `sm`, as Hide not transferable is. The bar itself gains nothing at 390 or 320 px, and the count on the button says that a switch is on. In the open fold, "Hide not transferable" and "Only extras" take a line each at 320 px.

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

### Step 3: the count goes into `g`, on its own addresses

A condition on the collection, built once in `services/offer/picker/shared.ts` as `isExtra(addresses)`:

```sql
objekt.collection_id IN (
  SELECT x.collection_id FROM objekt x
  WHERE x.owner IN (<all linked addresses>) AND x.transferable
  GROUP BY x.collection_id HAVING count(*) >= 2)
```

- **Not a `HAVING` on `g`.** `g` counts what the picker shows: one profile in the composer, and in You give only the copies that pass List, the wanted version and Hide not transferable. The extras count has to ignore all of those.
- **`ownedGroupPage` gains `groupsWhere`,** applied in `g` and not in the final join, unlike `where`. `g` decides which collections exist, so the running count, the page cut, the cursor and `more` stay right, and the count is made once.
- **`addCandidates`** reads the owner's linked addresses beside the list when `extrasOnly` is set, and passes `groupsWhere`.
- **`mineCandidates`** has the addresses already. It passes `groupsWhere`, and narrows "From your have lists" to the same collections. `objektIds` and `copiesOf` reads ignore the input, as they ignore `sort` and `transferableOnly` (`DEFAULT_VIEW`).
- **The have-list read takes ids.** "From your have lists" is read after the page, so the same subquery there ran the count a second time and took the largest holder's first page over the limit. `mineCandidates` reads the extra collection ids beside the page and passes them to `narrow` as one array; the page itself keeps the subquery.
- **Cursors do not change.** The switch is part of the query key, so changing it starts at the first page.
- **Input.** `extrasOnly: z.boolean().optional()` on `addCandidatesInputSchema` and `pickerNarrowingSchema`. `theirs` ignores it.
- **Indexes.** The inner read finds rows by owner through `idx_objekt_owner_collection_id` and reads the heap for `transferable`, as `g` does with Hide not transferable on.

*Not chosen:* reading the extra collection ids first and passing them as an array, as `fittingWhere` does with unfit copies. It is a round trip on every page and an array of thousands of ids for the people it is slowest for. It stays the fallback if the planner treats the subquery badly. *Not chosen:* leaving collections out in the browser. Pages would come back short, or empty.

### Step 3: the shared view

- `PickerView` gains `onlyExtras`. It is state of the open picker (`AddObjektsBody` for the composer, `MineGrid` for You give, beside its `matchOnly`), not of `useSettings`. `usePickerView` takes it, `false` by default, so You get, a sender with no linked profile and an unbound list pass nothing. `viewInput`, `viewActiveCount` and `emptyReason` then need no case for You get.
- The switch is a `PickerSwitch` after `PickerViewControls`. `PickerGrid` draws You give's bar and counts for its Filters button from its own `usePickerView()`, so `MineGrid` passes it the view and the switch; else the button would not count Only extras.
- `emptyReason` gains `extras`, checked first, always with `turnOff: true`. `narrowedEmpty` and `StackGrid` word it. Turn off sets the picker's own state.
- `useSettings` gains `pickerHideHeld` in step 2, `false`. Step 3 adds no setting. The store's `merge` spreads what was saved over the defaults, so a browser from before gets `false`.

No existing component is replaced and none is added. `PickerSwitch`, `TickTile` and `EmptyState` (title, hint and action) do all of it.

### Specs

- "What Add objekts offers" was over the validator's 500 characters. Its text is shortened and its behaviour kept. Two cross-references went with the cut.
- "Copies already on the list in Add objekts", "Sort in Add objekts" and "Remembered picker view" are not modified: each still says what is true. The want side's mark and how each new switch starts are requirements of their own.

## UI words

The Korean and Japanese are drafts that no native reader has checked. Keys are proposals.

| Key | English | Korean | Japanese |
| --- | --- | --- | --- |
| `trade_composer_add_on_list` (exists) | On this list | 이 목록에 있음 | このリストにあります |
| `trade_composer_add_source_want` (English changes) | Every collection of the artists you've selected. What's already on the list is marked. | unchanged | unchanged |
| `trade_composer_add_hide_held` | Hide ones I have | 보유한 것 숨기기 | 持っているものを隠す |
| `trade_composer_add_all_held` | You have all of these | 모두 보유하고 있습니다 | すべて持っています |
| `offer_picker_only_extras` | Only extras | 중복만 | 重複のみ |
| `offer_picker_none_extra` | No extras to show | 표시할 중복이 없습니다 | 表示できる重複はありません |
| `offer_picker_none_extra_hint` | Collections with two or more transferable copies, over all your linked profiles. | 연결된 모든 프로필을 합쳐 2개 이상 보유한 컬렉션만 표시합니다. 전송할 수 없는 것은 세지 않습니다. | 連携中のすべてのプロフィールを合わせて2枚以上所持しているコレクションだけを表示します。送付できないものは数えません。 |
| `offer_picker_match_off` (exists) | Turn off | 끄기 | オフにする |

The words for extras follow the site's own sort by number of copies (중복, 重複). A native reader should say whether collectors would rather read 여분 or ダブり.

## Cost

Nothing was measured for this plan. What to time is in tasks 2.4 and 3.6, read-only on production, before each of those steps is deployed:

- **`list.addCandidates` and `offer.candidates` (`mine`), first page and a later page, Only extras off and on.** The new work is one more grouping of the person's holdings over all their profiles, on each page.
- **`compare.linkedHeldSlugs`:** its time, the number of slugs and the compressed size.
- **For whom:** the largest holder with one profile (the 2026-12-22 timing used one of 8,194 objekts), the person whose linked profiles hold the most together, the person who holds the most different collections, and an ordinary trader.
- **When to stop:** a first page over 1.5 times its time with the switch off, or a held-slugs read over 1 s or 300 kB compressed. The fallback for the first is the array of ids above.

## Risks / Trade-offs

- [The planner misjudges the subquery for a very large holder] → `EXPLAIN (ANALYZE)` on the biggest holders is part of task 3.6, with the array of ids as the fallback.
- [Hide ones I have, forgotten, hides collections] → The Filters count on a phone, the switch itself on wider screens, and Turn off in the empty state. A grid that is only shorter says nothing more, as with Hide not transferable.
- [Someone reads "Only extras" as "keeps one for me" and ticks both of two copies] → The spec says it never holds a copy back. If this turns up in feedback, a line in the serial dialog is the next step.
- [Holdings lag behind the chain by seconds] → Same as every picker. Nothing is decided on them.
- [`fetchHeldSlugs` also serves Compare and Market] → Same answer for one address. Task 2.1 checks both.

## Deploy

No order matters. The web image holds the API, so each step is one deploy of web. The worker and the indexer change in nothing. While old and new web processes overlap, a new tab may reach an old process: `extrasOnly` is then dropped by the schema and the picker shows everything for that moment, and `linkedHeldSlugs` answers not found, which the sheet shows as its load error with Try again. Rollback is a revert; a stored setting that nothing reads does no harm.

## Other active changes

None in `openspec/changes` modifies a requirement this change modifies, so no archive order is needed. `want-a-version` adds the versions of a want, which the marks rely on. Its code is on `main`; its capability `web-want-versions` is not in `openspec/specs` until it is archived, so the specs here do not point to it.
