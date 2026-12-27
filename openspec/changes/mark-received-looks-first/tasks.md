# Tasks

## 1. API

- [x] 1.1 `lib/trade-match.ts`: a pure function that says whether an open leg with the pressed leg's giver, receiver and collection, in any trade, has a transfer that isn't shown yet (a verified result, or a near miss not recorded on that leg). Tests: the pressed leg's own transfer; the sibling any-copy leg's; a specific sibling's; a wrong copy not recorded; one recorded and declined; the same two people's other trade; another receiver's, the other direction's and another collection's; an away leg; nothing sent. Verify: lint, typecheck, test and build pass for `packages/api`.
- [x] 1.2 `services/offer/trades.ts`: move Cancel's "behind or not caught up" check, and the addresses it waits for, into one shared function, with no change to what Cancel does. Verify: checks pass, `cancelTrade` asks for the same legs' addresses as before, and the worker's import boundary test passes.
- [x] 1.3 `services/offer/confirm.ts`: the look, before the transaction, in Cancel's order: match, caught up, match again. Refuse with the new `delivery_arrived` (`schemas/offer.ts`, `REFUSAL_STATUS` as `CONFLICT`) or with `indexer_behind`. Verify: checks pass.

## 2. Web

- [x] 2.1 `mark-received.tsx`: the new first paragraph. `refusal.ts`: the text for `delivery_arrived`. Two strings in en, ko and ja (design.md, Words). Verify: checks pass, and the structure test finds no unused string.

## 3. Proof

- [x] 3.1 **Approved and done on 2026-12-27: a throwaway copy of the local database, with a stub for the RPC and seeded transfers.** Press Mark as received: with the objekt's transfer read but not recorded; on each of two any-copy legs with one sent; with a different copy not recorded, then pending, then declined; with nothing sent; to a profile not linked; with the indexer behind; with the RPC failing. Then run the verifier once and check that the refused leg verifies and its sibling stays Waiting. Cancel trade still refuses and works as before. Look at the dialog and the refusal in en, ko and ja, at 1440 px and 390 px. Then drop the copy.
- [x] 3.2 Read-only on production: time the look for a heavy trader's trade. Verify: the queries stay under the time Cancel takes today. Result on 2026-12-27: for the giver with the most open legs (33), one look is 14 ms of server time against Cancel's 16 ms; for the next three and a giver with one leg, 1 to 5 ms against 2 ms.
- [x] 3.3 Review against the spec and the repo's standards, then the comment pass. Done on 2026-12-27, and its findings are fixed: a verifier run during the look, two trades between the same people, three names and two repeats. A second throwaway copy, approved and dropped the same day, proved the first two and the cases of 3.1 again.
- [x] 3.4 Docs, last. `packages/api/docs/offers.md`, Legs marked as received: the look, why it covers the whole collection, and why it runs outside the lock. No `AGENTS.md` changed. Verify: `bun run check` and the web build pass.

## Workflow follow-up

- Deploy web, then open the dialog live on a running trade, without confirming.
- Take C8 out of `design/backlog.md`.
- A native reader checks the 2 new ko and ja strings.
- 30 days after the deploy, count the presses again, read-only: how many were for an objekt that arrived the normal way (10 of 105 before).
