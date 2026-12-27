# Design

## Context

See proposal.md for why. What shapes the approach:

- `noPriceNamed` (`features/offers/card-price.ts`) decides the card's line. It checks that the viewer didn't send the offer, holds no money, gives something and gets nothing, on a sale list of theirs.
- `OfferView.post.tags` already carries the post's tags as they are now, and is empty once the post is off Trade. An older server leaves it out.
- The offer page has the same tags on `heldPost` (`builder/form.tsx`), including for a partner whose only post is a Buy post, where Offer on is a line and `onBuyPost` is false.
- `mayLeaveEmpty` (`builder/post-choice.ts`) already uses WTB to say "Leave it empty to sell or give." It answers true when there are no tags, so it can't decide the new lines.
- "Buy post" on the offer page means any want list that leads its own post, even one open to swaps only.

## Goals / Non-Goals

**Goals:** one rule for "this post pays", the WTB tag, on the page and the card.

**Non-Goals:** a new field on the API; any change to `sendGate`, which decides what can be sent.

## Decisions

### 1. WTB decides, not the kind of post

The seller's line and the card's line show on a post tagged WTB. A swaps-only want post is left out without a special case, and a Swap or Sell post that would also pay is covered, where the same silence exists.

*Alternative:* only a want list that leads its post. The card would have to look the list up among the viewer's own and read the tag as well, and a seller on a post tagged WTT and WTB would still get no word.

The count of 195 is of want posts alone; the offers on the other WTB posts were not counted.

### 2. The seller's line sits next to Send, and goes when there is a note

It sits in the block that holds Send, above the expiry. On a phone that block is a bar fixed to the bottom of the screen. The line was first built under the note, and the browser look at 390 × 844 found it 125 px below the screen while Send was in reach: a seller could send without ever seeing it. On a desktop it stands below the note, so it can't move the field. On a phone the first letter takes the line out of the bar and would make the page shorter, which at the page's end moves the field down by the line's height; an invisible copy at the end of the form keeps that height while a note is what hides the line. The bar grows by the line's two rows, so the page's scroll padding on a phone grows with it, and a field that takes focus stays clear of the bar. A note may hold the price, or may not: the site can't tell, so any note removes the line, and the buyer's card then says to check it.

It is not `gate.hint`. That line says what stops Send or when the offer expires, and the expiry must stay. Send's `aria-describedby` names the new line, as it does the open offer's.

A pure `sellerNamesNoPrice` in `builder/draft.ts` takes the picks, the top-up, the note and the tags, so it is tested without the form. `buying` needs no check: it means You give is empty.

### 3. The card's rule grows a second case

`noPriceNamed` returns true for today's sale case, or when the viewer gets objekts, gives none, the offer holds no money and `post.tags` includes `wtb`. The post an offer is on is always the recipient's, so the tag speaks about the viewer. Without tags (off Trade, or an older server) the line doesn't show: whether they would pay is no longer known.

### 4. Two lines for a Buy post under You get

`offer_rule_buy_post` stays for a want post with no WTB tag, or with no tags read yet. A new string covers the one that pays.

Neither shows when the partner's only post is a Buy post: there is no other post to change to, so You get keeps "{name} has nothing on Trade to ask for. You can still offer objekts or a top-up."

### 5. Words

| Where | en | ko | ja |
| --- | --- | --- | --- |
| Under You get, WTB | {post} is a Buy post: they want objekts and can pay. You can't ask for their objekts here. To do that, change Offer on. | {post} 게시물은 구매 게시물입니다. 상대방은 오브젝트를 찾고 있으며 돈을 낼 수 있습니다. 여기서는 상대방의 오브젝트를 요청할 수 없습니다. 요청하려면 제안할 게시물을 바꾸세요. | 投稿「{post}」は購入の投稿です。相手はオブジェクトを探していて、お金を払えます。ここでは相手のオブジェクトを求められません。求めるには、オファーする投稿を変更してください。 |
| Above Send | No price named. Add a top-up, or write the price in the note. | 제시된 가격이 없습니다. 금액을 추가하거나 메모에 가격을 적어 주세요. | 価格の提示はありません。お金の上乗せを追加するか、メモに価格を書いてください。 |

The card reuses `offer_card_no_price` and `offer_card_no_price_note`.

## Risks / Trade-offs

- **Someone who gives for free reads that no price was named.** → It is true and blocks nothing. The buyer reads it too, and can ask.
- **A note that says nothing about price removes the seller's line.** → The buyer's card still says that no price was named.
- **The buyer edits the post after the offer.** → The card follows the post's tags as they are now, as its other lines do.

## Migration Plan

Web only, no migration, no worker. To roll back, deploy the previous image.
