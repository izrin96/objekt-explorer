# Tasks

"Checks pass" means `bun run lint`, `bun run typecheck` and `bun run test` pass for the package named, and `bun run build --filter=web` when it is `web`. Tests cover pure modules only. Production is only read, and each read needs the owner's go-ahead.

## 1. Report a cancelled money trade

- [x] 1.1 `CANCELLED_TOPUP_REPORT_DAYS` in `api/schemas/offer.ts`, and `canReport` with `hasTopup` (design, Decision 1). `fetchTrade` and `fileReport` pass it, `fileReport` from a join on `offer`. Verify in `offer-rules.test.ts`: cancelled with money on day 1, on the last moment of day 14 and just after it; cancelled with no money; cancelled with no `endedAt`; failed, in progress and completed as before. Checks pass for `@repo/api`.
- [x] 1.2 `mod_report_not_reportable` in three languages, with both numbers. Verify: `reportRefusal` fills both. Checks pass for `web`.

## 2. Fault and rating

- [x] 2.1 `failedTrade` and `payeeOf` in place of `atFault`, and `raters` in `rateRefusal` (Decision 2). `rateTrade`, `fetchTrade` and `readDeals` use them; `findTrade` and `readDeals` read `topup_payer`. Verify in `offer-rules.test.ts`: each row of the table in Decision 2, with the top-up paid by either side and with none; a sale where only one side gives; the payee can't rate a trade where the payer is at fault. Checks pass for `@repo/api`.
  - The last case was built the other way round, as Decision 2 and the spec's "The payer owes objekts" say: a payer at fault can't rate, and the payee can.
- [x] 2.2 `faultSql` (Decision 3). Verify on the local database, inside a transaction that is rolled back: failed trades for the same cases as 2.1, the ones with no top-up included, give the same culprit as `failedTrade`. Record the table here. Checks pass for `@repo/api`.
  - 2026-12-26, on the local `prodcopy`, rolled back, with the row counts of `offer`, `trade` and `trade_leg` the same before and after. A is `user_a`, the offer's sender. All 27 culprits are the same in `faultSql` and `failedTrade`:

    | Legs | No top-up | A pays | B pays |
    | --- | --- | --- | --- |
    | A sent, B owes | B | nobody | B |
    | A owes, B sent | A | A | nobody |
    | A sent, B sent 1 of 2 | B | nobody | B |
    | Sale by B, nothing sent | B | nobody | B |
    | Sale by B, 1 of 2 sent | B | nobody | B |
    | Sale by A, 1 of 2 sent | A | A | nobody |
    | Sale by B, all sent | nobody | nobody | nobody |
    | Both owe | nobody | nobody | nobody |
    | Both sent | nobody | nobody | nobody |

    The join reads only the failed trades (11 there), through `offer_pkey`.
  - Later that day `faultSql` was built from `failedTrade` in place of the hand-written `CASE`. The same 27 cases, rolled back again, gave the same table, and none of the 11 real failed trades there changed culprit.
- [x] 2.3 `partnerAtFault` in the trade read and in `trade-fixture.ts`, and the rating title that follows it (Decision 4). Verify by a test on a pure title function: failed with the partner at fault, failed with nobody at fault, completed. Checks pass for `@repo/api` and `web`.

## 3. The trade page

- [x] 3.1 The menu and the cancelled card, with `offer_cancelled_money` in three languages (Decision 4). Verify in `trade-menu-items.test.ts`: cancelled with `canReport` gives Report alone, and without it nothing. In `next-step.test.ts`: `reportUntil` is 14 days after the end, and null when it can't be reported. Checks pass for `web`.
- [x] 3.2 `cancelMoneyText` in the Cancel trade and the Accept and cancel dialogs, and the new sentence in `offer_stall_body`, in three languages. Verify by a test: payer, payee and no money. Checks pass for `web`.

## 4. The console

- [x] 4.1 The top-up on an attached trade (Decision 5). Verify by a test on the pure step that names the payer: target pays, reporter pays, none. Checks pass for `@repo/api` and `web`.

## 5. The whole change

- [x] 5.1 **Needs the owner's go-ahead: a throwaway copy of the local database.** In a browser, as two test accounts and a staff account, at 1440 px and 390 px, in light and dark: the scenarios of the three specs, with money trades cancelled by the payee, by agreement and by expiry, one 15 days old, and one failed with only the payee owing. File a report from a cancelled one and look at it in the console. ko and ja at 390 px. Record what was seen, then drop the copy.
  - 2026-12-26, on `prodcopy_mts`, a copy of the local `prodcopy`, dropped after. Three accounts made in it (payer, payee, moderator) and 16 trades. Seen:
    - Cancelled with money, by the payee, by agreement, by expiry and because an objekt left: both people's card and menu offer Report a problem, and the card names the date, 14 days after the end (Dec 25 gives Jan 8). Cancelled 15 days ago, or with no money: neither offers it, and a request to report is refused with `not_reportable`.
    - Failed with only the payee owing: both see "Rate your trade with …" and both ratings saved. With the payer at fault, only the payee can rate; with both owing, nobody; with no money, as before. Requests to rate against these rules are refused.
    - Unfinished: 2 for the payer (two trades where they owed an objekt), 1 for the payee (the trade with no money). Repeat breakers lists the payer with 2, and not the payee. Messages offers the payee to rate.
    - Both dialogs carry the money line, for payer and payee, and read as before with no money. Cancel trade and Accept and cancel both ended their trade, and the card then offered the report.
    - One report filed from a cancelled trade. The console shows the trade as Cancelled with "kaede.k pays $40.00, outside the site". A second report the same day got the usual limit message.
    - 1440 px and 390 px, light and dark, and ko and ja at 390 px: no sideways scroll and no cut text in what this change adds.
    - The local `.env` still names an Abstract RPC while the indexer follows Base, so every cancel is refused as `indexer_behind` on a local server. The two cancels above ran with a stub in its place.
    - Not from this change: on the phone trade page, the partner row's reputation line runs under View profile in en and ja.
- [x] 5.2 `bun run check` and `bun run build --filter=web` pass on the whole repo, and `openspec validate money-trade-safety --strict` reports nothing.
- [x] 5.3 Docs. `packages/api/docs/offers.md`: a money trade's fault rule, that `faultSql` is built from `failedTrade`, and the report window. State here which `AGENTS.md` changed, or that none did. Checks pass for `@repo/api`.
  - `packages/api/AGENTS.md` changed: its Domain docs row for offers names the new section, Money trades that end badly, and `services/trade-fault.ts`. No other `AGENTS.md` did.

## Workflow follow-up

- The owner runs `/pstack:no-comments`, then the diff is reviewed against these specs.
- A native reader checks the ko and ja texts.
- After the web deploy, look only: a cancelled money trade and a failed one on production, as the owner's own account if it has any, and Sentry for new errors from `offer.*` and `moderation.report`.
- Before archiving, compare Stalled trades with `report-help-and-reporter-note`, which modifies it too. Whichever is archived second keeps both changes: 3 days, and the cancelled money trade.
- Once live, take C1 and C2 out of the Trade audit entry in `design/backlog.md`.
