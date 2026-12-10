# Tasks

Every task ends with `bun run lint`, `bun run typecheck` and `bun run build`, each with `--filter=indexer`, passing. Nothing here runs against production: the root `.env` is production, and the indexer is never started locally with it.

## 1. The rule for a re-mint's value

- [x] 1.1 In `apps/indexer/src/mint-transferability.ts`, add the pure function of design Decision 3: from the stored value, the read (`readBlock`, `transferable`) and the token's changes, return the new value and whether it differs from the stored one, using `transferableAfterRead` over the changes at or before `readBlock`. Verify with new cases in `mint-transferability.test.ts`, one per spec scenario of "Transferability at a re-mint comes from the chain" that the function decides (stored open and read closed, stored closed and read open, agreeing read reports no difference, an earlier closing change beats an open read, a change after the read block is not consumed here): `bun test --filter=indexer` passes.

## 2. Re-mints read the chain

- [x] 2.1 In `apps/indexer/src/main.ts`, read re-mints with the chunk's mints: pass the whole chunk to `mintReads`. Verify with a `mint-transferability.test.ts` case that `mintReads` returns a re-mint's token with its block and hash, and that `planReads` puts a mint and a re-mint of one block in a single call.
- [x] 2.2 Load each chunk's Base changes for its re-mint tokens in one query (`TransferabilityUpdate` where `tokenId` is in the re-mint ids and `blockNumber > 0`), only when the chunk has re-mints (design Decision 3). Verify by reading the generated SQL in a local run of the unit under test or by code review against `idx_transferability_update_token_id`; state which in the task's completion note. Done by code review: the `where` is `tokenId IN (…) AND blockNumber > 0`, and it runs only when the chunk has re-mints.
- [x] 2.3 In the re-mint branch, before `decideRemint`'s result is acted on, set `existing.transferable` from task 1.1's function, add the token to `readBlocks` with the re-mint's block, and save the objekt on every decision when the value changed, `skip` included (design Decision 2). Ownership handling stays as it is. Verify by tracing the four decisions in the code against the spec scenarios "Re-mint the owner already holds", "Spun objekt given back", "Gridded objekt the old chain left transferable" and "Objekt the old chain had closed", and record the trace in the completion note; the branch has no pure seam beyond task 1.1's function, and tests cover pure modules only. Trace: the value is set before `decideRemint` runs, so `skip` (owner already holds it), `map`, `move` and `transfer` (spin → person) all save it through `objektBatch`; a re-mint to the spin address is left out (design Decision 6).

## 3. The change row and the parked re-mint

- [x] 3.1 When task 2.3 changed the value, insert a `TransferabilityUpdate` at the re-mint's block and transaction index with the mint's hash and `appliedAt` set; a re-mint that agrees inserts none (design Decision 4). Move the decision "row or no row" into task 1.1's function result so `mint-transferability.test.ts` covers both spec scenarios of "A re-mint that changes transferability is a chain change".
- [x] 3.2 A re-mint of a held token: confirm it keeps its read without new code (design Decision 5). Confirmed: such a token is not in `remints`, the held-mint branch stores the read unapplied, and `apps/worker/src/lib/pending-replay.test.ts` ("applies a held transferability change to a known objekt") covers the replay. No worker code changed.

## 4. Documents

- [x] 4.1 Update `apps/indexer/AGENTS.md`: Re-mints (a re-mint reads the chain; a changed value writes a change row; `skip` still saves a changed value) and Transferability at mint (the read covers re-mints; Base answers `false` for a token it has not minted, so a value exists only from the token's mint or re-mint block). `apps/worker/AGENTS.md` changes only if task 3.2 added worker code; otherwise state that it did not change. It did not change. Verify by `bun run check` passing at the root, which runs the structure test over the documents.

## 5. The chain check holds only gridded records

- [x] 5.1 In `apps/worker/src/lib/transferability-check.ts`, give `CosmoRecord` a `gridded` flag and make `cosmoHold` return `apply` for a record that is not gridded (design Decision 7); in `apps/worker/src/script/fix-transferability.ts`, read `cosmo_objekt.used_for_grid` with each record. Verify with a `transferability-check.test.ts` case for a non-gridded record with and without a newer change, the existing hold cases still passing as gridded records, and `bun run lint`, `typecheck` and `test` with `--filter=worker` passing. Update `apps/worker/AGENTS.md` (Transferability correction) to say only a gridded objekt's record holds.

## 6. The chain check sets what the indexer would

- [x] 6.1 In `apps/worker/src/lib/transferability-check.ts`, let `encodeAggregate3` take a selector, add `decodeMinted` and `settleMismatches` (design Decision 8); in `apps/worker/src/script/fix-transferability.ts`, read `ownerOf` at the pinned block for mismatches closed on chain and the latest Base `transferability_update` for mismatches open on chain, settle before tallying and applying, and print both counts. Verify with `transferability-check.test.ts` cases for an unminted token, a row closed by its latest change and a minted token with a closing change, and `bun run check` passing. Update the script header and `apps/worker/AGENTS.md` (Transferability correction).

- Archive `base-chain-migration` before this change: this change's delta modifies the requirement "A re-mint of a known objekt is not a mint", which that change adds.
- Deploy is the owner's step. After it, a read-only check on production: for re-mints indexed since the deploy, `objekt.transferable` equals `isObjektTransferable` at the current block for tokens with no later change.
- Before any `fix-transferability` apply: a fresh dry run with the settled script, read by the owner. Expected against the 2026-12-10 run: about 200,000 fewer "open in the database, closed on chain" rows.
