# Trade verifier

Part of `apps/worker/AGENTS.md`, which points here.

## Trade verifier

Deadlines, expiry, stall reminders and the away grace are due against `seenUntil`, never the clock, so an objekt sent before the deadline but read late still verifies the leg. Every automatic accept goes through `acceptPicked` (`locked-trade.ts`), so notes and progress match whichever path accepts. A pending copy with a null `accept_by` gets its deadline from the worker the first time it sees the copy.

The 72-hour reminder goes to whoever's turn it is to send (`remindedParties`, built on the trade page's `tradeStep` and `partnerGoesFirst`); while both owe, that is only the one suggested to send first. A banned party is never reminded, since they can't sign in to read it, nor a payee whose partner is banned, since the reminder would send them to agree on payment. A trade in which it is nobody's turn to send keeps `reminded_at` empty, so a later run reminds once it is somebody's.

Offer upkeep counts a transfer from an item's `sent_at` when it has one, else from its offer's start: a counter keeps an objekt sent under the offer before it (`packages/api/docs/offers.md`, Objekts sent before Accept). A web that writes such items needs this worker first.

A cancel by the upkeep marks the items that ended the offer (`gone`; `packages/api/docs/offers.md`, What ended a cancelled offer). An objekt that is no longer with its giver is marked only when `leftGiver` finds a transfer from one of their wallets to a wallet that was linked to neither party when it was made: the giver may have unlinked the profile that still holds it, or the receiver passed on one sent early, or unlinked the profile it was sent to. The links at that time come from `address_link_event`, so every new way to unlink a profile must write its row there.

`removeReceived` runs in the same transaction that records a leg (Received objekts in `packages/api/docs/offers.md`).

A party on an unapplied `address_map` entry is never judged (`runSkips`), so a refused entry cancels nothing while it waits.

A leg the receiver marked received (`offer.confirmLeg`) is closed with `verified_at` and no `tx_hash`, and reads as delivered.

## Held transfers

`fix-collection` replays the indexer's `pending_transfer` rows once Cosmo returns the metadata. It replays a token only when every held row is at or below `squid_processor.status`, and applies only final `transferability_update` rows: a write from a hot block would survive a reorg. A held row pins the verifier's `seenUntil` (`trade-verifier/indexer-head.ts`), so until the replay runs every trade and the staff console read the indexer as behind; hence every 5 minutes.

## Trade post drift

`script/trade-post-drift.ts` checks the `trade_post` invariants; read-only, exits 1 on any.
