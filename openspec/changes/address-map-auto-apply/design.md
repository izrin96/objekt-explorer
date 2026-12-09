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

**Per-entry apply and the job (groups 2 and 3, 2026-12-09).** `job/address-map/apply.ts` holds the writes the script and the job share: `applyIndexerEntry` (the former `--indexer --targeted` transaction), `rewriteApp` (the former body of `--app`, returning its plan and counts and printing nothing) and `applyEntry`, which is Decision 2 for one entry. `applyEntry` refuses a shared Base wallet from one count over `address_map`, applied entries included, before it reads the app; it then runs `rewriteApp` with a one-entry map, so the entry's neighbours never enter the plan and no neighbour is written. The client type comes from `@repo/db/pool`, which now re-exports pg's `PoolClient`, since the worker does not depend on `pg`.

`lib/address-map-pick.ts` is the rule of Decision 4: an entry waits while any row of `squid_processor.hot_change_log` contains its Abstract address, read as text. The cap of 20 is applied by the job, and counts the entries a run writes or fails on, not the ones it refuses or leaves waiting for a key. Refused entries stay unapplied with no time limit and are read oldest first, so a cap that counted them would stop the job for good once twenty had gathered. Each refused or waiting entry still costs one plan per run, under the verifier's lock. As first built that plan ran inside the write transaction and its seven-table lock; the review below changed it to plain reads.

`job/trade-verifier/lock.ts` holds the lock key and its timings for both jobs. The job is registered at minutes 4, 9, 14 and so on, and on startup, only with `indexerWrites` and `ADDRESS_MAP_AUTO_APPLY=on`; any other non-empty value but `off` warns once per start.

Redis (task 2.4): no key holds a profile's address. The only keys by address are a 60-second "nickname missing" mark and a check claim, and both expire on their own, so an applied entry clears nothing.

Read-only on production, 2026-12-09: `--indexer --targeted` prints as it did before the move (2 unapplied entries; 93 transfer sides and 1 objekt would change). `--app --unapplied` plans each of the two entries on its own (one moves a profile, the other changes nothing in the app). Three entries applied that day (two `remint`, one `refresh`) plan no change in any app table. Nothing was written.

**Local proof (tasks 4.1 and 4.3, 2026-12-09).** Two scratch databases in the local Postgres 18 container: `aa_scratch_app`, a copy of the local app database, and `aa_scratch_indexer`, production's schema (a schema-only dump, so every production index is there) holding one account's rows from a read-only export: the unapplied `remint` entry of wallet `0xab9a…5076`, its 76 transfers, the 41 objekts they name and their 35 collections. The app copy held that account's profile; two lists, two pins, two locks, one link event and one open leg were pointed at the address for the run. The job ran through a runner that refuses any target but a local `aa_scratch_` database.

- 4.1: one run logged `Applied 1 entry: 70 transfer sides, 0 objekts, 0 votes; 1 profiles, 2 lists, 1 open trade legs`. After it no row of either database held the Abstract address: the profile, lists, pins, locks, link event and leg were at the Base address, as were all 76 transfers, and `applied_at` was set. A second run logged nothing and changed nothing. The account's objekts were already at the Base address (the re-mint moved them) and it has no votes, so a second entry with one objekt put back under its old address proved the objekt write (`1 objekts`). The vote statement is the one the cutover's targeted runs used, unchanged, and was not run here.
- 4.3: an entry onto the Base wallet of the applied one came back `refused shared-target`, and an entry between two profiles linked to different accounts `refused both-linked`. Both stayed unapplied, the three profiles' rows were byte-identical before and after, and the run's `warn` counted 2. An entry named by a `hot_change_log` insert row waited and was counted at `debug`.
- An entry whose addresses are not lowercase never reaches a plan: `eligibleEntriesSql` reads it as malformed, so the job counts it as refused. The indexer and the web both write lowercase.

**Beside the indexer (task 4.2, 2026-12-09).** The local indexer build ran on `aa_scratch_indexer` from Base block 68,095,229, the block that re-minted the account's six objekts, through a public RPC endpoint, with Cosmo's metadata fetch pointed at a dead proxy so every unknown token was held and Cosmo was never called. The scratch state was put back before each run: the six objekts under the Abstract address, 70 transfer sides at it, the entry unapplied.

- Forced: a transaction held the job's objekt update open for 9 s while the indexer processed the block. Postgres logged one `could not serialize access`; the indexer retried the batch, logged no warning and went on past the block. All six objekts ended at the Base address.
- Timed, six runs: the real job was started 0.1, 0.4 or 0.8 s after the indexer's batch had read its objekts, so the job committed inside the open batch. Every run: one serialization error, one silent retry, no `lock timeout`, the indexer past the block, six objekts and all 76 transfers at the Base address, the entry stamped.
- Untimed, six runs (three with the entry present, three where the indexer creates it): no overlap and no error. With the entry present the job finishes before the indexer's first batch opens; without it the job applies the entry on its next pass after the indexer commits it. Two of the six ended before the endpoint answered, so the indexer processed nothing in them.

So an overlap costs the indexer one retry of one batch, out of the three the store allows, and leaves no objekt under the Abstract address. The store does not log the retry; Postgres's error log is where it shows. Not covered: a batch that overlaps the job more than three times in a row, which would need three entries of owners in the same batch to be applied one after another inside one batch's lifetime.

**Deploy note (task 5.1).** For the owner, each step theirs to run:

1. Deploy the worker with `ADDRESS_MAP_AUTO_APPLY` unset. The job stays off; the skip is already live. Only the worker needs deploying: the `packages/db` change is a type-only export.
2. When `SELECT count(*) FROM address_map WHERE applied_at IS NULL` is above zero, run the dry run from outside the VPS: `PGOPTIONS='-c default_transaction_read_only=on' bun run --env-file=../../.env src/script/apply-address-map.ts --app --unapplied`. It prints the plan for each entry and what it would refuse.
3. Set `ADDRESS_MAP_AUTO_APPLY=on` on the worker and restart it. The startup run applies up to 20 entries and logs one `[address-map] Applied …` line.
4. Check one applied entry read-only: no `objekt.owner`, `transfer."from"`/`"to"` or `user_address.address` equal to its Abstract address, and `applied_at` set.
5. Watch for the hourly `warn` that counts refused entries; each needs a decision (Chain move in `apps/worker/AGENTS.md`).
6. To turn it off, unset the variable and restart. Entries wait and the skip keeps their offers and trades unjudged.

**Independent review (2026-12-10).** A review of the job before it was switched on found one fault that would have damaged other jobs, and seven smaller ones. All are fixed in `job/address-map/`, `lib/address-map-pick.ts` and `lib/redis-lock.ts`:

- `rewriteApp` opened its transaction and took the table lock before its `try`, so a lock timeout left the pooled app connection in an aborted transaction, and the job released it to the pool every worker job reads through. `BEGIN` now sits inside the `try`, a failed `ROLLBACK` no longer hides the first error, and the run destroys both clients after any failed entry. Checked on a local copy: with `lists` locked by another session the rewrite failed at 10 s with `lock timeout`, and the same client answered the next query.
- `applyEntry` plans every entry with plain reads first and opens the write transaction only for one the plan accepts. The plan under the lock is judged again, since rows can change between the two.
- `withRedisLock` hands its job `stillHeld`, which refreshes the lock and reports whether this run still has it. The job asks before each entry and stops when it does not, so the verifier never runs beside a run that keeps writing.
- Failures are counted per entry in memory. At 3 failed runs in a row an entry is reported as an `error` once and sorted behind every other entry (`pickEntries`), so twenty failing entries no longer use up the cap.
- An entry whose old address is another entry's Base wallet is refused (`moved-again`): the account moved a second time on Base, and rewriting that address would rewrite real Base transfers. A Base wallet that was never an entry's target (an account created after the cutover) is not caught by this.
- An applied entry reports the rows it left: lists kept at the old address by a slug clash, sessions kept because the new address has one, and sessions marked dead. The summary line also counts pins, locks, link events and sessions.
- The indexer half is tried twice when the app half wrote rows. A second failure is `HalfAppliedError`, logged as an `error`; a later refusal of that entry is counted apart in the hourly line. The mark is in memory, so a restart forgets it.
- The job reads the unapplied count before it takes the lock and returns when it is zero. With entries to apply it tries the lock 6 times, 5 s apart, and warns once an hour when no try has succeeded for an hour.

Left as they were: the hot change log is read once per run, the shared-wallet count runs outside the indexer transaction, and `ADDRESS_MAP_AUTO_APPLY=on` with indexer writes off leaves the job off without a line. The new paths other than the lock timeout (a lost lock, a failing entry across runs, a half-applied entry) were not exercised against a database.

**First live run (2026-12-09 22:59 UTC).** The worker was deployed at `fc716162` with `ADDRESS_MAP_AUTO_APPLY=on`. A read-only dry run of `apply-address-map.ts --app --unapplied` beforehand listed 11 unapplied entries (10 `remint`, 1 `refresh`), none refused or waiting: 9 with one profile row to move, 2 with none, and no list, pin, lock, link event, open trade leg or Cosmo session among them. Their indexer rows, counted read-only, were 193 transfer sides, 1 objekt and no vote.

The job's startup run applied all 11 in under two seconds and logged `Applied 11 entries: 193 transfer sides, 1 objekts, 0 votes; 9 profiles, 0 lists, 0 pins, 0 locks, 0 link events, 0 open trade legs, 0 Cosmo sessions`, the dry run's numbers. Read afterwards: no unapplied entry, no transfer or objekt left at any of the 11 old addresses, no `warn` or `error` line from the worker, and no error or serialization line from the indexer in the 15 minutes around the run. The app database was not queried after the run; the 9 profiles are the job's own count.
