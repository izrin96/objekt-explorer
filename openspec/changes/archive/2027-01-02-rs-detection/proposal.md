# Proposal

## Why

The reprint job misses some marks. In the sale's first 80 hours (2026-12-27 15:00 to 2026-12-30 23:00 UTC) 79,087 objekts were minted. Every doubtful one was checked against its receipt on Base, and about 23 marks are missing:

- 1 Double bought after a spin that broke, which the rule took for the spin's result.
- 7 Specials whose grid was not found: Cosmo can lock several grids in one transaction, and a Special can come more than 60 seconds after its lock.
- 14 Firsts delivered 11 hours after their season's day ended.
- 1 First that came 32 minutes after its spin.

## What Changes

- A Double, and what arrives with it, is never taken for a spin's result.
- One transaction's locks are split into its grids. Specials and grids are paired in time order by the smallest gaps, up to 2 minutes.
- For a First or Double that nothing explains, the job reads the mint's receipt. With COMO it was bought, and is a reprint up to 7 days after the whole sale. Without COMO it was spun, and follows the owner's latest spin of the hour before that has no result.

## Non-goals

- Spin results in Activity, which keep their own pairing (`packages/lib/src/spin-pairing.ts`).
- Asking for the receipt of every mint paired with a spin. In these 80 hours it would have changed no other mark.
- A spin's result that comes more than 10 minutes late while its own season is on sale. It still counts as bought.
- Storing COMO per mint. That needs the indexer and a migration.

No route changes. The marks show wherever an RS mark shows today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-reprints`: late purchases and late spins, Doubles, and which grid a Special came from.

## Impact

- `apps/worker`: `lib/reprint-rule.ts`, `lib/reprint-db.ts`, and new `lib/como-paid.ts` and `lib/chain-rpc.ts`. No migration, no new variable.
- `script/reprint-report.ts` walks the new rule as it is.
- `docs/objekts.md` and `apps/worker/AGENTS.md`.
