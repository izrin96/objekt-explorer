# Proposal

## Why

When Cosmo re-mints a known objekt on Base, the indexer keeps the transferability it stored from Abstract and reads nothing from the chain. Base's value is the better one: of 134,359 re-minted objekts that connected Cosmo accounts reported on (2026-12-10), the two chains disagreed on 413, and Base matched Cosmo on all 413, mostly gridded objekts Abstract had left transferable. About 530,000 objekts of accounts Cosmo has not moved yet will still be re-minted, and each would carry Abstract's value across.

## What Changes

- A re-mint of a known objekt reads `isObjektTransferable` at the re-mint's block, in the same per-block read new mints already use, and the objekt takes that value. This holds whatever the re-mint does to ownership: same owner, the owner's new wallet, or a different person. The one exception is a re-mint to the spin address, which keeps its stored value.
- A read that changes the stored value is recorded as a transferability change at the re-mint's block, so everything that already reasons from chain changes (the worker's Cosmo-read guards, `fix-transferability`'s holds) sees it as a newer chain fact.
- A transferability change on Base at or before the re-mint's block can only turn the read not transferable, the rule new mints follow. Changes recorded on Abstract no longer count against the read.
- A re-mint of a token with a held transfer carries its read with it. The held-mint path already does this; no code changes for it.
- A failed read stops indexing at that block and retries, as for a mint.
- `fix-transferability` sets what the indexer would: it holds a Cosmo-confirmed value only for a gridded objekt, leaves a token Base has not minted as it is, and keeps a row closed when its latest Base change closed it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `indexer-objekts`: a re-mint of a known objekt no longer keeps its stored transferability; it takes the chain's value at the re-mint's block. The requirement being changed, "A re-mint of a known objekt is not a mint", is added by `base-chain-migration`, which is live but not archived, so that change is archived before this one.
- `worker-cosmo-objekt-data`: "The chain check never reverts a Cosmo-confirmed value" narrows to values of gridded objekts.

## Non-goals

- Objekts already re-minted. `apps/worker/src/script/fix-transferability.ts` corrects their stored values; running it is the owner's step.
- Metadata, serial, mint time and received time at a re-mint: unchanged, a re-mint is still not a mint.
- cosmo-spin's objekts: they stay not transferable in the database while the chain reports them transferable, as today. A re-mint to the spin address does not take the chain's value, and the worker's `cosmo-spin` job is unchanged.
- Which side wins between Cosmo's reads and the chain: the worker's existing rules stand.
- No web route changes.

## Impact

- `apps/indexer/src/main.ts`: re-mints join the chunk's chain read; the re-mint branch sets `transferable` and records a change row when the value moved.
- `apps/indexer/src/mint-transferability.ts` and its test: the pure rule for a re-mint's value.
- `apps/indexer/AGENTS.md` (Re-mints, Transferability at mint).
- RPC: one more `eth_call` per block that holds a re-mint (1 to 2 re-mints a day now).
- `apps/worker/src/lib/transferability-check.ts` (`cosmoHold`) and its test, `apps/worker/src/script/fix-transferability.ts`, `apps/worker/AGENTS.md`.
- No schema change, no migration, no web or worker job change.
