# Design

## Context

`remindStalls` (`apps/worker/src/job/trade-verifier/trade-reminders.ts`) runs with every verifier run. It finds trades past 72 hours with no `reminded_at`, sets it, and writes a note to each of `owingParties(legs)`: anyone with an open leg. It reads no different copy, no cancel request, no transferable mark, no top-up and no suggested first sender.

The trade page and the Inbox already share `tradeStep` (`packages/api/src/schemas/trade-step.ts`). The suggested first sender is `suggestFirstSender` in `lib/offer-rules.ts`, which needs each party's reputation and account date.

## Goals / Non-Goals

**Goals:** one tested pure function decides who is reminded, built from the rules the page uses.

**Non-Goals:** a per-person record of reminders, which needs a migration.

## Decisions

- **`remindedParties` replaces `owingParties`** in `lib/offer-rules.ts`; the job is its only caller. It takes the two parties, the legs (giver, open, verified, can't be sent, has a pending copy), who asked to cancel, and the suggested first sender. It counts each party's side, calls `tradeStep`, and keeps those on `yourTurn` who do not wait for the partner. A SQL version was rejected: the rule would then live in a third place.
- **One test for "the partner goes first".** The web has it inside `sendBody` (`apps/web/src/features/offers/next-step.ts`). Move it to a small function beside `tradeStep`, which is safe for the browser, and use it in both.
- **Decide first, then mark.** `reminded_at` is set only when the list is not empty, in the same transaction, with the trade row locked by `lockTrade`. A held trade is read again on each run. Only trades past 72 hours with nobody's turn are held, and expiry ends them on day 14, so they stay few.
- **Reputation is read only when both parties still owe**, trade by trade and before the transaction opens, so it takes no second connection inside it. The read is part of the trade's own step (`runSkips`): when it fails, only that trade waits for the next run, and the rest of the run carries on. The worker cannot load `services/reputation.ts`, which imports Redis, so the uncached read moves to `services/reputation-read.ts` and both use it. The page reads a copy cached for up to 10 minutes, so for that long the two can name a different first sender.
- **The paid party is marked on the note**, as an optional `agreePayment: true` in `tradePayloadSchema`, worked out with `payeeOf`. The bell lists notes without reading trades. Older rows have no field and keep the old words.
- **Label for a paid party:** a new `RowAction`, `open`, shown with the existing "Open trade" string. "Send now" beside "before you send" would contradict it.

Strings:

| Key | en | ko | ja |
|---|---|---|---|
| `notification_trade_reminder_payment` (new) | Your trade with {partner} is waiting. Agree on payment before you send | {partner}님과의 거래가 멈춰 있습니다. 보내기 전에 결제를 정해 주세요 | {partner}さんとの取引が止まっています。送る前に支払いについて決めてください |
| `offer_clock_reminder` | Reminder to whoever's turn it is to send | 보낼 차례인 쪽에 알림 | 送る番の側にリマインダー |
| `offer_stall_body`, first sentence | If it's still someone's turn to send after 72 hours, they get a reminder. | 72시간이 지나도 보낼 차례인 사람이 있으면 그 사람에게 알림이 갑니다. | 72時間たっても送る番の人がいれば、その人にリマインダーが届きます。 |

## Risks / Trade-offs

- [The partner suggested first never sends, and the other gets no nudge] → accepted by the owner. The partner is reminded, and Report a problem opens for both after 3 days.
- [The one skipped gets no reminder after the partner sends] → they get "{partner}'s transfer is verified". A later reminder needs a column.
- [The Timeline shows the reminder row at 72 hours as past, even while it is held] → the row states the rule and is not a record; it already shows for people with Trades notifications off.
- [The worker is deployed first] → an older web shows a paid party the old words, as before this change, until the web follows. Accepted: `sent-before-accept`, in the same release, needs the worker first.

## Migration Plan

Worker, then web (changed 2026-12-27; it was web first). No data change: trades already reminded stay so. To roll back, redeploy the old web, then the old worker (`sent-before-accept` needs that order); the extra field is ignored.
