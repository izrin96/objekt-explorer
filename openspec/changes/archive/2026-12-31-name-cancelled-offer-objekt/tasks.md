# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` has no build). Each brief says: no `git stash`, no write to production, no `db:*` script against production.

A local copy below is a throwaway database made from the local production copy, dropped afterwards. The owner approved it on 2026-12-30 for both steps, with test accounts and rows in it, on this machine only. Nothing writes to the local production copy itself, and the migration runs only on the copy.

Step 1 (groups 1 to 5) is merged and deployed before step 2 (groups 6 to 8) is merged. Nothing in step 1 mentions fixing an offer.

## 1. Step 1: database

- [x] 1.1 Add `gone` to `offerItem` in `packages/db/src/schema.ts` and generate the migration, with the lock timeout (design.md, Migration Plan). Verify: it runs on a local copy, existing rows read `false`, and generating again finds no difference.
  - Ran on a local copy on 2026-12-30: all 142,172 rows read `false`, and generating again found no change.

## 2. Step 1: accepting an offer

- [x] 2.1 In `packages/api/src/schemas/offer.ts` add the optional `gone` to the item view and to the offer payload. In `lib/offer-notes.ts` build the payload's `gone` for each reader. Verify: `offer-notes.test.ts` covers one objekt, three of one person's, both people's with the reader's own first, and none; a payload without `gone` still parses.
- [x] 2.2 In `services/offer/accept.ts` mark the items whose objekt and giver match the accepted offer, and pass them to the notes, with `shownCopies` read before the transaction. Verify on a local copy: accepting an offer marks the right items in two other offers, one where the objekt is the sender's and one where it is the recipient's; both people's notifications name it; an offer whose giver differs is cancelled with no mark.
  - Two other offers, three objekts taken: the sender's own and the recipient's three were marked and named for both people; the offer with another giver was cancelled unmarked; an offer asking for any copy stayed open.
- [x] 2.3 Return `gone` from `services/offer/view.ts`, and load the collections of `gone` in `services/notifications.ts`. Verify on a local copy: the view of an offer cancelled by a block, with a mark set by hand, returns no reason and no `gone`, and neither does its notification; an old cancelled offer reads as before.

## 3. Step 1: worker

- [x] 3.1 In `apps/worker/src/lib/offer-sent.ts` add the pure functions that return the moved items to name and the stuck items (design.md, Decision 3). Verify: `offer-sent.test.ts` covers sent to a third wallet, profile unlinked, passed on by the receiver, moved between the giver's own wallets, a transfer older than the offer, and two items of one offer.
- [x] 3.2 Use them in `offer-upkeep.ts`: the extra transfer read for moved items only, and marks and notes in `cancelOffers`. Verify on a local copy: a run marks and names an objekt that left the wallet and one that is no longer transferable, leaves an unlinked one unnamed, and a second run changes nothing.
  - Also a spin and both people's objekts at once. The second run cancelled and wrote nothing.
- [x] 3.3 Judge the destination of a transfer by the links at the time it was made, from `address_link_event` (design.md, Decision 3; found in the review of step 1). Verify: `offer-sent.test.ts` covers a profile the receiver unlinked, with the item marked as sent and not yet marked, a second profile the giver unlinked, and a real move to a stranger. On a local copy: the same four, unlinking through the site's own function, and the cases of 3.2 again.
  - Before the change the local copy named the giver in all three unlink cases. After it, neither the view nor the notification has `gone` in those three, the real move is still named for both people, and the same offers are cancelled. An early send to a profile that is still linked stays open. The read took 0.1 ms, through `address_link_event_address_idx`.

## 4. Step 1: card and notification

- [x] 4.1 Add the strings of design.md, Decision 6, down to the marks, in en, ko and ja, and the function in `features/offers/format.ts` that makes the lines. Verify: `format.test.ts` covers each reason for each person, several, both people's, and no marks (today's words).
- [x] 4.2 Show the lines and the marks in `offer-body.tsx` and `offer-side-list.tsx`. Verify in a browser on a local copy, at 1440 px and 390 px and in all three languages: each scenario of "Who ended a cancelled offer", "Several objekts went", "When the card can't say who" and "Objekts that went are marked"; a screen reader reads the mark with the objekt's name.
  - The mark is read as "Lynn C312Z #303 · Traded". A side of more than 12 tiles shows a mark past the eleventh only in the sheet, as the mark for a sent objekt does.
- [x] 4.3 Show the lines in the notification bell. Verify in a browser on a local copy: each scenario of `specs/web-notifications/spec.md`, the partner's name linked or styled as before in every place it stands.
  - The partner's name is bold in both places. Checked in en, ko and ja, earlier updates in en.

## 5. Step 1: close

- [x] 5.1 Go through step 1 on a local copy as both people: an objekt is traded in another offer, one leaves a wallet, one is spun, one can no longer be transferred. Verify: both people's cards and bells say who and which objekt, a cancel by a block says nothing, and no screen mentions fixing an offer; record what was seen here.
  - Seen as both people on the card and in the bell: traded, left, spun, not transferable. A cancel by a block shows Cancelled and nothing else. Nothing mentions fixing an offer.
- [x] 5.2 Time the accept transaction on a local copy, before and after, for an objekt in the most open offers the copy has. Verify: record both here, and the plan of the new update reads `offer_item` through an index.
  - An objekt in 8 open offers, 20 alternating runs each, median (range): the transaction 18.4 ms (10.3 to 41.1) before, 18.5 ms (11.1 to 70.8) after; the whole accept 24.2 ms before, 22.7 ms after. The update took 0.1 ms and reads `offer_item` through `offer_item_objekt_id_idx`.
- [x] 5.3 Update `packages/api/docs/offers.md`, `packages/api/docs/notifications.md`, `apps/web/docs/offers.md` and the Trade verifier part of `apps/worker/AGENTS.md` for the mark, the names and the payload, and say here whether any other `AGENTS.md` changed. Verify: `bun run check` passes, and the docs say nothing about fixing an offer.
  - `packages/api/AGENTS.md` changed too: its table of docs names the two new sections. No other `AGENTS.md` changed.

## 6. Step 2: reading and sending a fix

- [x] 6.1 Add a pure module in `packages/api/src/lib/` that decides, from the conversation's offers and the live objekts, whether an offer can be fixed, what is left out, what may be kept and what was asked for. Verify: its test covers a stranger, a block, a declined offer, an old cancelled offer, a newer offer, the sender's and the recipient's side, a counter fixed by the one who sent it, an objekt already sent, an objekt with `gone` set that is available again, and any-copy items.
  - `offer-fix.test.ts`, 19 tests. It also covers the whole sets, worked out from the lists as they are now.
- [x] 6.2 Add the read `offer.fix` on top of it, with the whole sets and the `not_accepting` refusal. Verify on a local copy: each scenario of "What a fix opens with", "What a fix leaves out" and "An offer that can't be fixed"; the refusal is identical for a block and for a trade block.
  - On a local copy, 2026-12-30: each scenario seen. A block and a trade block gave the same status and body, and the card's response was the same before and under each.
- [x] 6.3 Accept `fixes` in `createOffer` (design.md, Decision 9), checked again under the conversation lock. Verify on a local copy: each scenario of "A fix keeps what they put up", "A fix gives what they asked for", "A fix keeps an objekt already sent", "The post of a fix" and "Sending a fix"; a forged id gives the same answer as no id; `counters` with `fixes` is refused; a plain new offer, a counter and a replacement behave as before.
  - On a local copy: 61 checks, all as the scenarios say. An unknown id, another conversation's and a declined offer's each gave the answer of no id. Both people sending at the same moment, 6 times: always one open offer and one mark, the other send refused (`not_listed`, `not_owned`).

## 7. Step 2: button and offer page

- [x] 7.1 Add `fix` to the search schema and start of `offer-link.ts`, and load it in `features/trade/offer-loader.ts`, with the empty state and the fallback to `BuilderRefused`. Verify: `offer-link.test.ts` covers the address; in a browser on a local copy, each scenario of "The address of a fix" and "An offer that can't be fixed".
  - In the browser the declined, the blocked, the replaced and another conversation's offer read the same words.
- [x] 7.2 Fill the builder from the fix: picks, sets, money, note, post choice, and `fixes` in the send. Verify: tests in `draft.test.ts` and `post-choice.test.ts` for a set that is whole, a set with one objekt gone, `answers` true and false, and a post that is gone.
  - The whole set, the broken set, `answers` and the gone post are tested where they are decided: `fix-request.test.ts` and `offer-fix.test.ts`, beside the existing tests of `draft.test.ts` and `post-choice.test.ts`.
- [x] 7.3 Add the left-out line above both sides, the money line, and the two texts of an empty box in `SideColumn`, in place of its own text and announced in a fix (design.md, Decision 10), with the strings of Decision 6 in en, ko and ja. Verify: a test of the pure function covers each side, money that covers it, both sides empty, a side that was empty in the cancelled offer, and an offer that is not a fix. In a browser on a local copy, at 1440 px and 390 px and in all three languages: each scenario of "A side a fix leaves empty", "When an empty side was empty before", "Hearing that a side is empty" and "Money in a fix", and an empty side of a new offer and a counter read as before.
  - No page scrolled sideways at 390 px in any language. The announcement was read from the live region and the accessibility tree, not with a screen reader. Found here and changed: a swap on a sale post opened with the full price filled in (design.md, Decision 10).
- [x] 7.4 Add the button and its string to `offer-body.tsx`, shown as design.md, Decision 7, says. Verify in a browser on a local copy: each scenario of "Fix this offer" and "A fix never reveals a block"; the button is reached and pressed by keyboard.
  - Reached with Tab, with a visible focus, and pressed with Enter.

## 8. Step 2: close

- [x] 8.1 Go through the whole path on a local copy as both people: an objekt goes, one person fixes the offer, the other accepts, and the trade is made. Then both open the page and send. Verify: record what was seen here; afterwards the local copy is dropped.
  - jinsoul.blue traded #301 with a third person through the site's own Accept, which cancelled the offer to mina. Both opened the page; mina's kept #302, jinsoul.blue's marked #80 "Not on their lists", since mina never offered it. mina sent, the old card lost its button, jinsoul.blue accepted, and the trade was made with one objekt each way. An offer that arrived while the page was open showed the open-offer line, and Send countered it. An objekt traded while the page was open was refused, named and outlined. The copy was dropped, and the counts of the local production copy are as before.
- [x] 8.2 Update `packages/api/docs/offers.md` and `apps/web/docs/offers.md` for `offer.fix`, `fixes` and the page, and say here whether any `AGENTS.md` changed. Verify: `bun run check` passes.
  - `packages/api/AGENTS.md` changed: its table of docs names the new section. No other `AGENTS.md` changed.

- [x] 8.3 Mend what the review of step 2 found (design.md, Decisions 8 to 10): the fix of one's own counter, sent objekts at Send, the receiving profile, a set with a kept objekt, opening the fix again, a second Send, and the money of an unchanged fix. Verify: a unit test where the logic is pure, each send made for real on a local copy, and opening again in a browser.
  - On a local copy, 2026-12-30: 88 checks, the 61 of 6.3 among them. The early sent ask was refused before the change. In a browser: a fix opened again after another objekt went named both; a fix, a counter and a plain offer that were open kept their picks and note while the loader ran again, 1.8 s slower than usual; the second Send showed the new words and marked no objekt. The copy was dropped.
  - A set whose objekts are all kept, 2026-12-30: stays loose, so the fix goes on no post. On a new local copy, 94 checks, the 88 among them; in a browser, for a closed and an open sale post, #81 had no mark and the fix was sent and stored on no post. The copy was dropped.

## Workflow follow-up

- A native reader checks the new ko and ja strings of each step.
- Step 1: the owner runs the migration, then deploys worker and web. Then the checks for step 1 in design.md, After the deploy.
- Step 2: the owner deploys the web. Then the checks for step 2.
- Archive the change once step 2 is live.
