# Offers and the trade page

## Trade page

A new trade state starts in the pure modules (`next-step.ts`, `exchange.ts`, `trade-clock.ts`, beside their tests), then `next-step-banner.tsx` maps it to copy worded in `next-step-text.ts`. The phone bar reads the same `primary`. The site keeps no paid state, so the payer's line stays on both turn states after the money was sent. My trades' Needs you, its chips and the Inbox go by one rule: `dealFor` and `needsYou` (`packages/api/src/schemas/chat-deal.ts`), worded by `features/offers/deal-text.ts`. The exchange draws both sides unvirtualised at every width, up to twice `OFFER_SIDE_LIMIT` tiles, as do the builder's sides: virtualise them before the limit rises.

Send to names `partner.receiveAt` alone when the partner chose a receiving profile, else their default profile and each profile in `also`. The choice narrows Send to and never verification. A transfer to any of the partner's linked profiles still verifies the leg. Receive at shows only what `TradeView.receiveAt.options` offers, and `receive-at.ts` (tested) picks the profile it starts on.

## Cancelled offers

`cancelledLines` (`format.ts`, tested) says why a cancelled offer ended: a line for each person with an item marked `gone`, else the general reason. The notification words its payload's `gone` through the same lines, so the bell and the card agree. `goneMark` is the mark on those tiles and in the side's sheet.

Fix this offer shows by `canFixCard`, from the reason the card already shows and `latest` alone: a check for a block would make the missing button reveal it. It opens the offer page with `fix` in the address, and `fixRequest` (`fix-request.ts`, tested) turns the `offer.fix` read into the builder's start.

## Held offer actions

When an objekt was already sent, Decline and Withdraw ask first (`endWarning` in `sent.ts`, tested), in the browser alone. Then they wait `HOLD_MS` in `stores/offer-holds.ts`, so the hold outlives the card. The lopsided-offer confirmation (`lopsided.ts`) is the browser's alone: the server accepts either way.

## Offer builder

Make offer and Counter are the page `routes/(container)/trade/@{$handle}/offer.tsx`, reached only through `offerLink` (`features/offers/offer-link.ts`). Make offer links take `preload={false}`: each preload spends the feed's rate limit.

Layout lives in `builder/layout.tsx`. You get comes before You give everywhere a person sees both: the builder, the offer card, the trade page and the one-line summaries. The matches line is one `role="status"` node mounted from the first frame to the leaving, so a screen reader hears every change in one place. A side's one add spot is its dashed box or its plus tile, two elements: look up `data-add-spot` at the moment focus goes there. On a purchase below `md`, `Pay` renders between the sides and remounts at that width, so what is typed lives in the form. Post choice and give rules: `builder/post-choice.ts` (tested) and the `web-trade-offers` spec.

What the builder shows or checks for an ask comes from the chosen post's list: read the partner's items through `itemsOnList` (`builder/post-items.ts`), never from the whole read, which names only one list per copy. A pick in state keeps the list it was picked from; `pickOnPost` gives the shown and sent pick the post's list, ratio and reprint mark, since the server refuses an any-serial ask that names another list. An ask the builder started with becomes a copy through its own list, so changing Offer on never swaps the copy.

A fix (`request.fix`) is a new offer: its title, its rules and Send are those of one. With `answers`, which the server decides, post choice works as in a counter. Send on an unchanged fix never promises an amount, a currency or a payer the cancelled offer did not have, so it turns into a purchase only when that offer was one (`isPurchase`, `builder/money.ts`, tested). A fix's words for an empty side come from `emptySideText` (`builder/fix-text.ts`, tested), and their `role="status"` region is there in a fix alone.

The builder copies its start once. The route's loader is `blocking`, or a page opened again within the router's 5 minutes would start on what an earlier visit read.

An objekt the partner offered in the countered offer is `kept` by its id (`kept.ts`), whichever way it came back under You get, as the server's `placeAsks` decides.

What a change did to the offer is read out by one status region that is always mounted and empty at opening (`builder/live-text.ts`, tested), a second after the last change. `Button loading` drops focus to the body, so `useSendOffer` gives it back to Send after a refusal, unless the person moved it meanwhile.

"They want 3" (`giveMarks`' `overCount` mark) is a warning at every level, on a closed post too, so it stays out of `reasonOf` and never blocks Send. The server never refuses an offer for the count itself, and only the sender sees the mark. On a post with a ratio, copies past the count lose the Want's ratio, so the count can change how many are missing.

The builder's Receive at lists the sender's own profiles from `currentUserOptions` and sends `receiveAt` only off the default (`offerReceiveAt`). A fix starts on the one its presser had chosen (`OfferPrefill.receiveAt`), a counter on the default.

The any control's top is `anyTop` (`quantity.ts`) in the picker and the builder alike, so the picker never offers a count the form blocks.

Every price reader goes through `askOf` (`asking-total.ts`). The form hands the post's prices to the picker through `PickerRules.post.prices`; a second observer of the whole-list query would refetch it once stale. The client sends no price; the server reads its own.

What a post asks for the picks is `askOfPicks` (`packages/api/src/schemas/offer-ask.ts`), which the server runs at Send to keep on the offer. On a have post the builder runs it too, on the sendable picks; on a sale post it shows the asking total instead. The form words its result through `ask-text.ts`, one line for each side: what they ask sits after the list under You get, what they'd give for yours after the list under You give. Those lines stay outside the announced box of an empty side in a fix. A pick's ratio comes from `pickOnPost`, which reads the post's live item; a pick that is not on the post keeps its own, and can't be sent. A pick that follows the post's ratio has none. Under a post's ratio the line under You get holds a sum for uneven picks too (a started round is full), beside a give with its own ratio, and for a set with no number. Where no sum can be told it says nothing: `postAsksText` already says the ratio under Offer on. It also gives way to the line above Send while that one says what is missing.

An offer held to the post's ratio that gives too few can't be sent. `missingUnderRatio` (`offer-ask.ts`) says how many are missing, the same function the server refuses by, and `belowRatioOf` (`ask-text.ts`) words it beside Send. A top-up the sender pays, with an amount above 0, leaves nothing missing. `heldToRatio` (`builder/draft.ts`) says who is held: not a counter, not Make offer while the partner's offer is open, and not a fix whose `meetsRatio` is false or missing (an older server). A fix that asks only for kept picks is never short. `sendGate` turns Send off through `aria-disabled`, so it keeps focus and is read with the line; its other reasons keep their own hint. The line is held with the ask lines while the Want's ratios load, and nothing is missing when they fail to load. On `below_ratio` every `offer.candidates` read is read again, and until then Send stays busy and the message waits, so it scrolls into view on the final layout. The draft counts as held from the refusal on. The message goes, or never shows, once the picks, the top-up or Offer on differ from what was sent (`refusalOutdated`).

A give the Want has at a ratio carries a chip (`builder/give-chips.ts`), with or without a ratio of the post; one the partner asked for has none. On a post with a ratio, the line under You give names such a give while it is the only one, since the ratio under Offer on alone would hide that it goes for more. While the Want's ratios load, `useHeldAsk` keeps the last lines and the last ratios, so neither the lines nor the chips flicker as gives change.

The recipient's card (`cardAskText`) reads `askRatio` before `ask`: an offer keeps one or the other.

A set the partner trades whole comes in `sets` of the whole read, never in `items`, prices or `perList`. Under You get it is one pick for each of its objekts, all with its `setId` (`set-picks.ts`, tested). A pick keeps its token as key. On a list that hides serials the key is `set:{id}:{slug}`, since `any:{slug}` may be a loose pick of the same collection, and two copies of one collection are one pick with a count: count objekts with `objektsIn`, never by picks. Add, remove and check those picks together: Send refuses part of a set. A set pick is checked against its set, never against the live items, where the same copy can be loose on another list, and it takes none of the loose copies "N available" counts. It is never `kept`, even for an objekt they offered. The form remembers each set it picked (`seenSets`), so a set gone from their lists still draws as one card.

A picked set that is gone or lost an objekt can't be sent, and the reason depends on the list (`goneSetReason`, `builder/draft.ts`): "This set has changed. Pick it again from {list}." while any of its collections is still on that list, loose or in another set, else "Not on their lists". Its picks tick nothing in the picker, though they have the keys of the objekts that are loose now, and picking one of those objekts takes the whole broken set out (`picksBeside`). A loose objekt whose owner grouped it since reads "This copy goes only as part of a set". All of these go by token, or by collection on a list that hides serials (`serialHidden`).

A set enters both sums, `askingTotal` and `askOfPicks`, as one part at its own price or number. A set with no price counts as unpriced, whatever its objekts cost alone; one with no number takes its objekts' ratios added up. One pick that can't be sent leaves the whole set out of both (`sendablePicks`).

An ask the builder started with becomes a set through `askedThroughSets`, worked out on each render as copies are. There `sets` undefined means their lists are not read yet, so a named set is never taken for gone. One that is gone leaves its loose copy or an ask that can't be sent, never another set, which could cost more. After a `set_partial` refusal `settleAsks` fixes each ask to the copy shown before their lists are read again, or the refused copy would turn into the whole set. Those lists then judge a set, so `stillRefused` clears the mark from an objekt whose whole set was added since.

A near line leaves out what the sets under You get already bring (`nearBesideSets`), and `takeNear` takes a loose copy before a set.

On a sale post with nothing under You give, the amount follows the picks. `builder/money.ts` works it out on each render and never stores it, which is also why it goes when a give is added: never copy it into state. A set price, or any other new price, enters through `askParts` (`asking-total.ts`), and the sum lives in `packages/api/src/schemas/asking-total.ts`.

An amount shows its error after an edit or a press on Send, never on blur: the line would appear on mousedown and move the payer choice, or Ask for their price, out from under the pointer.

An offer that sells and names no price says so to both sides: `sellerNamesNoPrice` (`builder/draft.ts`) next to Send, in the bar that stays on screen on a phone, and `noPriceNamed` (`card-price.ts`) on the recipient's card. The post's WTB tag decides both, never its kind: a want post open to swaps only follows the builder's rules for a Buy post, but its owner doesn't pay and the page doesn't call it one. Any note takes the sender's line away, since it may hold the price; the card then says to check it.

Leaving goes through `useBlocker` on `holdsDraft`. The control that opened the page takes focus back through the one-shot opener in `features/offers/return-focus.ts`.
