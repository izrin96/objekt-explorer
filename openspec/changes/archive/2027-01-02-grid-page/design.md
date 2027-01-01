# Design

## Context

See proposal.md for the motivation and `specs/web-grids/spec.md` for the behaviour. What the code does today:

- **The profile already loads every copy.** `ProfileSummary` in the profile's layout route reads `objekts.ownedCopies`, 40,000 copies a page, until the last page, and joins it to the catalogue in the browser (`useOwnedPages`, `features/profile/use-profile-objekts.ts`). Each copy carries its token id, serial, mint time, `transferable` and `reprint`. Progress and Collection share that query's cache.
- **Locks** come from `locksOptions(address)`, which the layout also loads.
- **Promises are not loaded anywhere on the profile.** A trade in progress holds its copies as `trade_leg` rows with `open`, either by `objekt_id` or, for "any copy", by `collection_slug` alone.
- **Grid facts are in two places:** `getCollectionEdition` (`packages/lib/src/collection-edition.ts`), which answers null for idntt, and `GRID_SIZE` in the worker's `reprint-rule.ts`.
- **Add to list** (`features/list/add-to-list-dialog.tsx`) sends collections to `list.addToList`. On a want list, `fitWants` (`packages/api/src/lib/want-count.ts`) either skips what is there or adds one for each repeat. Neither raises a want to a number.

Facts this rests on, measured on production on 2027-01-01, read-only, over the grids locked since 2026-12-07 17:49 UTC:

- **A grid gives one of its edition's two Specials, about evenly:** idntt 301Z 3,841 and 302Z 3,836; tripleS 201Z 2,118 and 202Z 2,069; ARTMS 201Z 629 and 202Z 629; tripleS Atom01 2nd edition 216Z 132 and 217Z 132. Most of the rest had another edition's Special nearest, which fits several grids made together, or none within 2 minutes.
- **Few accounts have several profiles:** 169 of 3,140 have two or more linked.
- The local copy of the catalogue holds 667 grids (498 tripleS, 85 ARTMS, 84 idntt), each with all its numbers online.

## Goals / Non-Goals

**Goals:**

- No second read of owned copies when the tab opens, whatever the holder's size. They are read again only when a trade leg goes while the tab is open.
- Every count is made by pure modules with tests.
- Step 2 ("Draft a post") can start from the same modules: they give, per number, what is needed and what is spare.

**Non-Goals:**

- No schema change, no index, no migration.
- No choice of which serial is the spare. The module returns counts, and step 2 adds the choice.
- No change to what Add to list does anywhere else.

## Decisions

### A profile tab, not a page of its own

The tab sits inside the profile's layout, so the copies, the locks and the catalogue are there already, and moving between tabs costs nothing. A page elsewhere would need its own read and its own choice of profile. *Not chosen:* a part of Progress. Progress answers how much is collected, with one table per member, and 24 members would have to be opened to find what is ready.

The tab list takes the Grids item only when `useProfileAuthed()` is true. The route itself has no guard on the server: every count on it comes from public data, and the one private read is scoped to the caller. For anyone else the view draws an `EmptyState` and sends no request for trades.

### Grid rules in `packages/lib/src/grid.ts`

- `gridSlot(collection)`: the edition (1, 2 or 3) and the number, for a First objekt of tripleS or ARTMS and a Basic one (101 to 108) of idntt, which is edition 1. Null for all else. Online and physical copies give the same slot.
- `GRID_NUMBERS`: the numbers of each edition. Its lengths replace `GRID_SIZE` in the worker's `reprint-rule.ts`, so a grid's size is written once. The worker's behaviour does not change.
- `gridReward(collection)`: the edition an online Special is the reward of. It uses `getCollectionEdition` for tripleS and ARTMS, and 301 and 302 for idntt.

`getCollectionEdition` stays null for idntt: the Edition filter and the objekt view read it, and idntt names no editions.

### Counting in `features/profile/grids/shape-grids.ts`

One pass over the catalogue builds the grids (artist, season, member, edition) and drops any with a number that does not exist. One pass over the owned copies fills them. For each number:

- `usable`: transferable copies whose token id is not promised, less the any-copy promises, never under 0.
- `locked`: those of them the owner locked, at most `usable`.
- `reprints` and `physical`: for the labels.
- `originals`: as `usable`, over copies that `copyVersion` calls original. Any-copy promises are taken off this count in full too. Nobody knows which copy will be sent, so the page never promises a grid without RS that the trade could break. An objekt that can't be a reprint is always an original.

With Leave RS out on, `originals` takes the place of `usable` everywhere. Then, for a plan of P grids:

- **Ready now** is the lowest count over the numbers.
- **Missing** is `P - count`, never under 0.
- **Spare** is `count - max(P, locked)`, never under 0: locked copies fill the grid first.
- **To ask for** is missing less what is on the way, never under 0.

The start of P is ready + 1, so a copy the next grid needs is not called spare. Its top is ready + 20: the lowest number then needs 20, the most a want can hold. The chosen P lives in the open grid's component and is not stored.

Copies that are left out as RS are neither for the grid nor spare. Their number still says how many are RS.

**A spare differs from an extra, on purpose.** Only extras (`web-trade-browse`, What counts as an extra) narrows a picker to collections held twice, over all linked profiles, and the trader then picks a serial and sees what can't be offered. A spare here is a promise that the copy is free to give, so promised and locked copies are out, and only this profile counts, since a grid belongs to one address. The owner chose this on 2027-01-01.

### One small read: `offer.openLegs`

An `authed` procedure with the profile's address as input. It refuses an address that is not linked to the caller, and takes the caller from the session.

- Database: `trade_leg` joined to `trade`, where the leg is `open`, the trade is in progress and the caller is the leg's giver or receiver. `trade_leg_from_user_id_idx` and `trade_leg_to_user_id_idx` serve the two halves, which are two statements side by side, not one `OR`.
- Giving: the token ids, and a count per collection for any-copy legs whose `from_addresses` hold this address.
- Coming: one row per leg whose `to_addresses` hold this address, unless the caller chose another profile for that trade (`receive_a`, `receive_b`, read through the rule of `lib/offer-receive-at.ts`). Each row has the collection's slug and whether the copy is an original, an RS or not known. The marks of named copies come from `fetchObjekts`, by primary key in the indexer. An any-copy leg is not known.
- Shaping is in `lib/offer-open-legs.ts`, pure and tested; the read is in `services/offer/open-legs.ts`.

With several linked profiles and no choice, a promise or an arrival is counted on each profile it could touch. It can only make a count too careful, and 95% of accounts have one profile.

The web asks with `staleTime` 30 s, only for the owner. `invalidateOfferLists` (`features/offers/queries.ts`), which the offer actions and the live channel already call when a trade changes, also refreshes it.

*Not chosen:* marking copies in `objekts.ownedCopies`. It is public, shared by every visitor and read without a session; who trades what must not be in it. *Not chosen:* sending the owned ids up to `reservedIds`: up to 110,000 ids to learn about a handful.

### Raising wants: `topUp` on `list.addToList`

The dialog sends each missing slug as many times as it is needed, as it can today, with `topUp: true` beside `skipDups: true`. `fitWants` gets the flag: after exact versions have turned the Any rows, the k-th repeat of a collection and version is skipped when the list held k or more of them before. Everything else stays: the row lock, `dropCovered`, the limit of 20 over both versions, and Any adding nothing beside an exact version. `skipped` counts a collection once, when it gained nothing.

- It is refused on any list that is not a want list, as prices are on any that is not a sale list.
- A server from before the change drops the unknown key and skips duplicates: it adds one and never too many.

*Not chosen:* `list.setCount`. It sets an exact number, so it would lower a want of 5 to 1, and it only takes collections already on the list. *Not chosen:* reading the list in the browser and sending the difference: two tabs would both add.

### The dialog opens for wants only

`openAddToList` gets an option beside `saleOnly`: `wantOnly`, with the count per slug and the version to start at. The picker then lists want lists only, and with none it offers to create one, with the type set to Want. A line that says wants are raised and never lowered takes the place of Skip duplicates. The preview names the count when it is over 1. `toSource` keeps repeats for it, so `withoutRepeats` is skipped.

The missing number goes in as its online collection, also when only a physical card was ever held. Asking for both would be two wants for one gap.

### The screen

- **Route** `@{$nickname}/grids.tsx`, like `progress.tsx`. Its search schema takes `member`, `season`, `edition` and `open` only, so no other filter on a pasted address, and no `at`, reaches the counts.
- **Filters:** `ProfileToolbar` with the Edition long-tail field. The shared `FilterBar` always offers Class, Collection and On/offline, which make no sense here, so it gets an optional list of facet keys and passes it to the inline controls and the sheet. The default is every key. Leave RS out is an `extra` control beside them, built with `PickerSwitch`.
- **List:** rows in the shape of `MemberList`'s: one button per row, the open part under it, `useOpenRowScroll` to keep the pressed row in place. `MemberList` itself is not reused, since its columns are percent, bar and held. 667 rows are plain buttons, with `content-visibility: auto`, and no virtual list.
- **Open grid:** the numbers as `ObjektCard`s in a grid of 8, 4 on a phone, missing ones faded with a dashed edge and "Needs 1"; then the two Specials, and the stepper (`NumberField` of `components/ui`). Words and marks follow `DESIGN.md`: RS is the existing chip, missing is not red, ready is not green.
- **Objekt view:** `ObjektDrawer` with the copies of one collection. For a number held both ways, its "1 physical" line is a button that opens the physical collection; the card opens the online one.

Order and headings come from the grid's state at its start (ready, then missing for the next), so changing a plan never moves the row someone is looking at.

## UI words

Korean and Japanese are drafts that no native reader has checked. Keys are proposals. Tab and headings are labels; sentences follow the repo's rules for each language.

| Key | English | Korean | Japanese |
| --- | --- | --- | --- |
| `profile_tabs_grids` | Grids | 그리드 | グリッド |
| `grids_ready_heading` | Ready now | 지금 가능 | 今すぐ可能 |
| `grids_rest_heading` | Not ready yet | 아직 부족 | まだ不足 |
| `grids_row_ready` | {count} ready | {count}회 가능 | {count}回可能 |
| `grids_row_next_missing` | Next is missing {count} | 다음까지 {count}개 부족 | 次まであと{count}種 |
| `grids_row_missing` | {count} missing | {count}개 부족 | あと{count}種 |
| `grids_plan` | Grids to plan | 계획할 그리드 수 | 予定するグリッド数 |
| `grids_needs` | Needs {count} | {count}개 필요 | {count}枚必要 |
| `grids_spare` | {count} spare | 여분 {count}개 | 余り{count}枚 |
| `grids_in_trade` | +{count} in a trade | 거래 중 +{count}개 | 取引中+{count}枚 |
| `grids_on_the_way` | {count} on the way | 받을 예정 {count}개 | 受け取り予定{count}枚 |
| `grids_physical` | {count} physical | 피지컬 {count}개 | フィジカル{count}枚 |
| `grids_rs_all` | This needs an RS copy, so the Special will be an RS. | RS가 있어야 완성되므로 Special도 RS가 됩니다. | RSを使わないと完成しないため、SpecialもRSになります。 |
| `grids_rs_some` | {count} can be completed without an RS copy. One RS copy makes the Special an RS. | {count}회는 RS 없이 완성할 수 있습니다. RS가 하나라도 들어가면 Special도 RS가 됩니다. | {count}回はRSなしで完成できます。RSが1枚でも入ると、SpecialもRSになります。 |
| `grids_leave_rs_out` | Leave RS out | RS 제외 | RSを除く |
| `grids_reward` | Gives one of these two, at random | 둘 중 하나를 무작위로 받습니다 | どちらか1枚をランダムで受け取ります |
| `grids_add_missing` | Add missing to want list | 부족한 번호를 희망 목록에 추가 | 不足分を希望リストに追加 |
| `grids_all_on_the_way` | Everything missing is on the way. | 부족한 번호를 모두 받을 예정입니다. | 不足分はすべて受け取り予定です。 |
| `grids_none_usable` | Grids with nothing to use yet: {count} | 사용할 오브젝트가 없는 그리드 {count}개 | 使えるObjektがないグリッド{count}件 |
| `grids_show` | Show | 표시 | 表示 |
| `grids_empty_title` | Nothing to use for a grid yet | 그리드에 사용할 오브젝트가 없습니다 | グリッドに使えるObjektがまだありません |
| `grids_empty_hint` | Copies that can't be sent or are in a trade don't count. | 보낼 수 없거나 거래 중인 오브젝트는 세지 않습니다. | 送付できないものと取引中のものは数えません。 |
| `grids_owner_only` | Only the owner of this profile can see its grids | 이 프로필의 그리드는 소유자만 볼 수 있습니다 | このプロフィールのグリッドは所有者だけが見られます |
| `grids_want_raise_hint` | Raises each want to the number you need. Never lowers one. | 희망 수량을 필요한 만큼 올립니다. 줄이지는 않습니다. | 希望枚数を必要な数まで増やします。減らすことはありません。 |

## Cost

**Owned copies: no new read when the tab opens.** The profile's layout makes this read on every profile page today, whichever tab opens, and the tab takes it from the same cache. For the largest holder, about 110,000 objekts, that is three pages of up to 40,000. The server time of `owned-copies`, from the proxy's log on 2026-12-24 to 26, was 90 ms at the median and about 1.7 s at p95. The one new read: when a trade leg goes while the tab is open, the copies are read once more, since the old ones may still hold a copy that has left. Until that read is in, the tab counts what the old and the new legs give, and shows as coming only what the new ones bring. If it fails, those counts stay beside the message and Retry.

**In the browser:** one pass over the catalogue and one over the copies, as Progress does. For 110,000 copies the limit is 100 ms of script on a desktop for the counting, measured in task 5.1. Changing a plan counts one grid, not all. Turning Leave RS out on or off only chooses the other count, which the same pass made.

**`offer.openLegs`: new, and it does not grow with holdings.** It reads the caller's own legs by user id, then the marks of copies coming to them by primary key. What makes it heavy is trading, not collecting: the largest holder may have no open trade. It is not measured yet. Task 2.3 times it read-only on production, once the owner allows that read, for:

- the person with the most trade legs ever, since the index is by user and `open` is checked after it;
- the person with the most open legs now;
- the largest holder, and an ordinary trader.

The limit is 200 ms of database time and 50 kB. Over it, the fallback is to start from the caller's trades in progress and use `trade_leg_open_idx (trade_id) WHERE open`.

**`list.addToList` with `topUp`:** the same statements as today, for at most 8 collections.

## Risks / Trade-offs

- [The copies can be 5 minutes old (`staleTime`), so a grid made in Cosmo a moment ago still looks ready] → The same holds for Progress and Collection, and a reload asks again. The worst case is a wrong want, which its owner can take off.
- [Opening or coming back to the tab within those 5 minutes, or pressing Retry after a failed trades read, counts older copies with newer legs, so a copy sent a moment ago can count as spare] → It lasts until the copies are read again, which can be longer than 5 minutes if the tab stays open. A leg that goes while the tab is open starts that read.
- [A copy is sent, and the trade is not verified yet: the copy has left, and an any-copy promise still takes another one off] → It lasts until the verifier sees the transfer, and it errs towards fewer spares.
- [A grid that is ready asks for more: the plan starts at one more than can be completed] → The row leads with what is ready, and the plan can be lowered. Starting at 1 would call copies spare that the 2nd grid needs.
- [Five tabs on a phone] → The tabs already scroll sideways with a fade. Checked at 320 px in task 5.5.
- [One in 20 accounts has several profiles, and a number missing here may be on the other one] → Left out on purpose. `compare.linkedHeldSlugs` could say it later.
- [Words for spare in Korean and Japanese (여분, 余り) differ from those for extras (중복, 重複)] → So do the rules. A native reader should check both.

## Migration Plan

One deploy of the web, which serves the API too. The worker needs none: its rule only reads the grid sizes from another file. To roll back, deploy the version before; nothing stored changes shape.

## After the deploy

- The owner opens Grids on their own profile, only looking, and compares one ready grid and one missing number with what Cosmo shows.
- The time of `offer.openLegs` in the proxy's log after a day.
- Whether the largest holders' tab opens without a long freeze, by the browser's own timing if one of them reports it.
