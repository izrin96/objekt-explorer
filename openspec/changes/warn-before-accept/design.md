# Design

## Context

See proposal.md for why. What the code does today, and how sure each part is:

| Question | Answer | Sure |
| --- | --- | --- |
| When does another offer end? | In the accept's own transaction (`packages/api/src/services/offer/accept.ts`), as `reserved`. Not on send, not on chain. | Certain: read in the code, and the ended offers in the local copy carry the accept's exact time |
| Which offers? | Every open, unexpired offer with one of the accepted offer's `objekt_id`s, from either side, whoever is in it. | Certain |
| Are they the viewer's? | Those holding the viewer's objekt are, sent or received. Those holding the other person's objekt are that person's offers with others. | In the local copy, each of the presser's 945 ended offers was over an objekt the presser gave in both offers. The one exception the code allows is an objekt already sent to the viewer, which the viewer then offers to someone else |
| A second copy? | Stays open. The match is by `objekt_id`, one copy. | Certain |
| Any serial? | Has no `objekt_id`, so it neither cancels an offer nor is cancelled. When the giver later sends a copy for it, `offer-upkeep.ts` cancels the offers naming that copy, as `token_moved`. | Certain |
| Trade cancelled afterwards? | The reservation is released. The cancelled offers do not come back. | Certain: `endTradeCancelled` never touches `offer` |

So "Accepting also cancels" is literally true.

`accept` is called only from `useOfferActions`, and its button exists only in `offer-body.tsx`, which only the chat thread shows. My trades and the bell link to the chat. A conversation holds at most one open offer and two people have one conversation, so a thread shows at most one Accept, and each cancelled offer is with a different person.

## Goals / Non-Goals

**Goals:**

- The line and the accept can't disagree about which offers count.
- A failed or slow read costs the reader nothing.

**Non-Goals:**

- A promise that the list is still right at the press. An offer that arrives in between is cancelled and notified as today.

## Decisions

### 1. A line on the card, not a dialog

The line is there while the person weighs Accept, Decline and Counter, and adds no press.

- *A dialog on every such accept* would stop 8% of accepts for a fact that can be told earlier. The two dialogs that exist repeat the line, because they cover the card at the moment of deciding.

It uses the look of the card's top-up line (warning colour and icon) and stands directly above the actions. Accept points to it with `aria-describedby`, so a screen reader that lands on the button hears it.

### 2. Names, not the objekt

The card already shows the objekts. What it can't show is who else is waiting for them, and `offer-notes.ts` names the person after the fact in the same way. "2 other offers with Lynn 312Z" would leave the reader to find them, and "with" already means the person in "Your offer with {partner}".

### 3. Words

| | en | ko | ja |
| --- | --- | --- | --- |
| `offer_accept_ends_one` | Accepting also cancels your offer with {name}. | 수락하면 {name}님과의 제안도 취소됩니다. | 承諾すると、{name}さんとのオファーもキャンセルされます。 |
| `offer_accept_ends_two` | Accepting also cancels your offers with {a} and {b}. | 수락하면 {a}님, {b}님과의 제안도 취소됩니다. | 承諾すると、{a}さん、{b}さんとのオファーもキャンセルされます。 |
| `offer_accept_ends_many` | Accepting also cancels your offers with {a}, {b} and {more}. | 수락하면 {a}님, {b}님 {more}과의 제안도 취소됩니다. | 承諾すると、{a}さん、{b}さん{more}とのオファーもキャンセルされます。 |
| `offer_accept_ends_more` | {count} more | 외 {count}명 | ほか{count}人 |
| `offer_accept_ends_more_label` | {count} more, see My trades | 외 {count}명, 내 거래에서 보기 | ほか{count}人、自分の取引で見る |

"Accepting", not "This": Decline and Withdraw sit beside it. `{more}` is a slot of its own because it is a link. The link is named by the `_label` string, so Accept is described by a hidden copy of the plain sentence. The card fills the slots with links through `rich` (`components/shared/rich-message.tsx`); the dialog fills them with text.

### 4. A read of its own

`offer.acceptEnds({ offerId })` returns `{ conversationId, partnerName }[]`, newest first, for the card that shows Accept.

- *A field on the offer view* (`fetchOffers`) would need no second request, but the thread's cache never goes stale and only refreshes for its own conversation. After sending an offer elsewhere, coming back would show a card without the line. It would also run for every thread, My trades and the moderation report.

The condition Accept cancels by (open, not expired, not this offer, holding one of these objekts) moves out of `accept.ts` into `services/offer/cancel.ts`, beside `openOffersWhere`. Accept passes its objekt ids. The read adds `offersOf(me)`.

`findOffer` runs first. Without it, a stranger could name any offer id and learn whether it holds an objekt from one of their own offers.

The web query is on only while the card has Accept, and has a stale time of 0. `invalidateOfferLists` refreshes it beside `offerListKeys`, without waiting for it, since an accept waits for that function. It already runs after a send and on every `chat_changed`. Sending, accepting, withdrawing, declining and the worker all publish that to both people of each offer they touch.

**Cost.** One request for each opened thread with an offer to answer, batched with the thread's other reads. Two short statements, plus the names when there are any (8% of accepts). Finding the offers took 1.2 ms warm and 4.4 ms on the first run for an offer of 131 objekts in the local copy, through `offer_item_objekt_id_idx`; half of all offers hold 3 or fewer. No new index.

### 5. When the read fails or is late

The query's error is not shown and Accept never waits for it. The card names offers only from a read of its own that has landed, never from the cache while that read is in flight or failing. That is today's behaviour, so no one is worse off, and a "couldn't check" line would worry people about nothing.

A late line does not move Accept under a finger in the usual case: the thread stays pinned to its end when its content grows, so the card grows upwards.

## Risks / Trade-offs

- [An offer expires while the card is open, so the line names an offer that is already over] → it goes at the next read. Accept is unaffected.
- [Scrolled up, a late line can push the actions down] → the read is a few milliseconds and starts with the card. Checked in task 2.3.
- [With several objekts on the card, the reader can't tell which one is shared] → the name opens the other offer. Naming the objekts would take a second line.
- [The person never sees "3 more" by name] → rare: 7% of accepts that end any. My trades lists every open offer.

## Migration Plan

Web only, no migration. To roll back, deploy the web before it.

## After the deploy

- Open one real offer that shares an objekt with another, signed in, without accepting, and compare the names with My trades.
- A native reader checks the ko and ja strings.
- After 30 days, count again how many offers an accept ended for the person who pressed: 547 in the 30 days to 2026-12-19.
