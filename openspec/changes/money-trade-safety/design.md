# Design

## Context

See proposal.md (Why). The code as it is, at `716e6f88`:

- `canReport` (`api/lib/offer-rules.ts`) allows a failed trade, or one in progress for `REPORT_AFTER_DAYS` (3). It never sees money. `fetchTrade` sends its answer as `canReport`, and `fileReport` (`services/moderation/report.ts`) asks it again.
- `atFault(legs, userA, userB)` names the one party who still owed a leg. `rateRefusal` lets the other one rate. `rateTrade`, `fetchTrade` and `readDeals` (`services/chat/deal.ts`) each call both.
- `faultSql` (`services/trade-fault.ts`) is the same rule in SQL, for reputation and Repeat breakers.
- The money is on the offer: `topup_amount`, `topup_currency`, `topup_payer` (`from` or `to`). `accept.ts` writes `user_a` from `from_user_id` and `user_b` from `to_user_id`.
- In the web, `tradeMenuItems` adds Report only in progress or failed, and the `cancelled` step carries no `canReport`.

The main spec still says 7 days for a report in progress. The code says 3 since `report-help-and-reporter-note` task 7.1, which is live but not archived. The modified Stalled trades here says 3, as the code does.

## Goals / Non-Goals

**Goals:** one rule for each question, asked the same way by the page, the request and the SQL; no paid state; no migration.

**Non-Goals:** see proposal.md.

## Where each choice comes from

**The owner, 2026-12-26:** report on a cancelled money trade for 14 days; a line in the cancel dialog; nobody blamed, and both rate, when the person owed money stops sending. The owner accepted the cost of the last one, the first risk below.

**Defaults, open to change:**

- Both people can report, not only the payer. After an agreed cancel, the payee may be the one who sent objekts and was never paid.
- Every way of cancelling counts, an agreed cancel included. **This reverses a sentence of `cancel-by-agreement`** ("no Report a problem on its page"). A seller who was paid can ask for an agreed cancel, promise a refund and never send it.
- The warning is also in the Accept and cancel dialog, since that one ends the trade too. Ask to cancel ends nothing and stays as it is.
- The amount shows on the attached trade in the console. Without it, staff can't see why a cancelled trade was reported.

## Decisions

### 1. `canReport` learns about money

```ts
type ReportedTrade = Pick<TradeState, "status" | "acceptedAt" | "endedAt"> & { hasTopup: boolean };
export function canReport(trade: ReportedTrade, now: Date): boolean
```

A cancelled trade can be reported when `hasTopup` and `now` is at most `CANCELLED_TOPUP_REPORT_DAYS` (14) after `endedAt`. That is a constant of its own in `schemas/offer.ts`: it equals `RATE_WINDOW_DAYS` today, but answers another question.

`fileReport` joins `offer` to read `topup_amount`, and stops passing a made-up `verifiedLegs: 0`. `fetchTrade` passes `source.topup_amount !== null`.

**Considered:** letting any cancelled trade be reported. Rejected: with no money and nothing sent, nobody has lost anything, and chat Report covers bad behaviour.

### 2. Fault and who may rate come from one function

```ts
export function failedTrade(
  legs: LegOwed[],
  parties: { userA: string; userB: string; payee: string | null },
): { atFault: string | null; raters: readonly string[] }
```

| Who still owed | `atFault` | `raters` |
| --- | --- | --- |
| One party, not the payee | that party | the other |
| The payee alone | nobody | both |
| Both, or nobody | nobody | nobody |

It replaces `atFault`. `rateRefusal` takes `raters` in place of `faultyUser`, because "nobody at fault" now has two meanings: both rate, or nobody does.

`payeeOf({ sender, recipient }, topupPayer)` gives the payee: the recipient for `from`, the sender for `to`, null with no top-up. `findTrade` adds `offer.topupPayer` to what it selects, since it already joins `offer`. `readDeals` adds `o.topup_payer` to its candidate rows.

### 3. The same rule in SQL

`faultSql` joins `offer` and leaves `culprit` null when it would be the payee. It writes no rule of its own: it runs `failedTrade` over every case of who owes (nobody, A, B, both) and who pays (nobody, `from`, `to`), and adds one `WHEN` for each case with a culprit.

`IS NOT DISTINCT FROM` compares the payer, because `topup_payer` is null in a trade with no money. Both readers skip a null culprit already. The join reads only failed trades, by primary key.

**Considered:** a `CASE` written by hand, as this design first had it. Replaced after the build: the two copies had only a comment to keep them the same.

Reputation is cached for 10 minutes, so an old failed money trade leaves the count within that time.

### 4. The trade page

- **The read.** `TradeView` gains `partnerAtFault: boolean`. The rating title reads "Rate {name}: they didn't send their part" only when it is true; otherwise a failed trade uses "Rate your trade with {name}", which exists. The web must not work this out from the legs, or the rule would live in three places.
- **The menu.** Report shows when `inProgress || trade.canReport`. A cancelled trade past its window then has no menu, as today.
- **The card.** The `cancelled` step gains `reportUntil: string | null`, set from `endedAt` when `canReport`. It shows the line below through the card's `payment` slot, and Report a problem after Make a new offer. Neither is filled. The date shows after hydration, as other dates on the card do.
- **The dialogs.** `CancelTrade` and the accept dialog in `AnswerCancelActions` get one more paragraph from a pure `cancelMoneyText(topup, name)`, null with no top-up.

| Key | en |
| --- | --- |
| `offer_cancel_money_payer` | If you already paid {amount}, settle that with {name} first. You can report a problem for {days} days after it is cancelled. |
| `offer_cancel_money_payee` | If {name} already paid you {amount}, return it first. They can report a problem for {days} days after it is cancelled. |
| `offer_cancelled_money` | If money or objekts already changed hands, settle that with {name} in chat. You can report a problem until {date}. |
| `mod_report_not_reportable` (changed) | You can report a problem with a trade that failed, that has been in progress for {days} days, or that had money in it and was cancelled in the last {window} days. |

`offer_stall_body`, the rules behind How trades work, gains one sentence: "If a trade with money in it is cancelled, you can report a problem for 14 days." ko and ja follow the site's tone, and a native reader checks them.

### 5. The console

`tradeDetail` joins `offer` and returns the top-up. `attachedTrades` turns the payer into "target" or "reporter", as `shapeExcerptOffer` does, and the card reuses `mod_excerpt_offer_topup` ("{name} pays {amount}, outside the site"). `attachedTrades` names the other party of the trade, who is the reporter.

### 6. Specs

- **Modified,** because a sentence would become false: `web-verified-trades` Stalled trades and What an agreed cancel counts as; `web-admin` Repeat breakers.
- **Added instead of modified:** Fault in a failed money trade, and Money on an attached trade. Feedback, Reputation and Reports with a trade attached hold over 500 characters, which strict validation complains about, so each new rule names what it narrows or adds to.
- **Trade actions menu and Next-step states are not modified,** since `report-help-and-reporter-note` modifies both. Nothing in the first becomes false. In the second, "Failed, not delivered" gives the party who didn't send no rating controls, which is no longer so for a payee who alone still owed: Fault in a failed money trade says it narrows that.

## Risks / Trade-offs

- [A seller who was paid and stops sending no longer gets an unfinished trade] → The site can't tell that seller from one who was never paid. The buyer can still rate Negative and report with the trade attached, and staff can sanction. This is the price of not blaming unpaid sellers.
- [A buyer who never paid rates the seller Negative] → They already can today. Now the seller can answer with a rating of their own.
- [More reports, some of them revenge after a cancel] → Only money trades, for 14 days, under the usual limits of one per person a day and 20 a day.
- [Someone reads "report" as "get my money back"] → The report dialog promises no refund, and neither do these lines.
- [The two fault rules drift apart] → They can't: `faultSql` is built from `failedTrade`. A local read compares the two once (task 2.2).

## Migration Plan

One web deploy; the API ships in the same image. No migration, no worker rebuild. The worker uses none of these functions.

An old tab after the deploy shows no Report on a cancelled trade until it reloads, and shows the old rating title. A rating it sends is judged by the new rule.

**Rollback:** the previous web image. Reports and ratings made meanwhile stay, and the old build reads them as any other.

**Branch:** from `716e6f88`, which is `origin/main`, so this can go live before `trade-sets`. Local `main` holds `trade-sets` unpushed. When both meet, expect one conflict, in the Domain docs table of `packages/api/AGENTS.md`: a trial merge with `3a8f0b21` on 2026-12-26 gave that one alone.

## Open Questions

None that block the build. The owner can still turn around any default listed above.
