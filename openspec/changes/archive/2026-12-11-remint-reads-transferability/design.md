# Design

## Context

`apps/indexer/src/main.ts` treats a Base mint of a recorded token as a re-mint (`remints`, decided by `decideRemint`). Re-mints are filtered out of the chunk's chain read (`mintReads(chunk.filter(… !remints.has(j)))`), and the re-mint branch never touches `objekt.transferable`.

What the 2026-12-10 study measured (read-only, both chains, 460,844 objekts):

- Base answers `false` for a token id it has not minted, without failing. Only a token that exists on Base has a value. A re-mint's block is the first block where it does.
- For objekts minted on both chains with a connected account's Cosmo read (134,359): Abstract and Base disagreed on 413. 284 were gridded objekts Cosmo calls not transferable that Abstract left open and Base closed; 127 were closed by a Base change after the read; 2 were closed on Abstract and open on Base and in Cosmo. Base was right on all 413.
- In a 2% random sample, about 0.2% of re-minted objekts hold a stored value that differs from Base's (342 open in the database and closed on Base, 31 the other way, of 316,000).
- 601 objekts owned by the spin address were re-minted to people on 2026-12-07 and stayed not transferable in the database, since the spin job's value was kept.
- After the `address-map` job applies an entry, the account's remaining objekts already sit under the Base wallet, so their later re-mints take `decideRemint`'s `skip`. That is the common path for late re-mints.

Abstract heights are stored minus 100,000,000 (`packages/db/AGENTS.md`, Indexer data), so every Abstract change has a negative `block_number` and every Base change a positive one.

## Goals / Non-Goals

**Goals:**

- Every re-mint leaves `objekt.transferable` equal to what Base holds for the token, under the same rules a new mint follows.
- The value change is visible to the readers that compare chain changes with other sources.

**Non-Goals:**

- Correcting objekts re-minted before this ships (`fix-transferability`, see proposal Non-goals).
- Reading the app database from the indexer.

## Decisions

### 1. Re-mints join the chunk's existing read

Stop filtering re-mints out of `mintReads`. `readTransferability` already makes one Multicall3 call per block, pinned by block hash, and throws on a failed or malformed entry, which is the retry the spec asks for. No new RPC path.

Alternative: correct re-minted objekts later with `fix-transferability`. Rejected: it leaves a wrong value on the site for as long as nobody runs the script, and the script cannot tell a fresh re-mint from an old row.

### 2. The read applies on every decision, including `skip`

The value is set before `decideRemint`'s result is acted on, so `skip`, `map`, `move` and `transfer` all take it. `skip` currently `continue`s without saving the objekt; with a changed value it saves it. Ownership handling is untouched.

Alternative: read only when ownership changes. Rejected: `skip` is the common late path (Context), and it would miss most of the 530,000.

### 3. One pure rule, shared with new mints

`mint-transferability.ts` gains a function that takes the stored value, the read, and the token's changes, and returns the new value and whether it differs from the stored one. It calls `transferableAfterRead` with the Base changes at or before the re-mint's block. Tested in `mint-transferability.test.ts`.

The Base changes come from two places: one query per chunk that has re-mints (`transferability_update` rows for the re-mint token ids with `block_number > 0`, served by `idx_transferability_update_token_id`), and the batch's own parsed changes, which are not stored until after the transfers are handled. Abstract rows are left out by the predicate and again by the function; they are the values the read replaces. Taking the batch's changes into the value keeps decision 4's row equal to what the objekt ends up holding.

The re-mint's token id is also put in `readBlocks`, so a change in the same batch is ordered against the read by `handleTransferabilityUpdates` instead of being applied over it blindly. Without this, an older change in the same batch would overwrite a newer read, since updates are handled after transfers.

Alternative: let the read win outright over earlier Base changes. Rejected: no case on Base needed the "earlier false wins" rule so far (1,093 fresh never-moved objekts with a closing change all read closed), but new mints keep the rule, and two rules for the same contract call invite a mismatch. The query costs one indexed lookup per chunk with re-mints.

### 4. A changed value writes a `transferability_update` row

When the new value differs from the stored one, insert a `TransferabilityUpdate` at the re-mint's block and transaction index, with the mint's hash and `appliedAt` set. Held mints already record their read this way (`heldMintUpdates`).

This is what makes the worker agree without a code change: `judgeTransferable` refuses a Cosmo read when a change sits above the read's `chain_height`, and `fix-transferability`'s `cosmoHold` lets the chain win over a `cosmo_transferable` record once a change is above the record's height. Without the row, a value the worker wrote from an old Cosmo read would be re-applied over the re-mint's.

A re-mint that agrees writes no row: 99.8% agree, and a row per re-mint would add 530,000 rows that say nothing.

Alternative: a new column or table for "value set at re-mint". Rejected under the project rule to prefer an existing store: the update table is the chain-change log every reader already consults.

### 5. A re-mint of a held token needs no new code

A token with a held transfer is left out of `remints` (`!heldIds.has(...)`), so its Base mint takes the held-mint path, which already stores the read as an unapplied `TransferabilityUpdate` (`heldMintUpdates`). The worker's replay applies it, latest change winning (`lib/pending-replay.ts`, covered by "applies a held transferability change to a known objekt"). The `park` test inside the re-mint branch cannot fire: `createHold` parks only a token already held or one that is neither known nor resolved, and a re-mint is always known. It is left as it was.

The first draft added a row in that branch; the review showed the branch is unreachable, so the addition was removed.

### 6. A re-mint to the spin address keeps its stored value

The spin address's objekts are not transferable in the database and transferable on chain by design, kept so by the worker's `cosmo-spin` job. A re-mint to the spin address therefore skips the rule: the value is not set, no row is written, and the token is not added to `readBlocks`. An objekt a person held that is re-minted to the spin address stays as stored until the job closes it, as after any send there. A re-mint from the spin address to a person takes the chain's value, which fixes the stuck case in Context.

Alternative, the first draft of this decision: write the chain's value and let the job close it again. Rejected while implementing: every re-mint of an objekt the spin address already holds would flip the value to transferable, write a change row, and be flipped back minutes later, for a pool of about 800,000 objekts.

### 7. The script holds only gridded records

`cosmo_transferable` gets a row for every read the worker wrote or found matching (`confirmationOf`), gridded or not: on 2026-12-11 production held 74,760 gridded closed records, 59,459 open ones, and 1,708 closed ones not used for a grid (1,437 `challenge-reward`, 271 `welcome-objekt`). `cosmoHold` held any record that disagreed with the chain, so the script kept a non-gridded objekt closed where the indexer, which cannot see the app database, takes the chain at a mint or a re-mint.

`weighCosmo` now left-joins `cosmo_objekt` and passes `used_for_grid` as the record's `gridded`; `cosmoHold` returns `apply` for a record that is not gridded. A record with no `cosmo_objekt` row counts as not gridded. The worker already writes "not transferable" only for gridded reads (`judgeTransferable`), so the script's exception is now the worker's.

The dry run of 2026-12-10 held 0 records, so no value changes today because of this.

Alternative: stop saving records for non-gridded matches. Rejected: the records are kept for good by spec ("Cosmo-confirmed transferability is kept for good") and `cosmo-objekt-plan.ts` reports on them.

### 8. The script skips unminted tokens and keeps an earlier close

Two cases where the script's read at block B said something the indexer never writes:

- **A token Base has not minted.** `isObjektTransferable` answers `false` for it, so the dry run of 2026-12-10 counted about 200,000 open objekts of accounts Cosmo has not moved as "closed on chain". For each mismatch that is open in the database and closed on chain, the script now calls `ownerOf` at B through the same Multicall3; a failed call means not minted, and the row is left as it is and counted. A failed RPC call counts its tokens as skipped. Only those mismatches are asked, so a pass makes a few hundred extra calls, not one per page.
- **A row closed by its latest Base change.** The indexer lets a change at or before the read block turn a value only to `false` (`transferableAfterRead`). For each mismatch that is closed in the database and open on chain, the script reads the token's latest `transferability_update` with a Base height at or below B; when it says not transferable the row stays closed and is counted. Abstract-era rows do not count, as in decision 3.

`settleMismatches` in `transferability-check.ts` holds both rules and is tested; the tallies and the Cosmo weighing see only what is left.

Alternative for the first: load only objekts with a Base `transfer` row. Rejected: a join against `transfer` for 16M objekts, where the chain answers for the few thousand that matter.

## Risks / Trade-offs

- [A re-mint read of `true` reopens an objekt the worker closed from a gridded Cosmo read] → Base reports every gridded objekt in the study as not transferable (74,753 of 74,753), so the read agrees. If one differs, decision 4's row marks the Cosmo record as older, and the account's next Cosmo read closes it again through the `untransferable` word.
- [More RPC calls if Cosmo moves the remaining accounts at once] → one call per block with re-mints, the same cost new mints have. The cutover's 16M re-mints ran without this read; a later bulk of 530,000 at Base's block rate is within `RPC_RATE_LIMIT`.
- [The RPC must serve `eth_call` at the re-mint's block] → already required for mints (`apps/indexer/AGENTS.md`, Resync scope).
- [A hot block holding a re-mint is reorged out] → Subsquid rolls the batch back, the decision 4 row with it, and the read is pinned to the block hash being indexed, so the re-indexed fork reads its own value.
- [A reset to an earlier `START_BLOCK` replays re-mints] → the replay reads each re-mint at its own block and writes the same values, but a re-mint that already agrees after the first pass writes no second row, and one that was changed by a later event may write a duplicate change row, as replayed transferability changes already do. Production does not resync (`apps/indexer/AGENTS.md`, Resync scope).

## Migration Plan

1. Archive `base-chain-migration` first: this change modifies a requirement that change adds.
2. Deploy the indexer. No schema change and nothing to backfill; the next re-mint takes the new path.
3. Rollback is the previous image. Rows written by decision 4 stay and are correct chain facts.

Verification on production after deploy is read-only: for re-mints indexed since the deploy, compare `objekt.transferable` with `isObjektTransferable` at the current block for tokens with no later change.
