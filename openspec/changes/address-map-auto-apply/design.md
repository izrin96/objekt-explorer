# Design

## Context

Facts read on 2026-12-09; check the code or the database before trusting a number.

- **Who writes an entry.** The indexer, for the first re-mint of an owner that is in no entry (`apps/indexer/src/main.ts`, `decideRemint` kind `map`): source `remint`, `applied_at` null, and the objekt's owner moves with no transfer row. The web, when a nickname refresh finds the same Cosmo account at a new address (`packages/api/src/services/profile-move.ts`): source `refresh`, after it has already moved the profile, its lists, pins and locks.
- **What applying means.** `TARGETED_SQL` in `apps/worker/src/lib/address-rewrite.ts`: four indexed updates per entry (`transfer."from"`, `transfer."to"`, `objekt.owner`, `vote."from"`) and a stamp, one transaction. `runApp` in `apps/worker/src/script/apply-address-map.ts`: one app transaction over `user_address`, `lists`, `pins`, `locked_objekts`, `address_link_event`, unverified `trade_leg` rows and `cosmo_session`, planned by the pure functions in `lib/address-rewrite-app.ts`.
- **Why the indexer was stopped.** `base-chain-migration` design.md: the indexer's batches are SERIALIZABLE and read `address_map`, so a concurrent targeted apply was ruled out without being tried. `@subsquid/typeorm-store` 1.9.2 retries a batch three times on SQLSTATE 40001 (`lib/database.js`, `submit`), and the handler runs again inside the retry.
- **Hot blocks.** The indexer runs with `supportHotBlocks: true` and `RPC_FINALITY` (60 blocks unless set). A change in a block above `squid_processor.status.height` is logged in `squid_processor.hot_change_log` (`change` jsonb: `kind`, `table`, `id`, and for an update or delete the row's previous `fields`) and undone from there when the block is dropped. Production held 43 hot blocks and 106 log rows when read.
- **The verifier.** `runTradeVerifier` runs every 2 minutes, on transfers and on accepts, under the Valkey lock `trade-verifier:lock`. `offerUpkeep` (`job/trade-verifier/offer-upkeep.ts`) cancels an open offer when an item's objekt is with neither the giver's nor the receiver's `user_address` rows. Leg matching reads `trade_leg.from_addresses` and `to_addresses`, a snapshot taken at accept.
- **The mismatch an unapplied entry makes.** A `remint` entry: the re-minted objekts are under A2, the profile and legs under A. A `refresh` entry: the profile is under A2, the objekts not yet re-minted under A. Either way the verifier's "held by the giver" test fails.
- **Volume.** 8 entries in 6.5 hours on 2026-12-09. The 81 applied that morning changed 177,607 transfer sides, 860 objekts and 387 votes, so one entry can touch thousands of rows.

## Goals / Non-Goals

**Goals:**

- Late entries reach both databases with nothing stopped and no person involved.
- An unapplied entry costs nobody an offer or a trade.
- One code path for the job and the script.

**Non-Goals:**

- Correcting an entry that is wrong. The job trusts an unapplied entry as the manual run does.
- Making the indexer's rollback of a map insert work.
- Rewriting `list_event_outbox` or `pending_transfer`.

## Decisions

### 1. A cron job that holds the verifier's lock

`job/address-map/` (tag `address-map`), every 5 minutes and on startup, registered inside `if (indexerWrites)` with `safeRun(tag, job, { lock: false })`. The run takes `trade-verifier:lock` through `withRedisLock`, so an apply and a verifier run never overlap: the verifier never reads a profile already moved with history not yet moved, and the app step's write of open `trade_leg` rows never crosses a verification. A run that does not get the lock does nothing and the next tick tries again. A verifier run that meets the lock is skipped as it is for another replica, and its 2-minute cron picks up.

A run that finds no unapplied entry costs one indexed read (`idx_address_map_unapplied`) and logs nothing.

Rejected: applying as the first step of every verifier run. The verifier fires on every burst of transfers, and an entry with thousands of rows would sit in front of each verification.

### 2. Per entry: the app first, then the indexer and the stamp

For each entry, in `created_at` order, at most 20 a run:

1. One app transaction, the shape `runApp` has today (`lock_timeout` 10 s, the same `LOCK TABLE … IN SHARE ROW EXCLUSIVE MODE`), planned for this entry only.
2. One indexer transaction: `TARGETED_SQL`, then `STAMP_ONE_SQL`.

`applied_at` therefore means "both databases hold it". If step 1 fails, nothing changed and the entry is retried. If step 2 fails after step 1 committed, the next run plans step 1 again, finds nothing to change, and runs step 2. The verifier skip of Decision 5 covers the gap, since the entry is still unapplied.

The table locks are held for one entry's rows, read and written from the worker beside the database, not for the 15-minute read the full run needs from outside the VPS.

Rejected: the indexer first. A failure would leave history moved and the profile not, with the entry unstamped but the verifier's skip still holding; correct but it shows a person's history under a wallet with no profile for longer.

### 3. Planned for one entry, with its neighbours as context

The plan for entry A → A2 reads from `address_map`: every entry whose `base_address` is A2 (to see a shared wallet) and whether A2 is itself a key (a chain). It then reads the app rows at A and A2 only and calls `planProfiles`, `planTokenRows`, `planLists`, `rewriteAddresses` and `sessionAction` with that small map. An entry `planProfiles` skips (`shared-target`, `both-linked`) and a chained entry get no step 1 and no step 2: they stay unapplied in both databases. This closes the trap of 2026-12-09, where the indexer run applied what the app run skipped.

A mapped `cosmo_session` that is live needs `COSMO_SESSION_KEY`, with the script's guard that the key opens at least one live session. Without the key the entry is left for a later run and counted.

The DB code moves out of the script into `job/address-map/apply.ts`; the script's `--app` gains `--unapplied`, which calls it for each unapplied entry, and its `--indexer --targeted` calls the same per-entry function. The full `--app` (every entry) and `--bulk` stay as they are.

### 4. An entry waits while the hot change log names its Abstract address

Before an entry is taken, the job reads `squid_processor.hot_change_log` once per run and holds any entry whose `abstract_address` appears in a row's `change`: as the `id` of an `address_map` insert, or as the previous `owner` of an objekt the indexer changed in a hot block. Both would be put back by a rollback after the job had stamped the entry: the first would delete an entry whose history is already rewritten, the second would restore an objekt to the Abstract owner with nothing left to move it. A `refresh` entry is never in the log and is taken at once.

With `RPC_FINALITY` at 60 blocks the wait is seconds to a few minutes.

Rejected: a block column on `address_map` compared with `squid_processor.status`. It needs an indexer model change and a migration, and does not cover the objekt case.

### 5. The verifier skips parties with an unapplied entry

At the start of a run the verifier reads every unapplied entry (both columns) into a set of pending addresses. It is tens of rows at most.

- `offerUpkeep`: an offer with an item whose holders or receivers include a pending address is left out of the moved and not-transferable cancels and of the sent marks. Its expiry is untouched.
- Trades: a trade with an open leg whose `from_addresses` or `to_addresses` include a pending address is left out of the run whole: matching, stuck, away, wrong copies, reminders and expiry.

The rule is pure (`lib/pending-parties.ts`: pending set, offers and legs in; ids to skip out) and tested. A run logs the skipped counts at `debug` and adds them to the heartbeat.

Rejected: treating A and A2 as one holder while the entry is unapplied. It needs the alias in every place that compares an owner with a party, including the send matching by receiver; skipping is one filter at the top and errs toward doing nothing.

### 6. Running beside the indexer

The job's indexer transaction is READ COMMITTED with `lock_timeout` 10 s and no statement timeout. Where it meets a batch:

- The batch wrote a row first: the job waits for the row lock, then re-reads the row and updates it if it still holds A.
- The job wrote a row first and the batch, on an older snapshot, writes the same row: the batch fails with 40001 and the store runs it again, now reading A2. `decideRemint` then returns `skip` for an objekt already under A2.
- The indexer never writes A into a new row once the entry exists: a transfer from A's objekt is written from `baseOf` (A2).

A lock timeout or any other error rolls the entry back and leaves it for the next run, with one `warn` per run.

## Risks / Trade-offs

- [More than three 40001 retries in a row crash the indexer, and swarm restarts it] → the job holds row locks for one entry at a time; task 4.2 measures retries on a local run before production.
- [An entry the job refuses keeps its parties' trades unjudged for good, expiry included] → reported hourly at `warn` with the entry count; the owner settles it as `apps/worker/AGENTS.md` (Chain move) describes. Zero such entries exist today. The owner chose this over a skip that ends after 7 days (2026-12-09): a hanging trade can be seen and fixed, a wrong cancel cannot.
- [The app step's table locks block web writes to lists, pins and profiles for its length] → one entry's rows, `lock_timeout` 10 s, retried next run.
- [A cached profile keeps the old address until its cache entry expires] → the full run has the same gap; task 2.4 reads which Redis keys hold a profile's address and clears them for an applied entry if any do.
- [The verifier reads the pending set, then an entry is added and its objekts move within the same run] → the entry cannot be applied during that run (the lock), but its re-mint can land. The offer-upkeep read of owners happens after the set is read, so the set is read again just before the cancels are written and the skip applied to both.
- [A wrong entry is applied without a person seeing it] → same as the indexer's own `remint` rule today; the pairing flaw of the bulk build (two sampled tokens) does not apply to an entry made from a mint event.

## Migration Plan

1. Ship the worker with the job off behind `ADDRESS_MAP_AUTO_APPLY` (unset is off), and the verifier skip on. The skip alone is safe: with no unapplied entry it changes nothing.
2. Owner sets `ADDRESS_MAP_AUTO_APPLY=on` and restarts the worker once at least one unapplied entry exists, then checks that entry in both databases.
3. Rollback: unset the variable. Entries wait, the skip protects their offers, and the manual run still works.

## Open Questions

- Whether `RPC_FINALITY` is set in production (the service has the variable; its value was not read).

## As built

**Verifier skip (group 1, 2026-12-09).** `lib/pending-parties.ts` holds the rule; `job/trade-verifier/pending.ts` reads the unapplied entries. A trade is held when any open leg names a pending address in its accept-time snapshot or in its parties' current `user_address` rows, since a `refresh` entry moves the profile before the legs. Held trades go into `runSkips(held)`, which every later step of the run already asks (`settleCopyDeadlines`, `expireStalls`, `remindStalls`), so no step needed its own filter. Their legs are left out of `matchOpenLegs`, so a transfer they would have taken can go to another trade's leg in that run.

The pending set is read twice in a run with legs (before the legs are matched and again after) and once in `offerUpkeep`, after it reads the objekts' owners. One read after the indexer reads is enough for a `remint` entry, which commits with the re-mint that moved the objekts. A `refresh` entry is written a moment after its profile move, in another database, so a run that reads the profile in that moment can still judge it; the window is one insert long.

Not covered, on purpose: the web's own checks at a person's action (`cancelTrade`'s "already sent" refusal, the item verdicts at accept). They refuse or allow one request and end nothing on their own.

Read-only on production with the rule's own code (1,911 open offer items, 66 open legs): with the 2 entries unapplied at the time, 0 offers and 0 trades held; with no entry, 0 and 0; with the applied entry of wallet `0xac19…b9ff` treated as unapplied, offers 20517, 20878, 21122, 21128, 21130 and 21685 held, which are that account's open offers, five of them the ones wrongly cancelled that morning.
