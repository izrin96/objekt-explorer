# Tasks

These rules hold for every task:

- **Git.** No task commits, pushes or uses `git stash`. A checkpoint is a WIP commit, made only with the owner's approval.
- **Production.** The root `.env` is production. Every production write is the owner's to approve, one step at a time. A production read uses `default_transaction_read_only=on` and never prints a connection string or secret.
- **"Checks pass"** means `bun run lint`, `bun run typecheck` and `bun run build` with `--filter=worker`, plus `bun run test --filter=worker` where the task adds a test.
- **Tests** cover pure modules only, never a database, Redis or Cosmo.
- **Comments** state only a non-obvious why.
- Read `apps/worker/AGENTS.md` (Chain move, Trade verifier, Logging, One run at a time) and `apps/indexer/AGENTS.md` (Re-mints) first.

## 1. Verifier skip

- [x] 1.1 Add `apps/worker/src/lib/pending-parties.ts`: from a set of pending addresses, the offer items (with holders and receivers) and the open legs (with `from_addresses`, `to_addresses`, trade id), return the offer ids and trade ids to skip (design Decision 5). Test: an address on either side of an entry, an offer with one pending item among several, a trade with one pending leg, an empty set, mixed-case addresses. Verify the tests and checks pass.
- [x] 1.2 In `job/trade-verifier/`, read the unapplied entries from the indexer at the start of `verifyRun` and again in `offerUpkeep` just before its cancels; leave the skipped offers out of the moved and not-transferable cancels and the sent marks, and the skipped trades out of matching, stuck, away, wrong copies, reminders and expiry. Offer expiry is untouched. Count skips into the heartbeat and log them at `debug`. Verify by reading each caller of `loadOpenLegs` and of the trade-expiry and reminder reads to confirm none judges a skipped trade, and checks pass.
- [x] 1.3 Verify read-only on production: run the verifier's reads through a script or a query with today's `address_map`, and confirm the skip set is empty when no entry is unapplied and names the right offers and trades for one entry taken from history (treat a recently applied entry as pending). Record the result in design.md under "As built".

## 2. Per-entry apply

- [x] 2.1 Move the per-entry indexer apply (`TARGETED_SQL`, `STAMP_ONE_SQL`, one transaction, `lock_timeout` 10 s) from `script/apply-address-map.ts` into `job/address-map/apply.ts` and call it from the script's `--indexer --targeted`. Verify the script's dry run prints the same output as before against production (read-only) and checks pass.
- [x] 2.2 Add the per-entry app apply to `job/address-map/apply.ts` (design Decision 3): read the entry's neighbours in `address_map`, the app rows at its two addresses, plan with the existing pure functions, and write in one transaction shaped like `runApp`. Return applied, refused (with the reason) or waiting (no session key). Add `--unapplied` to the script's `--app`, which runs it for each unapplied entry; a dry run plans and prints without writing and refuses a writable connection. Verify the dry run on production (read-only) for a recently applied entry plans no change, and checks pass.
- [x] 2.3 Add the pure rule for which entries a run takes to `lib/` (eligible, not named in the hot change log, oldest first, at most 20), with tests: an entry whose address is the `id` of a logged `address_map` insert, one that is a logged objekt's previous `owner`, a `refresh` entry, and the cap. Verify the tests and checks pass.
- [x] 2.4 Find which Redis keys hold a profile's address (`@repo/lib/server/user` and its callers). If any outlive a move, clear them for an applied entry the way `moveProfileAddress` or its caller does; if none do, record that in design.md under "As built". Verify by reading the code, and checks pass.

## 3. The job

- [x] 3.1 Add `job/address-map/index.ts` (tag `address-map`): under `trade-verifier:lock`, read the unapplied entries and the hot change log, pick with the rule of 2.3, and for each run the app apply then the indexer apply (design Decision 2). One `info` summary for a run that applied something (entries, rows per table), one `warn` per run with a count for failures, refused and waiting entries counted into an hourly heartbeat `warn`. Register it in `src/index.ts` inside `if (indexerWrites)`, every 5 minutes and on startup, with `{ lock: false }`, only when `ADDRESS_MAP_AUTO_APPLY=on`; add the variable to `.env.example`. Verify `src/import-boundary.test.ts` and checks pass.
- [x] 3.2 Export the verifier's lock key and options from one place so the job and the verifier cannot drift. Verify checks pass.

## 4. Local proof

- [x] 4.1 On a local app database and a scratch indexer database (never production; `.env.local`'s indexer is production read-only, so point `INDEXER_DATABASE_URL` at a throwaway `postgres:18` container loaded with one account's rows from a read-only export), insert an unapplied entry and run the job once. Verify: profile, lists, pins and an open trade leg at the Base address; `transfer`, `objekt` and `vote` hold no Abstract address for the entry; `applied_at` set; a second run changes nothing.
- [x] 4.2 On the same scratch database, run the indexer over a block range with re-mints while the job applies an entry of an owner in that range. Verify the indexer finishes the range, count its 40001 retries from its log, and confirm no objekt of that owner is left under the Abstract address. Record the numbers in design.md under "As built".
- [x] 4.3 Repeat 4.1 with a shared Base wallet and with two linked profiles. Verify neither database changes, the entry stays unapplied, and the heartbeat counts it.

## 5. Production and docs

- [x] 5.1 Prepare the deploy note for the owner: worker with the skip on and the job off; then `ADDRESS_MAP_AUTO_APPLY=on` once an unapplied entry exists; then read-only checks of that entry in both databases (design, Migration Plan). The owner runs each step.
- [x] 5.2 Update `apps/worker/AGENTS.md` (Chain move: late entries are the job's, the `--unapplied` mode, what refused entries are and how the owner settles them; Trade verifier: the skip) and `apps/indexer/AGENTS.md` (Re-mints: the worker writes `transfer`, `objekt` and `vote` while the indexer runs, and waits on the hot change log). State in the task note that no other `AGENTS.md` changed. Verify checks pass.
  - Done 2026-12-09: `apps/worker/AGENTS.md` (Chain move gains Late entries; Trade verifier gains the skip) and `apps/indexer/AGENTS.md` (Re-mints; its line saying `address_map` has no `id` column was stale and now states the generated column). No other `AGENTS.md` changed.
