# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/api` has no build). Each brief says: no `git stash`, no write to production, no `db:*` script against production.

A local copy below is a throwaway database made from the local production copy, dropped afterwards. The owner approves its use, and any test account or row in it, before the first task that needs one (1.1).

## 1. Database

- [ ] 1.1 Add `gone` to `offerItem` in `packages/db/src/schema.ts` and generate the migration, with the lock timeout (design.md, Migration Plan). Verify: it runs on a local copy, existing rows read `false`, and generating again finds no difference.

## 2. Accepting an offer

- [ ] 2.1 In `packages/api/src/schemas/offer.ts` add the optional `gone` to the item view and to the offer payload. In `lib/offer-notes.ts` build the payload's `gone` for each reader. Verify: `offer-notes.test.ts` covers one objekt, three of one person's, both people's with the reader's own first, and none; a payload without `gone` still parses.
- [ ] 2.2 In `services/offer/accept.ts` mark the items whose objekt and giver match the accepted offer, and pass them to the notes, with `shownCopies` read before the transaction. Verify on a local copy: accepting an offer marks the right items in two other offers, one where the objekt is the sender's and one where it is the recipient's; both people's notifications name it; an offer whose giver differs is cancelled with no mark.
- [ ] 2.3 Return `gone` from `services/offer/view.ts`, and load the collections of `gone` in `services/notifications.ts`. Verify on a local copy: the view of an offer cancelled by a block, with a mark set by hand, returns no reason and no `gone`, and neither does its notification; an old cancelled offer reads as before.

## 3. Worker

- [ ] 3.1 In `apps/worker/src/lib/offer-sent.ts` add the pure functions that return the moved items to name and the stuck items (design.md, Decision 3). Verify: `offer-sent.test.ts` covers sent to a third wallet, profile unlinked, passed on by the receiver, moved between the giver's own wallets, a transfer older than the offer, and two items of one offer.
- [ ] 3.2 Use them in `offer-upkeep.ts`: the extra transfer read for moved items only, and marks and notes in `cancelOffers`. Verify on a local copy: a run marks and names a sent and a not transferable objekt, leaves an unlinked one unnamed, and a second run changes nothing.

## 4. Card and notification

- [ ] 4.1 Add the strings of design.md, Decision 6, in en, ko and ja, and the function in `features/offers/format.ts` that makes the lines. Verify: `format.test.ts` covers each reason for each person, several, both people's, and no marks (today's words).
- [ ] 4.2 Show the lines and the marks in `offer-body.tsx` and `offer-side-list.tsx`. Verify in a browser on a local copy, at 1440 px and 390 px and in all three languages: each scenario of "Who ended a cancelled offer", "Several objekts went", "When the card can't say who" and "Objekts that went are marked"; a screen reader reads the mark with the objekt's name.
- [ ] 4.3 Show the lines in the notification bell. Verify in a browser on a local copy: each scenario of `specs/web-notifications/spec.md`, the partner's name linked or styled as before in every place it stands.

## 5. Reading and sending a fix

- [ ] 5.1 Add a pure module in `packages/api/src/lib/` that decides, from the conversation's offers and the live objekts, whether an offer can be fixed, what is left out, what may be kept and what was asked for. Verify: its test covers a stranger, a block, a declined offer, an old cancelled offer, a newer offer, the sender's and the recipient's side, a counter fixed by the one who sent it, an objekt already sent, and any-copy items.
- [ ] 5.2 Add the read `offer.fix` on top of it, with the whole sets and the `not_accepting` refusal. Verify on a local copy: each scenario of "What a fix opens with", "What a fix leaves out" and "An offer that can't be fixed"; the refusal is identical for a block and for a trade block.
- [ ] 5.3 Accept `fixes` in `createOffer` (design.md, Decision 9), checked again under the conversation lock. Verify on a local copy: each scenario of "A fix keeps what they put up", "A fix gives what they asked for", "A fix keeps an objekt already sent", "The post of a fix" and "Sending a fix"; a forged id gives the same answer as no id; `counters` with `fixes` is refused; a plain new offer, a counter and a replacement behave as before.

## 6. Button and offer page

- [ ] 6.1 Add `fix` to the search schema and start of `offer-link.ts`, and load it in `features/trade/offer-loader.ts`, with the empty state and the fallback to `BuilderRefused`. Verify: `offer-link.test.ts` covers the address; in a browser on a local copy, each scenario of "The address of a fix" and "An offer that can't be fixed".
- [ ] 6.2 Fill the builder from the fix: picks, sets, money, note, post choice, and `fixes` in the send. Verify: tests in `draft.test.ts` and `post-choice.test.ts` for a set that is whole, a set with one objekt gone, `answers` true and false, and a post that is gone.
- [ ] 6.3 Add the left-out line, the money line and the line for nothing to get. Verify in a browser on a local copy, at 1440 px and 390 px and in all three languages: each scenario of "A side a fix leaves empty" and "Money in a fix".
- [ ] 6.4 Add the button to `offer-body.tsx`, shown as design.md, Decision 7, says. Verify in a browser on a local copy: each scenario of "Fix this offer" and "A fix never reveals a block"; the button is reached and pressed by keyboard.

## 7. Close

- [ ] 7.1 Go through the whole path on a local copy as both people: an objekt goes, both read who and what, one fixes, the other accepts, and the trade is made. Then both open the page and send. Verify: record what was seen here; afterwards the local copy is dropped.
- [ ] 7.2 Time the accept transaction on a local copy, before and after, for an objekt in the most open offers the copy has. Verify: record both here, and the plan of the new update reads `offer_item` through an index.
- [ ] 7.3 Update `packages/api/docs/offers.md`, `packages/api/docs/notifications.md`, `apps/web/docs/offers.md` and the Trade verifier part of `apps/worker/AGENTS.md`, and say here whether any other `AGENTS.md` changed. Verify: `bun run check` passes.

## Workflow follow-up

- A native reader checks the new ko and ja strings.
- The owner runs the migration, then deploys worker and web. Then the checks in design.md, After the deploy.
- Archive the change once both are live.
