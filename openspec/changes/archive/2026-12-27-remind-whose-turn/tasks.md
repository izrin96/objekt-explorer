# Tasks

## 1. The rule

- [x] 1.1 In `packages/api/src/schemas/trade-step.ts`, add the test for "the partner goes first" (both give, the partner is suggested, not everything sent), and use it in `sendBody` in `apps/web/src/features/offers/next-step.ts`. Verify: `trade-step.test.ts` covers one-sided, no suggestion, viewer suggested, partner suggested, and partner done; the offer tests in `web` pass unchanged; lint, typecheck and build pass for `web`, and lint and typecheck for `@repo/api` (it has no build script).
- [x] 1.2 In `lib/offer-rules.ts`, replace `owingParties` with `remindedParties` (design, Decisions). Verify: `offer-rules.test.ts` has a case for each scenario of "Stalled trades" that names who is reminded, plus a leg with a declined copy, and one objekt that can't be sent beside one that can; lint and typecheck pass for `@repo/api`.
- [x] 1.3 Add the optional `agreePayment` to `tradePayloadSchema`. Verify: a payload with and without it parses; lint and typecheck pass for `@repo/api`.

## 2. The bell and the trade page

- [x] 2.1 Add and change the strings in design.md in en, ko and ja. In `features/offers/format.ts`, use the payment text when `agreePayment` is set. In `features/notifications/sections.ts`, return `open` for it, and show it as Open trade in `notification-items.tsx`. Verify: tests cover the text and the label with and without the field, and that the row stays under Needs you; lint, typecheck and build pass for `web`.

## 3. The job

- [x] 3.1 Rework `remindStalls`: read the legs with their marks and pending copies, the pending cancel request and the top-up; read reputations only when both parties owe; mark the trade only when somebody is reminded. Verify: lint, typecheck and build pass for `worker`, and 3.2. Result (2026-12-27): all pass.
- [x] 3.2 **Needs the owner's OK: a throwaway copy of the local database.** Run the job there on one trade for each scenario of "Stalled trades" and one paid trade, twice each. Verify: the right people have one note, held trades keep `reminded_at` empty and are reminded once released, and the second run adds nothing. Look at both kinds of row in the bell at 1440 px and 390 px in en, ko and ja. Drop the copy after. Result (2026-12-27): 12 trades, four runs, all as specified: run 1 reminded the right people, run 2 added nothing, run 3 reminded the held trades once released, run 4 added nothing. Both kinds of row read right in the bell at both widths in the three languages. The copy is dropped.
- [x] 3.3 Update the reminder line in `apps/worker/AGENTS.md` (who is reminded, and that an empty list leaves `reminded_at` unset), and state whether any other `AGENTS.md` changed. Verify: `bun run check` passes. Result: `apps/worker/AGENTS.md` and `packages/api/docs/notifications.md` changed; no other `AGENTS.md`.

## 4. After the review

- [x] 4.1 Keep a failed reputation read to its own trade, and test which trades both parties owe on (`apps/worker/src/lib/both-owe.ts`). Say "whose turn it is to send" in the Timeline, the docs and this change, and name the reminder's reader in "Trade notifications". Verify: `bun run check` and the worker build pass, and with the read made to fail on the local database, only the trades both parties owe on are skipped for it. Result (2026-12-27): all pass; of 12 due trades on the local database, opened read-only, the one both parties owe on was skipped and the other 11 went on.

## Workflow follow-up

- Deploy the worker, then the web, each on the owner's word: `sent-before-accept`, in the same release, needs that order.
- A native reader checks the ko and ja strings.
- Two weeks after the deploy, with the owner's OK, count reminders on production read-only by the same groups as proposal.md.
- Archive after `money-trade-safety`: this delta starts from its "Stalled trades". `report-help-and-reporter-note` also modifies that requirement from an older text, so whichever is archived later must carry the other's words.
