# Tasks

"Gate" is lint, typecheck, tests and build of the touched package. Production is off limits throughout, and sends are tried on a local database only.

## 1. The sum

- [ ] 1.1 In `packages/api/src/schemas/offer-ask.ts`, extend `askUnderRatio`: started rounds, gives with their own number, a set with no number picked alone, and no sum only in the cases of design.md, Decision 2. Add `missingUnderRatio` (Decision 1). Verify: `offer-ask.test.ts` holds the 25 worked cases as rows, and the rows that say otherwise today are changed; the cases of a post with no ratio and of a sale post pass untouched; gate.
- [ ] 1.2 Correct `packages/api/docs/lists.md` ("A trade ratio is display only"), `docs/offers.md` (the ask, a post's ratio in the ask) and `docs/trade.md` (A post's ratio): what is enforced, by which function, and that a stored 1 and 1 never is. Verify: `rg -i "display only|checks nothing" packages/api/docs` finds nothing about ratios; format check passes.

## 2. The server

- [ ] 2.1 `partnerAnswered` in `lib/offer-fix.ts`, read through `cancelledOffer`, and returned by `offer.fix` as `meetsRatio` (Decision 4). Verify: tests in `offer-fix.test.ts` for a first offer, the partner's own, a counter, a replacement, a fix of a fix on both sides, and a declined offer before it; gate.
- [ ] 2.2 `below_ratio` in `OFFER_REFUSALS` and `REFUSAL_STATUS`; `askAtSend` returns the number missing beside the columns; `createOffer` refuses in the transaction right after `createEffect`, unless the effect is `counter` or the fix is free; `neededGrant` answers for `below_ratio` (Decisions 3 to 5). Verify: tests of `neededGrant`; on a local database, a first offer below, at and above, a closed post, a replacement (the open offer stays open), a counter, a counter whose target was withdrawn, a fix by each side, a top-up paid by each side, a stored 1 and 1, a Swap post with only Wants, an old post with both sides set; after a refusal nothing is stored and the message slot is back; the refusal holds only its reason; gate.
- [ ] 2.3 Say in `packages/api/docs/offers.md` which offers are held to the ratio, why the check sits in the transaction, and why the refusal carries no numbers. Verify: format check passes.

## 3. The offer page

- [ ] 3.1 `builder/form.tsx` works out the number missing from the ask it already has, holds it with the lines (`useHeldAsk`), and shows the line above the expiry line; `sendGate` turns Send off through `aria-disabled`; `fixRequest` carries `meetsRatio`. Words in `en`, `ko` and `ja` from Decision 6. Verify: tests of `draft`, `ask-text` and `fix-request`: missing, enough, a top-up with and without an amount, paid by each side, a missing `meetsRatio`; gate.
- [ ] 3.2 `refusal.ts` words `below_ratio`, and `use-send-offer.ts` reads the candidates of both sides again on it (Decision 5). Verify: test of `refusal`; in the local app with two accounts, change the ratio while the page is open and press Send: the picks, the top-up and the note stay, and the new numbers show; gate.
- [ ] 3.3 Look at the page in the local app: a new offer, a counter, Make offer while the partner's offer is open, a fix by each side, a list that hides serials, a give with its own ratio, a set; at 390 and 1280 px, light and dark, in three languages, by keyboard, with the accessible description of Send. Verify: each reads as its scenario in `specs/web-trade-offers/spec.md`, and the line does not push Send off a phone's screen.
- [ ] 3.4 Update `apps/web/docs/offers.md`: what is missing, what turns Send off, and the lines that now hold a sum. Verify: format check passes.

## 4. The composer

- [ ] 4.1 The line under `RatioLine`, in three languages (Decision 7), hidden at 1 and 1, with only Wants, and on an old post with both sides set. Put when it shows in `ratio-line.ts`. Verify: tests of `ratio-line`; in the local app at 390 and 1280 px, in three languages, the text follows the fields and is read with them; gate.
- [ ] 4.2 Update `apps/web/docs/trade.md`, Trade ratio and Post composer. Verify: format check passes.

## 5. Whole change

- [ ] 5.1 `bun run check` and `bun run build` pass at the root, and no spec, doc or message still says that a ratio or a set's number is never enforced, except for posts with no ratio.
- [ ] 5.2 Update the `AGENTS.md` of each touched package whose conventions or traps changed, or state in the commit that none did.

## Workflow follow-up

- Review: `deslop`, then `code-reviewer`, `pstack:no-comments` and `ui-reviewer`.
- The owner has a native reader look at the Korean and Japanese strings.
- The owner runs the count in design.md, Migration Plan, and deploys the web.
- Once it is live, the owner's notes change: principle 1 and "A ratio and a set's number wanted are shown, never enforced" in `decisions.md`, and the item in `backlog.md`.
- Archive the change after the review.
