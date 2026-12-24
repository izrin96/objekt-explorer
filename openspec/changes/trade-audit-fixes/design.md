# Design

`api/` is `packages/api/src/`, `web/` is `apps/web/src/`. File references are at `50957f7c`.

## Context

See proposal.md for why. Eight of the ten fixes are in one place each. Two need a shape: the builder's per-post reading (Decision 4) and Post again (Decision 6).

- The server and the picker already read asks through the chosen post. Only the builder reads all of the partner's lists at once.
- `trade.savePost` finds the post it edits among posts **on Trade** (`planPost`, `postsOf`), so Post again saves as a new post and relies on the row planner to hand the old row on. When the old lead was deleted, there is no row left to hand on.
- Production's data is not migrated or corrected by this change.

## Goals / Non-Goals

**Goals:** each screen says what the server already knows, and each fix can be built, reviewed and reverted alone.

**Non-Goals:** no new state for payment, no change to who may cancel, report or rate, no change to any refusal rule on the server except one split code (Decision 8).

## Decisions

### 1. Payment line: words only

`offer_next_pay` changes in three languages. When it shows, and to whom, stays. The line keeps "if you haven't paid yet", because the site has no paid state and the line stays until the trade ends.

It names no order ("pay first", "send first"). Which order is safer for whom is an owner decision that belongs with reporting a cancelled money trade.

### 2. The verified note records its sender

`TradePayload` gains `sender?: "you" | "partner"`, from the reader's side, as `away.byYou` is. It is absent when one settle verified transfers of both, and on rows already stored; both read the neutral text. One optional field covers both cases.

`finishSettle` takes the givers of the transfers verified now, as `senders: string[]` beside `counts`, and `settleNotes` turns them into the field per reader. Its callers:

| Caller | `senders` |
| --- | --- |
| `apps/worker/src/job/trade-verifier/index.ts` | `from_user_id` of the legs in `recordedIds` |
| `api/services/offer/substitute.ts` | the copy's giver |
| `api/services/offer/confirm.ts`, `trade-expiry.ts`, `copy-deadlines.ts` | none: they never write `leg_verified` |

Copies accepted automatically have a note of their own and are not in `senders`. The field is written on `leg_verified` only.

*Rejected:* writing two events, `leg_verified` and `leg_verified_own`. An open tab from before the deploy has no text for a new event.

### 3. Who a top-up starts with

`payerStartOf` (`web/features/offers/builder/money.ts`) drops its `counter` condition: "to" on a Buy post, and whenever `give > 0 && get === 0`. The `counter` argument goes, with its caller's. Everything after the start is unchanged: a picked payer or a typed amount holds.

### 4. The builder reads the chosen post's list

`offer.candidates` (theirs, whole read) gains `perList`, filled by `resolveTheirItems` from entries it has already read. It runs no extra query and shows no loading state, like `salePrices`:

```ts
/** collections on two or more of the partner's askable lists only; absent, `items` is right for every list */
perList?: Record<string /* list slug */, Record<string /* collection slug */, {
  /** copies this list shows by serial, in its order */
  shown: { objektId: string; ratio?: number }[];
  /** this list's any-serial ask, by the rules of `anyCopyItem` over this list's entries alone */
  any: { copies: number; hidden: number; bySerial: boolean; ratio?: number } | null;
}>>;
```

For a collection on one list the whole read stays the source, so it must count as that list does. In a counter it adds the objekts the partner offered, and it counted one from a hidden-serial list as shown by serial, so any serial read one copy too few. `shownOnLists` (`lib/offer-any-item.ts`) leaves those out.

A new pure module `web/features/offers/builder/post-items.ts` has one function, `itemsOnList(items, perList, postSlug)`. For a collection in `perList`, it replaces that collection's items with the chosen list's: each shown copy keeps its flags and takes this list's `listSlug` and `ratio`; the any-serial item is rebuilt from `any`, or left out when null. Every other item passes through. `form.tsx` builds `theirFlags` from its result, so the pick checks, the counts and the ratio chip all follow the post.

Which copy a starting ask becomes is the one thing read by the ask's own list: `resolveGetAsks` gets the items of the list the ask names. Read by the chosen post's list, an ask from "doubles" shown as #12 would turn into any serial when Offer on changes to "spares", which shows #12 too. The copy it becomes is then checked against the chosen post like any other pick.

A pick already made keeps its own `listSlug` in state. The pick that is shown and sent takes the chosen post's `listSlug` and ratio when that post offers it (`pickOnPost`): the ratio chip reads the pick's own ratio, and the server refuses an any-serial ask that names another list than the post. An objekt the partner offered in the countered offer keeps its flags on a post that does not show it (`liveWithOffered`), so a reserved one still says so. `postProblem` therefore asks the live item for the pick's key first, and uses the pick's own `listSlug` only when there is none. A copy that both posts show then stays valid when Offer on changes.

With no post chosen (a partner with no lists), the function returns the items as they are.

A list that hides serials contributes no `shown` ids, so the field tells the sender nothing that asking on that post would not.

*Rejected:* reading `offer.candidates` again with `fromList` on each change of Offer on. It adds a request and a loading state to a choice that is instant today.

`offer-shows-the-ask` reads ratios from the same items and is planned later. It should take them after `itemsOnList`.

### 5. Picking back in a counter

`form.tsx` works out the ids the partner offered from `request.prefill.get`, and marks any `getShown` pick with such an id as `kept`, whatever path it came by. `kept` stops being something only `counterRequest` can set. The server's `placeAsks` decides the same way.

### 6. Post again names its post

**Client.** The composer's search gains `again`, the number of the off-Trade post (`#P-007` is 7), and `ComposerStart` carries it. A number is unique per person (`trade_post_user_number_uniq`), and Your posts already has it. My posts sets it on Post again, not on Continue, which has no number. When the composer was opened from a list page and that list is in an off-Trade post, `again` is that post's number, from `myDraftsOptions`, as `againRow` finds it today.

While `again` is set:

- `dropNow` keeps the starting sides, as it does for `editing`;
- the title and the button stay New post and Post, and Delete post stays in Your posts;
- the resend of the name in `kept-row.ts` (`shownRow`'s `send`, `nameToSend`) goes, because the row survives.

**Server.** `savePostInputSchema` gains `again`, optional; absent is today's behaviour, so an open tab keeps working. The schema refuses `again` and `replaces` together. `savePost` finds the row by the caller's id and that number, whether the post is on Trade or not: another tab may have posted it. With no such row it makes a new post.

`planPost` takes the post being edited as an optional third argument, a `PostGroup` built from the row's own lists, and uses it in place of the one `replaces` finds. The composer builds the same group from the item's sides, so its plan and the server's agree.

The rest of `planPost` and `savePost` then works as for Edit post: sides not picked are `off`, own ones are deleted after the description is copied to the new lead, followed ones are freed, and `writePosts` gives the row its new lead. The `trade_post_list_paired` refusal does not fire for a partner the edit itself drops.

The row planner needs one change. A script over the pure planner checked ten saves of an off-Trade post named this way: Swap to Buy with own and followed sides, a followed Has replaced by a copy, Swap to Sell, Buy to Swap, both sides replaced, another post on Trade, and a post already back on Trade. Each kept its row, with no delete and no insert.

An eleventh save did not: a Buy post becomes a Swap or a Sell that takes swaps, and its new Has or Sale follows a list that already leads another post off Trade. Both rows are off Trade, so the planner kept the lead's row and deleted the one being edited. `planPostRows` now keeps the row of the post being edited whenever its want list joins the new lead. The other post ends and its hides move over, as in every merge of two rows. `trade-post-save.test.ts` holds all eleven.

*Rejected:* naming the post by a list's slug, as `replaces` does. A list can be in two posts, so a slug can name the wrong one.

*Rejected:* letting `replaces` name an off-Trade post. The composer uses `replaces` for its title, its return path and its "nothing changed" check, and all of them would need a second meaning.

### 7. Different copies on closed legs

`trade-view.ts` returns a leg's held copies whether the leg is open or not, with `acceptBy` only on an open one. `heldCopyWhere` already leaves out copies that verified a leg.

Readers that act on a pending copy already check that the leg is waiting or that the trade is in progress (`next-step.ts`, `trade-clock.ts`, `trade-exchange.tsx`, `selected-objekt.tsx`), and `legChip` tests verified and closed first. Tests pin this, since closed legs carried no copies before.

One visible side effect is right by the existing Timeline requirement: a declined copy stays in the Timeline after the correct objekt verifies the leg. Today it vanishes at that moment.

The summary line picks one of three texts from `progress.verified` and the count of copies; the failed text picks by `progress.verified === 0`.

### 8. No linked profile

- `useStartGate` takes what the action was: `"message"` (the default) or `"offer"`. It picks the text and opens `/link/connect?from=<current page>` instead of `/account/profiles`, which had only a button to that page.
- `/link/connect` validates `from` with `isSafeRedirect`, as `/trade/new` does. Success shows Go back first when `from` is set.
- `accept.ts` refuses with the new code `partner_no_address` when the other side has no profile, and keeps `no_address` for the reader. A tab from before the deploy shows its general accept error for the new code.
- `offerRefusalText` gives `no_address` a text of its own for sending and for accepting. Chat keeps its text.

### 9. For you under a narrowed selection

`browse-empty.tsx` gets `narrowed`: `scopeNarrowed` on For you, with no `person` and no `slug` in the search, since those reads ignore the selection (`browse-search.ts`). It replaces the hint in the Any and Mutual cases. Titles and buttons stay. The empty-lists text goes first.

The page does not say that matches exist elsewhere, because it did not look.

### 10. Texts

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `offer_next_pay` (changed) | If you haven't paid yet, agree with {name} when to pay {amount}. You pay outside the site, and we can't see payments. | 아직 지불하지 않았다면 {name}님과 {amount}을(를) 언제 지불할지 정해 주세요. 지불은 사이트 밖에서 하며, 결제는 확인할 수 없습니다. | まだ支払っていない場合は、{amount}をいつ支払うか{name}さんと決めてください。支払いはサイトの外で行い、支払いは確認できません。 |
| `notification_trade_leg_verified_yours` | Your transfer to {partner} is verified | {partner}님에게 보낸 전송이 확인되었습니다 | {partner}さんへの送付を確認しました |
| `notification_trade_leg_verified_either` | A transfer in your trade with {partner} is verified | {partner}님과의 거래에서 전송이 확인되었습니다 | {partner}さんとの取引の送付を確認しました |
| `offer_exchange_copy_sent` | Only a different copy was sent | 다른 사본만 전송되었습니다 | 別のコピーだけが送られました |
| `offer_exchange_copies_sent` | Only different copies were sent | 다른 사본들만 전송되었습니다 | 別のコピーだけが送られました |
| `offer_trade_failed_copy_desc` | An objekt went to someone else after a different copy was sent. You can report a problem. | 다른 사본이 전송된 후 오브젝트가 다른 사람에게 갔습니다. 문제를 신고할 수 있습니다. | 別のコピーが送られた後、Objektが別の人に渡りました。問題を報告できます。 |
| `trade_browse_scope_checked_hint` | Only your selected artists are checked here. To check the rest, change Artists in your avatar menu. | 선택한 아티스트만 확인했습니다. 나머지도 확인하려면 아바타 메뉴의 '아티스트'에서 변경하세요. | 選択中のアーティストだけを確認しています。ほかも確認するには、アバターメニューの「アーティスト」から変更できます。 |
| `offer_no_profile` | Link a Cosmo profile to make offers | 제안을 보내려면 Cosmo 프로필을 연결하세요 | オファーを送るにはCosmoプロフィールを連携してください |
| `offer_accept_no_profile` | Link a Cosmo profile to accept offers | 제안을 수락하려면 Cosmo 프로필을 연결하세요 | オファーを承諾するにはCosmoプロフィールを連携してください |
| `offer_accept_partner_no_profile` | The other person has no linked Cosmo profile anymore, so this offer can't be accepted | 상대방에게 연결된 Cosmo 프로필이 더 이상 없어 이 제안을 수락할 수 없습니다 | 相手に連携中のCosmoプロフィールがないため、このオファーは承諾できません |
| `trade_browse_help_wtt_matches` (changed) | Want lists open to swaps, have lists, and sale lists open to swaps | 교환을 받는 희망 목록, 보유 목록, 그리고 교환도 받는 판매 목록 | 交換を受け付けている希望リスト、所持リスト、交換も受け付ける販売リスト |
| `trade_browse_help_wtb_matches` (changed) | Sale lists | 판매 목록 | 販売リスト |

Go back uses the existing `chat_back_previous`. The word for a different copy must match the one the trade page uses in each language (`offer_side_different`); that word wins over this table.

## Risks / Trade-offs

- [A hidden-serial list's copies leak through `perList`] → `shown` is filled only from lists that show serials, and a test covers a copy on one hidden and one shown list.
- [`perList` grows the response for a trader with many copies on two lists; production has at most 217 such owners] → only collections on two or more lists are in it. Task 4.4 measures the largest on production, read-only.
- [Post again writes the wrong post] → the row is found by the caller's id and the post's number, under the same lock as every row writer, and tests pin the ten saves.
- [The verified note and the web deploy at different times] → both orders read correctly: old web ignores the field, and new web reads old rows with neutral words.

## Migration Plan

No migration. Task group 1 can ship alone. The other groups are independent of each other, except that the worker must be redeployed for group 2. To roll back, redeploy the previous images: the extra payload field and the extra input field are ignored.
