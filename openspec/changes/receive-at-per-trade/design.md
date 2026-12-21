# Design

## Context

See proposal.md for why. Today's state that shapes the approach:

- Accept (`services/offer/accept.ts`) inserts the `trade` with `user_a` = the offer's sender and `user_b` = its recipient, and copies each party's linked addresses onto every leg (`trade_leg.from_addresses`, `to_addresses`).
- Verification takes a transfer to any address in the leg's snapshot plus the receiver's current links (`lib/trade-match.ts` `addressSet`, `services/offer/verify.ts`). This change leaves that alone.
- Unlinking a profile is refused while it sits in an open leg's snapshot of an in-progress trade (`services/account/cosmo-link.ts` `inOpenTrade`).
- The trade page reads the partner's identity live (`trade-view.ts` → `loadIdentities` → `chatIdentity`: default plus `also`). The UI never reads the leg snapshots.
- The trade query refetches every 60 s while in progress and on focus. It is also invalidated when the user's socket hears `chat_changed` (`features/notifications/use-user-socket.ts` → `invalidateOfferLists`), which `publishTouched` sends. `notifications_changed` refetches only the bell. Neither writes a notification row: rows come from `writeNotes`.
- Offers and trades are not in `/api/v1`.

## Goals / Non-Goals

**Goals:**
- One stored choice per party per trade, and one per offer for its sender. Verification and the unlink guard stay as they are.

**Non-Goals:**
- No new notification type, timeline event or realtime channel.

## Decisions

**Storage: two nullable columns on `trade`, one on `offer`.** `trade.receive_a` and `trade.receive_b` hold `user_a`'s and `user_b`'s chosen address, and `offer.receive_address` holds the offer sender's. All are nullable, and null means "no choice", which keeps Send to as today. Alternatives considered:
- A per-leg column next to `to_addresses`. A change would rewrite every leg to that party, and the choice is per trade.
- A separate `trade_receive` table. It costs a join for two values a trade always has room for.

**What a party may choose: their own snapshot.** On the trade, the choosable profiles are the `to_addresses` of the legs to that party, the profiles they had linked at accept. Those already can't be unlinked while the trade waits on a transfer, so a choice can never point at a profile that left the account, and the unlink guard needs no change. A profile linked after accept is not offered (spec: When Receive at is not shown). A party who gets nothing has no legs to them, so no choice, which matches the spec with no extra rule.

**Accept carries the offer's choice.** Accept already loads the sender's linked addresses (`fromAddresses`). It writes `receive_a = offer.receive_address` when that address is in the set, else null. `receive_b` starts null.

**Offer creation checks the address.** `createOfferInputSchema` gains an optional `receiveAt` address. `createOffer` refuses it (a new refusal reason, with text in en, ko and ja) unless it is one of the sender's linked addresses. A counter is created by the same path from its own input, so it never inherits the countered offer's choice. The builder sends `receiveAt` only when the choice differs from the default.

**Setting the choice: one authed mutation.** `offer.setReceiveAt({ tradeId, address })`:
- It takes the trade row lock (`lockTradeRow`) and refuses `trade_ended` unless the trade is in progress, as cancel requests do.
- It refuses unless the caller is a party and the address is in their snapshot.
- It writes the caller's column and pings both parties' chat channel through `publishTouched`, as `withdrawCancel` does, so `chat_changed` refetches the partner's open trade page within seconds. It writes no notification row. (`publishNotify` would only refresh the bell.)
- It is rate-limited with `refuseOverUserLimit`, about 30 a minute per user.

**TradeView gains two fields.**
- `receiveAt` holds the viewer's `{ chosen, options }`. `options` is empty when the trade ended, the viewer gets nothing, or they have fewer than two snapshot profiles. Nicknames come from the viewer's live `user_address` rows, the same source `loadIdentities` reads.
- `partner.receiveAt` holds the partner's chosen profile (address and nickname), or null.

The web reads these and does not work them out itself.

**Web: existing pieces.**
- Send to (`next-step-banner.tsx`) renders `partner.receiveAt` alone when set, and otherwise today's default plus `also`.
- The control is the filters' `SingleSelect` (`features/filters/single-select.tsx`), already used for Sort. It goes in the You get head on the trade page (`trade-exchange.tsx`, where the side title is chosen) and in the builder's You get column (`builder/side-column.tsx`).
- The builder's options come from the user's own linked profiles, the same source as `SendingAs` (`features/link/shown-as`). Its state lives in the builder form next to the picks.
- The existing "Sending as" line stays where it is. It names who partners see, which is a different question.

## Risks / Trade-offs

- **The partner sends to the default before the choice lands.** → The leg still verifies (spec: What Receive at leaves unchanged). The sender's pick in the builder covers the case where it matters most, since that party isn't on the page at accept.
- **An outdated Send to on a partner's open page.** → The `chat_changed` ping refetches it within seconds, and the 60 s poll is the fallback.
- **The `chat_changed` ping also refetches both parties' chat lists.** → It is a few small reads per change, and changes are rare and rate-limited.

## Migration Plan

1. One generated migration adds `offer.receive_address`, `trade.receive_a` and `trade.receive_b`, all nullable with no default. It is metadata-only on Postgres.
2. The owner runs migrate in Dokploy, then deploys web. The worker reads none of the columns.
3. Rollback: redeploy the previous web. The columns stay and are ignored, and a later migration can drop them.
