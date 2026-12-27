# Design

## Context

See proposal.md for why. What shapes the approach:

- **Three places decide who sends first, with one rule.** `suggestFirstSender` (`packages/api/src/lib/offer-rules.ts`) feeds the trade page (`services/offer/trade-view.ts`), the chat deal (`services/chat/deal.ts`) and the reminder (`apps/worker/src/job/trade-verifier/trade-reminders.ts`). "They send first" already changes the banner, You get, the chat row and strip, and who is reminded.
- **Objekts are sent in Cosmo, not here.** A banned person can't sign in, but can still send, and the leg still verifies. They can't see what they owe, answer a cancel request or read messages. A trade blocked person can do all of that.
- **Holding back has a cost.** When a trade fails and only one party still owes, that party is at fault (`failedTrade`). So "Don't send" is safe only while the partner owes too.
- `services/moderation/safety.ts` holds the one definition of an active sanction. It imports only the database, so the worker can load it.

## Goals / Non-Goals

**Goals:** one source for the fact, so the page, chat and reminder can't disagree; no new trade step, so Needs you and its SQL twin don't move.

**Non-Goals:** a live push when staff act; the notification that an objekt left your wallet, which still says to bring it back or send it.

## Decisions

### 1. A sanction decides who sends first

`TradeParty` gains `sanction: "ban" | "trade_block" | null`, and `firstSender` compares it before unfinished trades: ban, then trade block, then none. A trade block then needs almost nothing more: chat, You get and the reminder already follow the suggestion, and both parties read the same one.

When both are trade blocked, the other rules decide as usual, and the one they pick sees the ordinary Your turn: someone has to go first, and telling each to wait for the other would stop the trade.

*Alternative:* override only the viewer's banner. Then the blocked party's page could still say the viewer goes first, each would wait for the other, and nobody would be reminded.

### 2. A new read of sanctions, never cached

`readTradeSanctions(userIds)` in `services/moderation/safety.ts` returns the strongest active trade sanction of each user, in one statement on `user_sanction_active_idx`. `readTradeParties` calls it, which covers chat and the reminder; `fetchTrade` calls it in its existing `Promise.all`, only for a running trade. It is not part of the reputation cache, which lasts 10 minutes.

Chat reads parties only for trades that may wait for the partner (`mayWaitForPartner`), so most Inbox pages run no extra statement.

### 3. What goes over the wire

- `TradeView.partnerHold`: `"letThemFirst"` (trade block), `"dontSend"` (ban) or null, only while the trade runs.
- `hold` on each leg, optional (decision 5).
- `Deal.dontSend`: a boolean beside `theyFirst`, true only when `theyFirst` is and the partner is banned.

All default to off, so a page or a realtime message from the older build still parses. They are named for what the viewer should do, not for the sanction. Someone reading the response can still tell the two apart, as they can from the words; the owner accepted that when choosing different words.

### 4. "Don't send" is a body of Your turn, not a step

`SendBody` in `next-step.ts` gains `letThemFirst` and `dontSend`, both only where today's rule gives `firstThem`, and `partnerHold` uses the same two names. `stepKind` doesn't change, so the counts, filters and `NEEDS_YOU_STATES` stay as they are.

The amber tone can't come from `STEP_TONE[kind]` alone. A pure `stepTone(step)` in `next-step.ts` returns warning for `dontSend` and `STEP_TONE` otherwise, and the card and `trade-steps.tsx` both read it. `dealTone` takes the deal rather than its state, for the same reason.

*Alternative:* a new `TRADE_STEPS` value. It would have to join `needsYouSql` and every switch, for a case seen zero times.

### 5. The exchange

The server marks the viewer's own open legs with `hold`, true while a banned partner goes first and still owes. `legChip` then reads the leg as `waiting`, and `exchange.ts` puts it in a new `hold` group where `send` would be. Every reader of a leg (groups, filters, the Needs you count, the opening side, the Selected panel) follows without a new argument. A `hold` group is not split by profile, since nothing is to be sent from either.

*Alternative:* pass the fact beside `ended` through six functions and their callers.

### 6. Reminders

`remindedParties` takes the parties' sanctions and the payee. It drops a banned party, and a payee whose partner is banned; a partner who still owes is already covered by decision 1. The payee case needs sanctions for one-way trades too, so `remindStalls` reads them once per run for every party of the stalled trades. A trade with nobody due stays unmarked, as today, and is looked at again on each run until it ends.

### 7. Words

| Where | en |
| --- | --- |
| Title, trade block | Let {name} send first |
| Title, ban | Don't send to {name} |
| Body, both | Their account can't trade right now. |
| Body, trade block, second sentence | Send only after theirs is verified. |
| Body, ban, can cancel | You can cancel this trade. |
| Body, ban, can't cancel | If their part doesn't arrive, the trade ends by itself on {date}. |
| Payment, viewer pays | If you haven't paid {amount} yet, don't. You pay outside the site, and we can't see payments. |
| Payment, viewer is paid | {name}'s account can't trade right now. Send only if they have already paid you {amount}. We can't see payments. |
| Chip | In progress · don't send |
| Chat row | Don't send |
| Strip, second line | {name}'s account can't trade right now |
| Exchange group | Don't send these |
| Note, own objekt left the wallet | Your {objekt} left your wallet. Bring it back by {date}, or the trade ends. |

The last body sentence is left out before hydration, as other dates are, and once the end is paused because the indexer is behind. Sentences join through `joinSentences`. ko uses 합니다체, ja follows en on 。.

## Risks / Trade-offs

- **A partner learns that staff acted.** → The words name no sanction and no reason, and a cancelled offer already says "an account in it can't trade right now".
- **The clock's help text (`offer_first_hint`) lists the rules without the sanction.** → Kept on purpose: the party who is told to go first would otherwise read there that one of the two may be banned or blocked.
- **A ban turns out wrong.** → Everything is read live, so the words go away when staff revoke it.
- **An open page keeps the old words until its next read.** → Accepted: bans are rare, and a push would touch the moderation code.
- **"Send only after theirs is verified" is advice.** → Nothing blocks a send, as with any suggestion.
- **`report-help-and-reporter-note` also changes `web-verified-trades`.** It replaces Stalled trades and Next-step states whole. → This change adds its own requirements that narrow those two and edits only Who sends first, so either can be archived first.

## Migration Plan

No database change. Push, then deploy web and worker in either order: until both are out, the reminder and the page may disagree for a sanctioned party, and no trade had one on 2026-12-27. To roll back, deploy the previous images.
