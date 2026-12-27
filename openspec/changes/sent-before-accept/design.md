# Design

## Context

`offer_item.sent_at` holds the time an objekt moved from its giver to the other party while the offer was open. The worker's offer upkeep writes and clears it, on open offers only, and the API already returns it for every offer. The card shows it only while the offer is open (`offer-side-list.tsx`).

Three places decide from when a transfer counts, each from the offer's own `created_at`: the check on accept (`sentEarly` in `services/offer/items.ts`), the upkeep (`earlySend` through `HeldItem.since`), and the trade's transfer match (`window_start` in `loadOpenLegs`). Creating an offer or a counter looks for no such transfer, which is why a counter is refused.

`countered` and `withdrawn` also end an offer that another one takes over from.

## Goals / Non-Goals

**Goals:** one rule for when an item's window opens, used by the check, the upkeep and the trade; one rule for when the ended card speaks.

**Non-Goals:** a new column, or a link from an item to the one it came from.

## Decisions

- **An item's window opens at its `sent_at` when it has one, else at its offer's `created_at`.** A carried item is stored with the time of its transfer, so every reader finds that transfer without walking the chain of counters. Using the first offer's `created_at` for the whole chain was rejected: an objekt added in a later counter would then count as sent although it moved before anyone offered it.
  - Upkeep: `since` becomes `coalesce(i.sent_at, o.created_at)`.
  - Accept: `sent.since` becomes per item.
  - Trade: `window_start` becomes the earlier of `o.created_at` and the `sent_at` of the offer's item naming that objekt. An any-copy leg has none and keeps its own window.
- **Create checks what the open offer holds.** `createOffer` reads the conversation's open offer's specific items with giver, `sent_at` and the offer's `created_at`. A specific item of the new offer with the same objekt and the same giver gets that window, and `checkItems` receives it the way accept passes it. `sentEarly` returns the transfer's time with each objekt, and the insert stores it. This finds a transfer the worker has not marked yet, too.
- **The takeover is checked again inside the transaction.** A counter already refuses when the open offer changed. For a replacement, any item that passed only because of its window needs the open offer read before to be the one being replaced; otherwise it is refused as `not_owned`.
- **A sent objekt is still checked against its collection.** The client names both, and a leg verifies by the objekt alone, so an objekt of another collection than its item names never counts as sent.
- **The mark moves.** In the same transaction, every item of the older offer that the new one keeps loses `sent_at`, also one whose mark is stale or came after the check. The upkeep locks the offers before it writes marks, so it can't mark an item of an offer that has just been taken over. Marks left on an ended offer are then exactly the objekts nothing took over, so the card needs one rule: ended, no trade, and a marked item. Leaving both marked was rejected: a countered card would send people to chat about an objekt the next offer still holds.
- **Upkeep skips delivered objekts when it looks for ones that can't be transferred.** The filter for `stuckSet` drops an item for which `earlySend` finds a transfer. Accept already treats such an item as fine.
- **The dialog is the card's existing `AlertDialog` pattern**, beside the one for a lopsided accept. Confirming closes it and calls today's `hold`, so the 5 seconds and Undo stay as they are. On confirm focus goes to Undo, otherwise back to the button.
- **Texts come from one pure module**, `offers/sent.ts`, which already has `allSent`. `endWarning(...)` gives the dialog's title and body, `endedLine(...)` the card's line. Which text applies is decided there and tested; the components only draw it.
- **No change to the offer builder.** A kept objekt that has moved carries no flag there, so it doesn't block Send today; only the server refuses it.

Strings. `{objekt}` is the card's own label, such as "SeoAh 203Z #722".

| Key | en | ko | ja |
|---|---|---|---|
| `offer_sent_title_one` | {objekt} was already sent | {objekt}이(가) 이미 전송되었습니다 | {objekt}は送付済みです |
| `offer_sent_title_many` | {count} objekts were already sent | 오브젝트 {count}개가 이미 전송되었습니다 | {count}個のObjektが送付済みです |
| `offer_sent_them_decline` | {name} sent it to you. Declining doesn't send it back: settle any return in chat. | {name}님이 보냈습니다. 거절해도 자동으로 반환되지 않으므로, 반환은 채팅에서 정하세요. | {name}さんが送りました。断っても自動では返却されません。返却はチャットで相談してください。 |
| `offer_sent_them_withdraw` | {name} sent it to you. Withdrawing doesn't send it back: settle any return in chat. | {name}님이 보냈습니다. 철회해도 자동으로 반환되지 않으므로, 반환은 채팅에서 정하세요. | {name}さんが送りました。取り下げても自動では返却されません。返却はチャットで相談してください。 |
| `offer_sent_you_decline` | You sent it to {name}. Declining doesn't bring it back: settle any return in chat. | {name}님에게 보냈습니다. 거절해도 자동으로 돌아오지 않으므로, 반환은 채팅에서 정하세요. | {name}さんに送りました。断っても自動では戻りません。返却はチャットで相談してください。 |
| `offer_sent_you_withdraw` | You sent it to {name}. Withdrawing doesn't bring it back: settle any return in chat. | {name}님에게 보냈습니다. 철회해도 자동으로 돌아오지 않으므로, 반환은 채팅에서 정하세요. | {name}さんに送りました。取り下げても自動では戻りません。返却はチャットで相談してください。 |
| `offer_sent_them_many_decline` | {name} sent them to you. Declining doesn't send them back: settle any return in chat. | as for one | as for one |
| `offer_sent_them_many_withdraw` | {name} sent them to you. Withdrawing doesn't send them back: settle any return in chat. | as for one | as for one |
| `offer_sent_you_many_decline` | You sent them to {name}. Declining doesn't bring them back: settle any return in chat. | as for one | as for one |
| `offer_sent_you_many_withdraw` | You sent them to {name}. Withdrawing doesn't bring them back: settle any return in chat. | as for one | as for one |
| `offer_sent_both_decline` | You sent {yours} and {name} sent {theirs}. Declining doesn't return them: settle any return in chat. | 내가 {yours}개, {name}님이 {theirs}개를 보냈습니다. 거절해도 자동으로 반환되지 않으므로, 반환은 채팅에서 정하세요. | あなたが{yours}個、{name}さんが{theirs}個送りました。断っても自動では返却されません。返却はチャットで相談してください。 |
| `offer_sent_both_withdraw` | You sent {yours} and {name} sent {theirs}. Withdrawing doesn't return them: settle any return in chat. | 내가 {yours}개, {name}님이 {theirs}개를 보냈습니다. 철회해도 자동으로 반환되지 않으므로, 반환은 채팅에서 정하세요. | あなたが{yours}個、{name}さんが{theirs}個送りました。取り下げても自動では返却されません。返却はチャットで相談してください。 |
| `offer_sent_keep` | Keep offer | 제안 유지 | オファーを残す |
| `offer_sent_decline_anyway` | Decline anyway | 그래도 거절 | それでも断る |
| `offer_sent_withdraw_anyway` | Withdraw anyway | 그래도 철회 | それでも取り下げる |
| `offer_sent_ended_one` | {objekt} was sent before this offer ended. It isn't returned automatically: settle any return in chat. | 이 제안이 끝나기 전에 {objekt}이(가) 전송되었습니다. 자동으로 돌아오지 않으므로, 반환은 채팅에서 정하세요. | このオファーが終わる前に{objekt}が送付されました。自動では返却されません。返却はチャットで相談してください。 |
| `offer_sent_ended_many` | {count} objekts were sent before this offer ended. They aren't returned automatically: settle any return in chat. | 이 제안이 끝나기 전에 오브젝트 {count}개가 전송되었습니다. 자동으로 돌아오지 않으므로, 반환은 채팅에서 정하세요. | このオファーが終わる前に{count}個のObjektが送付されました。自動では返却されません。返却はチャットで相談してください。 |

## Risks / Trade-offs

- [A counter sent after the transfer but before the indexer recorded it: the counter stores no mark, and the upkeep cancels it once the older transfer shows up] → as before this change; left for the backlog, since a wider window could let a trade count an older transfer.
- [The web is deployed first: the old upkeep reads a carried item from the new offer's `created_at`, finds no transfer, and cancels the counter] → deploy the worker first. The new worker with the old web changes nothing but the objekts that can't be transferred.
- [An objekt sent less than about 3 minutes before Decline carries no mark, so there is no dialog and no line] → accepted. Reading the chain on every press would slow the common case.
- [The line stays after a return, since ended offers are not watched] → it says what had happened by the end, and "any return" stays true.
- [Older ended offers get the mark and the line at once, about 80 on production] → intended: it is true for them as well.
- [A countered card is collapsed, so its line shows only when opened] → accepted; the person who left the objekt out saw its mark while countering.
- [Accept on an objekt its receiver has already used] → the leg verifies from the transfer, as it does today for one that can still be transferred.

## Migration Plan

Worker, then web. No data change. To roll back, redeploy the old web first, then the old worker; a counter that carried an objekt and is still open would be cancelled by the old worker as "an objekt in it left its wallet".
