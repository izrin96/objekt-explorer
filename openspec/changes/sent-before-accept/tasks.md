# Tasks

## 1. When a transfer counts

- [x] 1.1 `apps/worker/src/job/trade-verifier/offer-upkeep.ts`: read each item's `since` as its `sent_at`, else its offer's `created_at`, and leave out of `stuckSet` an item that already reached the other party. Move that choice into a pure function in `apps/worker/src/lib/offer-sent.ts`. Verify: `offer-sent.test.ts` covers an objekt that can't be transferred with its giver, with the receiver after a send, and passed on; and a carried item that keeps its mark although its transfer is older than its offer; lint, typecheck and build pass for `worker`.
- [x] 1.2 `packages/api/src/services/offer/items.ts` and `accept.ts`: make the window per item, and return each sent objekt with the time of its transfer. Put the window rule in `lib/offer-rules.ts`. Verify: `offer-rules.test.ts` covers an item with and without `sent_at`; lint and typecheck pass for `@repo/api` (it has no build script) and `worker`.
- [x] 1.3 `packages/api/src/services/offer/verify.ts`, `loadOpenLegs`: open a leg's window at the earlier of the offer's start and its item's `sent_at`. Verify: a case in `trade-match.test.ts` with a transfer before the offer and a window that starts at it; the query runs read-only on the local database and gives the same `window_start` as before for every open leg; lint and typecheck pass for `@repo/api` and `worker`.

## 2. Counter and replace

- [x] 2.1 `packages/api/src/services/offer/index.ts`: read the open offer's specific items, give the ones the new offer keeps from the same giver their window, store the transfer's time on the new item, clear it on the old one, and refuse when a replacement's open offer changed meanwhile (design, Decisions). Put the choice of what is kept in a pure function in `lib/offer-rules.ts`. Verify: its tests cover same giver, the other giver, an any-copy item, no open offer, and a mark carried twice; lint and typecheck pass for `@repo/api`, and the build passes for `web`.
- [x] 2.2 `packages/api/docs/offers.md`: a short section on objekts sent before Accept: the window rule, that the mark moves, and that the worker deploys first. Verify: it names no line of code that a rename would break.

## 3. The card

- [x] 3.1 `apps/web/src/features/offers/sent.ts`: `endWarning` and `endedLine`, with the strings of design.md in en, ko and ja. Verify: `sent.test.ts` covers one and several, sent by the viewer, the partner and both, for both actions; every status for the line, and an accepted offer with none; lint, typecheck and build pass for `web`.
- [x] 3.2 `offer-side-list.tsx`: show the mark on any offer that has no trade. `offer-body.tsx`: the dialog before `hold`, and the line under the reason. Verify: lint, typecheck, test and build pass for `web`.

## 4. Proof

- [x] 4.1 **Needs the owner's OK: a throwaway copy of the local database.** With rows for two test accounts, run the upkeep and the offer calls there: a sent objekt that is countered, countered again and accepted; a replacement; one the receiver used; one the receiver passed on; a counter that leaves it out. Verify: each ends as its scenario says, the trade completes from the first transfer, and a second upkeep run changes nothing. Drop the copy after. Done 2026-12-27: 47 of 47 checks passed with the real offer calls and full verifier runs against a local test indexer; both copies dropped.
- [x] 4.2 In the same copy, look at the card at 1440 px and 390 px in en, ko and ja: the dialog for both actions, Keep offer, Decline anyway with Undo, and the line on a declined, an expired and a cancelled offer. Verify: focus moves as the spec says, nothing wraps badly, and the page doesn't scroll sideways. Done 2026-12-27 as both people. The Korean title can break inside a word, as Korean text does across the whole site (no `word-break: keep-all`); left as it is.
- [x] 4.3 Update `apps/worker/AGENTS.md` (Trade verifier: when an item's window opens), and state whether any other `AGENTS.md` changed. Verify: `bun run check` passes. Done: `packages/api/AGENTS.md` changed too (the docs table names the new section), no other did; the check passed 27 of 27, and the web and worker builds passed.
- [x] 4.4 **Needs the owner's OK: a new throwaway copy.** The review on 2026-12-27 changed the check, the takeover and the upkeep after 4.1. Run 4.1 again with three more cases: a sent objekt named as another collection, a stale mark on an objekt the counter keeps, and the upkeep marking while a counter is being stored. Verify: every case passes, and the copy is dropped. Done 2026-12-27: 51 of 51 checks; the first and the third new case fail when their fix is taken out.

## Workflow follow-up

- Deploy the worker, then the web, each on the owner's word.
- A native reader checks the ko and ja strings.
- Two weeks after the deploy, with the owner's OK, count on production read-only the offers with a sent objekt by how they ended, as in proposal.md.
