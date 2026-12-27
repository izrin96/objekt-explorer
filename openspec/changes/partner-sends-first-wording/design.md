# Design

## Context

See proposal.md for the motivation. The banner's step comes from `tradeStep` (`packages/api/src/schemas/trade-step.ts`), which My trades, the Inbox and the unread counts share. It takes counts of objekts only. The trade page also has `trade.firstSender`, and `sendBody` in `next-step.ts` already turns it into `firstYou`, `firstThem` or `firstThemSent`.

## Goals / Non-Goals

**Goals:** the chip, title, body and You get status all follow one test of who goes first.

**Non-Goals:** a new step kind, or any change to `tradeStep`.

## Decisions

- **Key the words on `body: "firstThem"`, not on a new step.** That value already means "both give, the partner is suggested, and they have not sent everything". A new step kind would reach the Inbox and the unread counts, and a trade could be forgotten if the partner never sends.
- **`sideStatus` uses the same test.** You get reads `waitingOnThem` when `sendBody(trade)` is `firstThem`. The existing string "Waiting for them" is reused.
- **The banner picks its chip from the whole step; `stepChipText(kind)` stays as it is.** The chat strip calls `stepChipText` with only a state, so changing it would change chat too.
- **The title names the partner, not the profile they receive at.** It says who acts. The line under it already names where to send.
- **Icon and tone stay those of Your turn**, since the viewer can still send.

New strings:

| Key | en | ko | ja |
|---|---|---|---|
| `offer_chip_they_first` | In progress · they send first | 진행 중 · 상대가 먼저 | 進行中 · 相手が先 |
| `offer_next_they_first` | {name} sends first, then you send {objekts} | {name}님이 먼저 보내고, 그다음 내가 {objekts}을(를) 보냅니다 | {name}さんが先に送り、その後あなたが{objekts}を送ります |

## Risks / Trade-offs

- [The chat strip and Inbox still say "Your turn" for the same trade] → accepted for now by the owner; giving the shared step the first sender is a later change.
- [The partner is suggested first but their objekt can't be sent right now] → the words stay, and the existing warning line under the body says so.
- [Agent-written ko and ja] → a native reader checks the two strings.
