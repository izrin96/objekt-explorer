# Proposal

## Why

Cosmo re-mints an account on Base when it gets to it, not all at once, so `address_map` keeps gaining entries after the cutover: 81 in the first hours of 2026-12-09, then 8 more between 03:00 and 09:30 UTC (5 `remint`, 3 `refresh`). Until an entry is applied, that person's re-minted objekts sit under the Base wallet while their history, profile, offers and trade legs sit under the Abstract address.

Applying an entry is manual today: the owner stops the indexer, runs `apply-address-map --indexer --targeted --apply`, then `--app --apply`, which reads all 633,000 entries for 15 minutes. Meanwhile the trade verifier, which runs every 2 minutes, reads the person's offered objekts as moved and cancels their open offers, and a cancel is final. No offer was lost this way on 2026-12-09 (the 9 `token_moved` cancels after the worker's first run touch none of the 8 late accounts), but nothing prevents it, and the same misread cancelled 6 offers through wrong map entries that morning.

## What Changes

- A worker job applies late map entries on its own, every 5 minutes, with the indexer, the worker and the web all running: the app database first, then the indexer history, one entry at a time.
- The job waits for an entry the indexer could still roll back, and leaves alone an entry the app rewrite refuses (a Base wallet shared by two entries, two profiles linked to different accounts, a chained entry). Those stay unapplied in both databases and are reported, so the two databases never disagree about an entry again.
- The trade verifier does not judge an offer or a trade leg while a party's address is in an unapplied entry: no cancel, no "objekt left" note, no break. It judges them again once the entry is applied.
- `apply-address-map --app` gains a mode for unapplied entries only, sharing the job's code. The full `--app` run stays for a correction of old entries.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `chain-address-migration`: late map entries are applied without anything stopped, and an unapplied entry never reads as a moved objekt. The capability is added by `base-chain-migration`, which is archived before this change.

## Impact

- `apps/worker`: a new job under `src/job/address-map/`, registered in `src/index.ts` behind `indexerWrites`; `src/job/trade-verifier/` (offer upkeep and leg matching skip parties with an unapplied entry); `src/script/apply-address-map.ts` calls the shared code; pure rules in `src/lib/` with tests.
- Indexer database: the job writes `transfer`, `objekt`, `vote` and `address_map.applied_at` while the indexer runs, and reads `squid_processor.hot_change_log`. No schema change, no migration.
- App database: the same tables the `--app` run writes today. No schema change.
- Environment: `ADDRESS_MAP_AUTO_APPLY=on` turns the job on (worker only; unset is off). The verifier's skip is always on.
- Routes: none. Profile, offer and trade pages show a late account under one address a few minutes after its re-mint.
- `apps/worker/AGENTS.md` and `apps/indexer/AGENTS.md`: the "stop the indexer, stop the worker" rule for late entries is replaced by the job's rules.

## Non-goals

- Old entries that are wrong are still corrected by hand; the job reads unapplied entries only.
- Entries the job leaves alone are reported, never resolved.
- `list_event_outbox` and `pending_transfer` rows holding a mapped address stay as they are, as in the manual run.
- The 99,000 wallets Cosmo has not re-minted keep their Abstract address until their entry appears.
- No change to how the indexer writes an entry, and no fix for the hot-block rollback of a map insert (`apps/indexer/AGENTS.md`, Re-mints).
