# Tasks

"Checks pass" means lint, typecheck and test for each package touched, and build for `web`; `@repo/api` has no build script.

## 1. The fact and the rule

- [x] 1.1 `packages/api`: `readTradeSanctions` in `services/moderation/safety.ts`; `sanction` on `TradeParty`, filled by `readTradeParties`; `firstSender` compares it first. Tests in `offer-rules.test.ts`: a ban over a trade block, a trade block over more unfinished trades, both the same, none, and the existing cases unchanged. Verify `EXPLAIN` on the local database uses an index on `user_sanction`. Checks pass.
  Done 2026-12-27: `user_sanction` has 3 rows, so Postgres scans it whole; with that turned off the plan uses `user_sanction_active_idx`.
- [x] 1.2 `services/offer/trade-view.ts` and `schemas/offer.ts`: read the sanctions beside the other reads, only while the trade runs, and return `partnerHold`. Test: a view without the field still parses. Verify read-only on the local database that every running trade gives the same first sender as before and a null `partnerHold`. Checks pass.
  Done 2026-12-27: 17 running trades, 34 views on the local database, all the same as the code before, and none held.
- [x] 1.3 `services/chat/deal.ts` and `schemas/chat-deal.ts`: `dontSend`. Tests: only with `theyFirst`; a deal without the field still parses; Needs you unchanged. Checks pass.
  Done 2026-12-27: the same 34 deals, all the same as before.

## 2. The trade page

- [x] 2.1 `next-step.ts`: `letThemFirst` and `dontSend` in `SendBody`, `stepTone`, and what the payment line says under a ban. Tests: each scenario of "The partner can't trade" and "Payment with a banned partner". Checks pass.
- [x] 2.2 `next-step-text.ts` and `next-step-banner.tsx`: the titles, bodies, chip, payment lines and tone; no "Send to" under a ban; `trade-steps.tsx` takes the tone. Strings in en, ko and ja. Tests in `next-step-text.test.ts` for each row of design.md's words. Checks pass.
- [x] 2.3 `exchange.ts` and `exchange-group.tsx`: the `hold` group and its counts. String in en, ko and ja. Tests in `exchange.test.ts`: the group, the Needs you count, the opening side, two profiles not split, and a normal trade unchanged. Checks pass.
  Done 2026-12-27, with one addition: the Selected panel no longer says to send a held objekt.

## 3. Chat

- [x] 3.1 `features/chat/deal-text.ts`: the row, the strip, the phone words and `dealTone`. Strings in en, ko and ja. Tests in `deal-text.test.ts` for each. Checks pass.

## 4. The reminder

- [x] 4.1 `remindedParties` and `trade-reminders.ts`, as design.md's decision 6 says. Tests: each scenario of "Reminders while a party can't trade", and the existing cases unchanged. Checks pass for `api` and `worker`.

## 5. Proof

- [x] 5.1 **Needs the owner's OK: a throwaway copy of the local database.** With two test accounts, add sanctions by hand in the copy and look at both sides: trade block, ban with nothing verified, ban with one leg verified, ban with the partner's part verified, buying and selling for money, and the ban revoked. Verify each scenario of the specs on the trade page and in chat, and run the reminder step once for each reminder scenario. Then drop the copy. Done 2026-12-27 on 13 seeded trades, both sides: every state matched. The reminder step sent what the spec says, and a second run sent nothing new. The copy is dropped.
- [x] 5.2 In the same copy, look at 1440 px, 390 px and 360 px in en, ko and ja, in light and dark: the banner, the exchange, the Inbox row and the strip. Verify: "Don't send" fits whole in the 360 px strip beside a four-digit trade number, and nothing scrolls sideways. Done 2026-12-27. The ja strip was cut at 360 px ("送らないでください"), so the short row word is now "送らないこと"; it fits whole at 360 px and 390 px. Nothing scrolls sideways.
- [x] 5.3 **Needs the owner's OK: a production read.** With `PGOPTIONS='-c default_transaction_read_only=on'` and a statement timeout, time `fetchTrade` and `readDeals`, old and new in turns. Verify: a table in this file, with no user id. If either is over 10% slower, stop and report.

  Measured 2026-12-27 on production, read-only, old and new in turns. Every answer was the same apart from the new fields. Database time is `EXPLAIN ANALYZE` of each statement, one at a time, medians of 10 to 30 rounds. The server was busy, so the same statements alone moved the totals by up to 19% either way; the added statement is the number to read.

  | Read | Old | New | Added statement |
  | --- | --- | --- | --- |
  | `readDeals`, 30 chats, 1 they send first, records cached | 9.5 ms | 10.6 ms | 0.21 ms, 2.2% |
  | the same, records not cached | 12.0 ms | 12.2 ms | 0.16 ms, 1.4% |
  | `readDeals`, 30 chats, 2 they send first, records cached | 8.5 ms | 9.6 ms | 0.20 ms, 2.4% |
  | the same, records not cached | 44.4 ms | 37.3 ms | 0.22 ms, 0.5% |
  | `readDeals`, no trade that may wait for the partner (9 of the 12 busiest inboxes) | 6.0 ms | 5.2 ms | none |
  | `fetchTrade`, 25 objekts | 24.2 ms | 20.3 ms | 0.19 ms, 0.8% |
  | `fetchTrade`, 2 objekts, both give | 11.0 ms | 10.5 ms | 0.20 ms, 1.8% |
  | `fetchTrade`, one side gives | 4.7 ms | 5.5 ms | 0.20 ms, 4.2% |

  From the laptop, `fetchTrade` on a running trade took one round trip longer: 396 to 501 ms at about 95 ms a trip, 21 rounds, with a second copy of the old code at 405 ms. It asks for more statements at once than the pool's 10 connections, so one more makes a later one wait its turn. With 14 connections the gap was gone (403 and 413 ms), and a finished trade, which reads no sanctions, had none (426 and 412 ms). The web server sits beside the database, so there the wait is one short local trip; that was not measured. The owner accepted the result on 2026-12-27.
- [x] 5.4 Review against the spec and the repo's standards, and ask the owner to start `/pstack:no-comments`. Verify: findings are fixed or listed in design.md. Done 2026-12-27. Fixed: the note on an objekt that left the viewer's wallet said to send it, and the Selected panel dropped the account line for it. Kept, with the reason in design.md: the clock's help text, two trade blocked parties, and the wallet notification.
- [x] 5.5 Docs, last. `packages/api/docs/offers.md`: a sanction decides who sends first, and `partnerHold`. `packages/api/docs/chat.md`: `dontSend`. `apps/worker/AGENTS.md`: the reminder's new rule. State here which `AGENTS.md` changed. Verify: `bun run check` and both builds pass. Done 2026-12-27: `apps/worker/AGENTS.md` (the reminder's rule) and `packages/api/AGENTS.md` (its docs table) changed; check and both builds pass.

## Workflow follow-up

- Done 2026-12-27: web and worker live at `8983480b`, no restart and no error in the logs or Sentry in the first minutes. The owner's account had no running trade, so an ordinary one was not looked at live; look when there is one.
- Done 2026-12-27: C7 taken out of `design/backlog.md`.
- A native reader checks the new ko and ja strings.
