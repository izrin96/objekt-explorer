# Design

## Context

See proposal.md for why. What shapes the approach:

- Two places cancel an offer over an objekt. Accepting (`packages/api/src/services/offer/accept.ts`) cancels every other open offer that holds a traded objekt, as `reserved`. The worker (`apps/worker/src/job/trade-verifier/offer-upkeep.ts`) cancels as `token_moved` or `not_transferable`. Both work out the objekt and keep only `offer.cancel_reason`.
- `offer_item.side` gives the owner: `give` is the sender's, `get` the recipient's.
- An any-copy item has no `objekt_id`. Both places match on `objekt_id`, so it never causes a cancel.
- `shownCancelReason` turns `blocked` into null before anything leaves the API, for the card and for notifications.
- **The `counter` id does not work for an ended offer.** `loadOfferPage` needs the `counter` action, which only an open offer has, and `createOffer` compares `counters` with the open offer and refuses `not_open`. The helpers that allow a counter to keep things (`counteredGives`, `counteredAsks`, `openOfferItems` in `picker/shared.ts`) read open offers only.
- A sender may give objekts that are on no list. Only a counter may ask for them back, so without a similar allowance a recipient could rarely fix an offer.

## Goals / Non-Goals

**Goals:**

- Record what ended the offer in the transaction that ends it, so the words never depend on a later read.
- Never name a person on a guess.
- One path for every "can't fix" case, so none of them says something about a block.

**Non-Goals:**

- Working out the objekt for offers that are already cancelled.
- A new offer status, or a stored link from a fix to the offer it fixes.

## Decisions

### 1. A mark on the item: `offer_item.gone`

`gone boolean NOT NULL DEFAULT false`, set in the cancelling transaction. The offer's `cancel_reason` says how it went, the item's `side` says whose it was. The view adds `gone` to each item, as the next index of the positional array `fetchOffers` builds, and only when `shownCancelReason` leaves a reason.

- *A column on `offer`* holds one objekt, and the card marks several.
- *A reason on each item* repeats `cancel_reason`: one cancel has one reason.
- *Reading the trade or the transfers when the card is shown* costs a read per card, and an objekt that goes a day later would look like the cause.

### 2. Accepting marks an objekt only when the giver is the same

After the update that cancels the other offers, one `UPDATE offer_item … FROM offer` marks the items of the returned offers whose objekt is in the accepted offer **and** whose giver gave it there. If the giver differs (the profile was linked to another account in between), nothing is marked and the general words stay.

The serials for the notification come from `shownCopies`, read before the transaction, for the accepted offer's specific objekts.

### 3. The worker names a person only when a transfer shows it

`token_moved` means "the recorded owner is no longer one of the giver's wallets". That is also true when the giver unlinks the profile, and when the receiver passes on an objekt that was sent early. "You sent it to another wallet" would be false in both.

So a moved item is marked only when the indexer has a transfer of it, since the start of the item's window, from one of the giver's linked wallets to a wallet that is neither theirs nor the receiver's. This is one extra read, for moved items only, in the batches `sentToReceivers` uses. An offer with no such item is cancelled with the general words.

`stuckOffers` and the new check for moved items live in `apps/worker/src/lib/offer-sent.ts` as pure functions that return items, not only offer ids. `cancelOffers` updates `offer` first and `offer_item` second, the lock order `applySent` has, and marks only items of the offers its update returned.

### 4. `not_transferable` names its objekt too

It is few offers (9 in 30 days), but it goes through the same function, and leaving it out would need a special case in the card, the notification and the button.

### 5. The notification carries what it names

`offerPayloadSchema` gets an optional `gone`: at most two entries, one per person, the reader's own first, each `{ byYou, collectionSlug, serial, serialEstimated, reprint, more }`. `offerNotes` takes the marked items per offer and builds it for each of the two readers. The entry names the first marked item in the offer's order, as the card does.

- Old rows have no `gone` and read as today.
- An old web strips the unknown key and shows the general reason.
- `listNotifications` loads collections only for `payload.objekts` today; it must add the slugs of `gone`.

The text reuses `notification_offer_cancelled_reason` with the new line as its reason. Two people's lines are joined with " · ".

### 6. The words

One function in `apps/web/src/features/offers/format.ts` makes the lines from the reason, the marked items and the partner's name. The card and the notification both use it.

| | en | ko | ja |
| --- | --- | --- | --- |
| Traded, you | You traded {objekt} | 내 {objekt}이(가) 다른 거래에 사용되었습니다 | あなたの{objekt}が別の取引で使われました |
| Traded, them | {name} traded {objekt} | {name}님의 {objekt}이(가) 다른 거래에 사용되었습니다 | {name}さんの{objekt}が別の取引で使われました |
| Sent, you | You sent {objekt} to another wallet | 내 {objekt}을(를) 다른 지갑으로 보냈습니다 | あなたが{objekt}を別のウォレットに送りました |
| Sent, them | {name} sent {objekt} to another wallet | {name}님이 {objekt}을(를) 다른 지갑으로 보냈습니다 | {name}さんが{objekt}を別のウォレットに送りました |
| Not transferable, you | Your {objekt} can no longer be transferred | 내 {objekt}을(를) 더 이상 전송할 수 없습니다 | あなたの{objekt}が送付できなくなりました |
| Not transferable, them | {name}'s {objekt} can no longer be transferred | {name}님의 {objekt}을(를) 더 이상 전송할 수 없습니다 | {name}さんの{objekt}が送付できなくなりました |
| Several | {objekt} and {count} more | {objekt} 외 {count}개 | {objekt}ほか{count}点 |
| Mark, traded | Traded | 거래됨 | 取引済み |
| Mark, sent | Left the wallet | 지갑에서 나감 | ウォレットから移動 |
| Button | Fix this offer | 이 제안 수정하기 | オファーを修正する |
| Left out | Left out, no longer available: {objekts} | 더 이상 제공할 수 없어 제외했습니다: {objekts} | 提供できなくなったため除外しました：{objekts} |
| Money | The money is the same as before. Check the amount. | 금액은 이전과 같습니다. 금액을 확인해 주세요. | 金額は前回のままです。ご確認ください。 |
| Nothing to get | You get nothing in this offer now. Add a replacement or money. | 지금 이 제안에서 받는 것이 없습니다. 대체할 오브젝트나 금액을 추가해 주세요. | このオファーで受け取るものがなくなりました。代わりのObjektか金額を追加してください。 |
| Can't be fixed | This offer can't be fixed | 이 제안은 수정할 수 없습니다 | このオファーは修正できません |
| Can't be fixed, hint | There is a newer offer in your chat, or it wasn't cancelled over an objekt. | 채팅에 더 새로운 제안이 있거나, 오브젝트 때문에 취소된 제안이 아닙니다. | チャットに新しいオファーがあるか、Objektが理由でキャンセルされたオファーではありません。 |

The mark for `not_transferable` is the existing `offer_flag_not_transferable`. The marks use the tile's `mark` and `dim` (`objekt-tile.tsx`) and the sheet rows of `offer-side-list.tsx`; no new component is needed.

### 7. When the button shows

On the newest offer card, when the shown reason is `reserved`, `token_moved` or `not_transferable`, and the partner's handle is known. The API needs no new action for it: `latest` and `cancelReason` are already in the view. Offers cancelled before this change get it too, while their words stay.

It depends on nothing else. A check for a live block would make the button's absence reveal the block. This follows the existing choice to keep "Make a new offer" on an offer cancelled by a block. A card cancelled by a block has no reason today; it gets no mark and no button, and that says no more than the missing reason does.

### 8. A `fix` id and its own read

The button links to `/trade/@<handle>/offer?conversation=…&fix=<id>`. The loader calls a new read, `offer.fix({ offerId })`, which returns the cancelled offer's view, its collections, the ids that may be kept, the gives the partner asked for, the ids left out, and the sets that are still whole.

- It returns null when the viewer is no party, the offer was not cancelled over an objekt, or the conversation has a newer offer. All show the same empty state, `This offer can't be fixed`.
- It checks every specific objekt live (owner, transferable, not in a trade in progress, or already sent to the other party) and leaves out what can't go. `gone` alone is not enough: another objekt can go after the cancel, and old offers have no marks.
- When the partner is blocked or can't trade it refuses `not_accepting`, as `offerCandidates` does. The loader then starts a plain request to the conversation, so `BuilderRefused` shows the words Make offer shows.

*Letting `counter` accept a cancelled offer* was rejected: `counter` means "end this open offer" in the loader, the send and the builder's texts, and each would need the second meaning.

### 9. Sending: an optional `fixes`

`createOfferInputSchema` gets an optional `fixes: offerId`, refused by the schema together with `counters`. It only grants, and an id that doesn't qualify grants nothing, so the answer to a forged id is that of a plain new offer.

It grants, while the named offer is the conversation's newest and was cancelled over an objekt:

- **Kept:** partner objekts of the cancelled offer that the partner gave in it, gave in an earlier offer of the conversation, or already sent. They go to `placeAsks` as `kept`.
- **Asked:** gives that the partner asked for in it or in an earlier offer of the conversation. They count as `counteredAsks` does.
- **Already sent:** `keptWindowStarts` takes the cancelled offer's items when no offer is open. The insert clears `sent_at` on the old items, as a counter does.

"An earlier offer of the conversation" matters when a counter is fixed by the person who sent it: the partner put the objekt up in the offer before.

Under the conversation lock the send reads again whether the named offer is still the newest. If not, a fix that keeps or carries anything is refused (`not_listed`, `not_owned`), as a counter is when the open offer changed. A fix that needs no grant goes through as a counter or a replacement, so it never hits `offer_one_open`.

`parent_id` stays null: it means "counters". Everything else is a new offer: rate limits, the open offer limit, the note scan, `askAtSend`.

### 10. The builder

`OfferRequest` gets `fix: { id, answers, asked }`. The builder form, the picks and the send hook stay the ones in use.

- `answers` is true when the partner sent the cancelled offer. The post choice then behaves as in a counter: no post until a new ask. When it is false, the start post is the cancelled offer's.
- The title and the button are those of a new offer.
- The note is filled in only when the presser wrote it.
- Whole sets come as set picks. The other asks that came from a set are marked `setGone`, since `resolveGetAsks` would otherwise add the whole set again once for each of them.

### 11. The cases the brief asked about

| Case | What happens |
| --- | --- |
| Nothing left on a side | The page opens with that side empty. A line says so when the presser would get nothing. With both sides empty, Send is disabled, as today. |
| The conversation has a newer offer, open or ended | No button on the old card. The address says the offer can't be fixed. |
| An offer arrives while the page is open | The existing open-offer line shows, and Send counters or replaces that offer. |
| Another objekt went since | Left out when the page opens, and named. Between opening and Send, the existing refusal names it. |
| The partner can't trade, or a block exists | The button stays. The page says "This person isn't accepting messages". |
| The post is closed or gone | The page opens. The rules of a new offer apply, and picks that don't fit say why. |

### 12. Naming a serial shows nothing new

Only an item with an `objekt_id` can end an offer, and both people's cards already show that serial. Any-copy items are never marked or named. The line and the notification use the same shown copy as the card, estimated serials included.

## Risks / Trade-offs

- [The partner's name is twice in a notification about their own objekt] → Accepted. Leaving one out needs a second set of sentences in three languages.
- [A transfer the indexer records late leaves a cancel unnamed] → Accepted: general words, never a wrong name. The share is measured after the deploy.
- [Any move out of the wallet, a spin included, reads as "sent to another wallet"] → True as far as the site can see, and the same for both people.
- [Both people fix at once] → The second send counters the first, or is refused when it keeps something only the cancelled offer allowed.
- [`fixes` widens what can be asked for] → Only for objekts the partner put up in this conversation, only on its newest offer, and the partner must still accept.
- [More work inside the accept transaction] → One update on the items of the offers it cancels, by `offer_id`. The indexer read stays outside.
- [The ko and ja strings are not checked by a native reader] → Listed as follow-up in tasks.md.

## Migration Plan

1. **Migration.** `ALTER TABLE offer_item ADD COLUMN gone boolean DEFAULT false NOT NULL`, after `SELECT set_config('lock_timeout','3s',true)` as `20261224172046_offer_ask` does. A constant default does not rewrite the table. It runs first: the new API and worker both name the column. It also runs on the local copy the dev site uses.
2. **Worker and web, in either order.** A new worker with an old web writes marks and payloads the old web ignores. A new web with an old worker shows the general words for the worker's cancels.
3. **Rollback.** Either image can go back alone: the column has a default and old code never names it. The column stays.

Offers cancelled before both are live keep the general words. There is no backfill.

## After the deploy

- Read-only: the first offers cancelled for each reason have marks on the right side, and their notifications have `gone`.
- Read-only, after a week: the share of `token_moved` cancels with no mark. In the 30 days before, 37 of 800 could not be settled from the transfers; a much higher share means the check in Decision 3 is too strict.
- Read-only, after 30 days: how many cancelled offers were followed by a new offer in the same conversation within a day, and how many of those were accepted, against the 30 days before.
- Sentry: new errors from the accept, the offer upkeep, `offer.fix` and the offer page.
