# Tasks

Every task ends with `bun run check` (lint, typecheck, test) passing at the root and `bun run build` passing for the packages it touches, so the tasks can land one at a time. Nothing here writes to production. The root `.env` is production; local runs use `.env.local`, and any production read uses `PGOPTIONS='-c default_transaction_read_only=on'`. No `git stash`; use a WIP commit. Read `packages/api/docs/lists.md` before task 1 and `packages/api/docs/trade.md` before task 5.

## 1. API: adding takes transferable copies only

- [x] 1.1 Add `packages/api/src/lib/list-transferable.ts` with `keepTransferable` (design Decision 2) and `list-transferable.test.ts` beside it: order kept, count right, empty input, all untransferable.
- [x] 1.2 In `packages/api/src/services/list/entries.ts`: `ownedCopiesOf` and the token lookup in `addEntries` also select `objekts.transferable`. For a bound list, both branches pass held copies through `keepTransferable` before `insertTokens`, and `addEntries` returns `untransferable`. Keep `unowned` for what the profile holds no copy of and `skipped` for duplicates only (Decision 2). In `routers/list-entries.ts`, `addToList` returns `untransferable`.

  Verify: `bun test packages/api/src/lib/list-transferable.test.ts` passes; `bun run check` passes.

## 2. API: copies take transferable copies only

- [x] 2.1 In `packages/api/src/services/list/copy.ts`, `planCopy`'s `tokens` lookup selects `transferable`, and both bound modes pass held copies through `keepTransferable` before `buildCopyRows`. `buildCopyRows` and the preview's shape stay as they are.

  Verify: `packages/api/src/lib/list-copy.test.ts` still passes unchanged; `bun run check` passes.

## 3. API: hidden-serial entries carry `transferable`; Discord leaves them out

- [x] 3.1 In `services/list/entry-view.ts`, the hidden-serial branch of `buildProfileListEntries` adds `transferable: data.objekt.transferable`. In `schemas/list.ts`, extend `listObjektSchema`'s hidden-serial member with `transferable: z.boolean().optional()`, and let `ListObjekt`'s type in `packages/lib/src/types/objekt.ts` carry it (Decision 3). `fetchPartialOwnedListCollections` adds `eq(objekts.transferable, true)` to its bound-list token read (Decision 5).

  Verify: `bun run check` passes; the OpenAPI document for `GET /api/v1/lists/{slug}/entries` shows the optional field (`bun run build` for `apps/web`).

## 4. Web: mark, remove and Discord on the list page

- [x] 4.1 Add `apps/web/src/features/list/untransferable.ts` with `untransferableOf` and `withoutUntransferable`, and `untransferable.test.ts` covering design Decision 10's cases.
- [x] 4.2 `ObjektCard` gains `untransferable?: boolean`, drawn as its `unobtainable` badge is, with `m.offer_flag_not_transferable()`. In `features/list/list-view.tsx`, a bound list's tiles pass it (for a combined tile, only when every copy is untransferable); every viewer sees it. `GenerateDiscordButton` gets `withoutUntransferable(filtered)` on a bound list.
- [x] 4.3 On the owner's bound list, while not comparing, under the filter bar: the line and button of Decision 4, counted over the whole list: `entriesQuery.data` with no artist selected, else the same query with no artist filter, fetched for the owner only. The button opens `RemoveFromListDialog` with those entries; the dialog gains optional `title` and `description` props, its defaults unchanged.

  Verify: `bun test apps/web/src/features/list/untransferable.test.ts` passes; `bun run check` passes.

## 5. Web: pickers, toast and the composer

- [x] 5.1 Add to list: in `add-to-list-preview.tsx`, a copy chip with `transferable` false is disabled, unpressed and named Not transferable when the target is bound; `toSource` in `add-to-list-source.ts` leaves such copies out of `tokenIds`, and the copy count counts them as not picked. The hint under the chips says "{count} not transferable" (`actions_add_to_list_untransferable`) whenever a chip is refused, and drops the untick hint when none can be picked. `toSource` also returns how many copies it dropped this way, and the toast adds them to the server's `untransferable`. `addedToast` in `add-to-list-text.ts` adds the reason with `untransferable` (absent reads as 0).

  Verify: `add-to-list-source.test.ts` and `add-to-list-text.test.ts` gain the cases in Decision 10 and pass.
- [x] 5.2 Composer: `OwnedGrid` passes the badge to `TickTile` for an untransferable copy, and its toggle does nothing for it. In `composer/preview.tsx`, under a have or sale side whose `entries.data` holds untransferable entries, the button of Decision 4 follows the existing note and opens `RemoveFromListDialog` with them. The note itself is unchanged.

  Verify: `bun run check` passes.

## 6. Copy and local proof

- [x] 6.1 Messages in `apps/web/messages/{en,ko,ja}.json`, ko in 합니다체 with confirm titles as "~할까요?", ja ending in 。 exactly where en ends in a full stop and with a full-width ？:

  | Key | en | ko | ja |
  | --- | --- | --- | --- |
  | `actions_add_to_list_untransferable` | {count} not transferable | {count}개는 전송할 수 없습니다 | {count}件は譲渡できません |
  | `list_untransferable_one` | One of these can't be transferred, so it can't be traded. | 이 중 1개는 전송할 수 없어 거래할 수 없습니다. | このうち1件は譲渡できないため、取引できません。 |
  | `list_untransferable_some` | {count} of these can't be transferred, so they can't be traded. | 이 중 {count}개는 전송할 수 없어 거래할 수 없습니다. | このうち{count}件は譲渡できないため、取引できません。 |
  | `list_untransferable_remove` | Remove the ones that can't be transferred | 전송할 수 없는 항목 제거 | 譲渡できないものを削除 |
  | `list_untransferable_remove_title` | Remove what can't be transferred? | 전송할 수 없는 항목을 제거할까요? | 譲渡できないものを削除しますか？ |
  | `list_untransferable_remove_description` | They leave this list and stay in your Cosmo profile. | 이 목록에서만 제거되며 Cosmo 프로필에는 그대로 남습니다. | このリストからのみ削除され、Cosmoプロフィールにはそのまま残ります。 |

  Discord format output, the CSV export and the changelog get no new text.

- [x] 6.2 On the local database (`.env.local`), as `localtest1`. Create each local row only with the owner's approval and restore it afterwards. A local objekt row set to `transferable = false` stands in for a gridded copy.
  - Add a collection with one untransferable copy among three to a bound have list from Add to list, once with the chips and once combined (sent as `collections`): two added, the toast says 1 not transferable.
  - The same from the composer's Add objekts: the tile shows Not transferable and does not tick; a hand-sent `list.addToList` with its token id adds nothing and counts it.
  - Copy as new list and Copy into to the same and another profile: the preview and the result count it as left out.
  - The list page, as owner and signed out: the mark on the tile, on a hidden-serial list too; the combined-duplicates rule; the owner's line counted over the whole list under a member filter; Remove and Cancel; no line for a visitor.
  - Discord format from the list page and from the profile header: the collection is left out only when no listed copy can be transferred.
  - A post-only have side in the composer: the button removes only the untransferable entries.
  - In the browser (browser-use, its own tab by target id; an isolated context for the signed-out pass; sign in only after the page has hydrated), in en, ko and ja: every text above reads as the table says and fits on a phone width.

  Record the results in design.md under "Local proof". `bun run check` passes.

## 7. Deploy and check

- [ ] 7.1 Deploy the web (the owner's step); note the time T. No hot read is rewritten (design Decision 9), so there is no timing gate before it. Then, with the owner's go-ahead, read-only on production a day after T, with a throwaway script under `apps/worker/tmp/` that takes `DATABASE_URL` and `INDEXER_DATABASE_URL` from the root `.env` by name (never printed) and aborts unless `default_transaction_read_only` is `on`: of bound have and sale entries created after T, count those whose token is untransferable and whose last `transferability_update` to `false` is before the entry's `created_at`. Pass: 0. Signed in as the owner's own account (credentials from `.env`, never printed; browser-use rules as in 6.2): a list of the owner's with an untransferable copy shows the mark and the line. Sentry, 24 hours after T: no new issue on `list.addToList`, `list.listEntries`, `list.copy*` or `list.generateDiscordFormat`. Record the results in design.md under "As built". Rollback: revert and redeploy the web.

## 8. Docs

- [x] 8.1 `packages/api/docs/lists.md`, Lists: a bound list takes only copies whose `objekt.transferable` is true, through `keepTransferable`, on every add and copy path; an untransferable entry already there is marked and removed only by its owner. No `AGENTS.md` changes: the root, `apps/web` and `packages/api` ones keep their conventions, traps and workflow; say so in the completion note. `bunx oxfmt --check` passes on the edited docs; `bun run check` passes.
