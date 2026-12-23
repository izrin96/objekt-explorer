# Offline serials

Part of `apps/worker/AGENTS.md`, which points here.

## The model

- Modhaus reserves token-id ranges per **batch**. A collection has many non-contiguous batches; the serial runs continuously across them, and an unminted token inside a reserved range still consumes a serial, unless it was reserved for another collection (Confirmed serials).
- From Atom02 on, batches are whole **100-token blocks** separated by one to three foreign tokens. Earlier seasons are in `preBlockSeasons` (`@repo/lib/serial`); Atom01 is scattered and outside the model.
- Discovery sees only minted tokens, so `refineBatches` fills reserved gaps from the indexer and snaps lengths to whole blocks. Rediscovery still uses the Cosmo API: the indexer lacks token ids Cosmo assigned to another collection but never minted on chain, and an indexer-only rerun merged Atom02 batches across them.
- v1 serials are ground truth: an objekt minted before `V1_CUTOFF_MS` anchors its batch exactly. A batch with no anchor (all of Summer26) is an estimate.
- Manual anchors (`collection.serial_anchors`) are ground truth like v1 serials, which win on the same token. `computeOfflineSerials` / `computeOfflineSerialUpdates` take anchors as a required argument; only the holdout measurements pass `[]`.

## Confirmed serials

- `objektNo` from the authenticated Cosmo API is visible only to the holder, so it is trusted only through a connected account's own session, never read for another account's objekt.
- With `anchors` in `COSMO_OBJEKT_WRITES`, eligible `cosmo_objekt` reads pin batches like manual anchors. Cosmo's word alone never makes a read eligible: the chain must confirm the holder. An operator excludes one with `serial_eligible = false`, which later reads keep.
- `mergeAnchors` decides which reads count. A v1 serial keeps every read out of its batch. Beside a manual anchor the reads join when, in token order, serial minus token id never rises and each drop is at most 15 and fits in the tokens between that the collection has not minted, and no token drops below serial 1; else none of them does. Both can be right: Cream02 HaYeon 348A holds #38 on token 29519351 and reads from 29521735 up at 6 less, since 6 tokens in between take no serial. Never drop one to "fix" the other.
- Between two anchors of different counts the switch falls halfway, so those serials are a guess until a closer read arrives.
- A read used at another count than its manual anchor is reported as a **shift**, a read left out as a **conflict**; a mistyped manual anchor shows up as either. The code never resolves them; the owner does, with `script/serial-anchor.ts` or an exclusion.
- Every serial path takes the merged anchors from `loadConfirmedSerials`. A failed load fails the run with no fallback to manual anchors only, since alternating rewrites would move the same serials back and forth.
- The switch is read per process: run the serial scripts with the worker's `COSMO_OBJEKT_WRITES`, or a script drops the confirmed pins from what it rewrites. A change other than a new read (an exclusion, `anchors` toggled) reaches a collection at its next rewrite, so apply it with `refine-serial-batches.ts` under `APPLY=1`.
- `anchoredSerialIds` (`packages/api/src/services/objekt/serial-anchored.ts`) re-derives which ranges are pinned, so a change to what pins a range in `computeOfflineSerials` changes that query too.

## Anchor gaps

An anchored batch that starts at another serial than the batches before it add up to is an **anchor gap**: the measured error of those ranges. `script/anchor-gaps.ts` lists them. `closeAnchorGaps` closes a gap only when it is whole blocks and exactly one place explains it, which is why `fitRanges` takes the collection's rows and anchors. A collection closed this way has a non-blind holdout score, since its ranges used the anchors.

## Grids

- An "A" drop of a block season gives each member an equal **slot**. `fitDropGrid` fits the slot size from the whole drop and refuses a fit with another A drop of the same season and artist inside it (`DropRegion.siblings`): without that, a drop reserved member by member fits a too-wide slot by skipping its neighbours (Winter26 207A fitted 514 against a real 200).
- A drop with no grid, start-pinned and short of its roster (the largest other A drop of the season and artist), can take a **partial fit** (`fitPartialGrid`): members still to mint leave empty slots, the first minted member holds the first slot (else the start would move and the next run find it unpinned), another collection has minted 16 to 101 tokens before the start (else a separator inside that member's own slot would pass for the start; discovery stops there too), at least 5 members and half the roster have minted, and one slot size works for some count up to the roster, with no member's token in another of those slots. That size must be a multiple of 10: an odd one mostly means a separator beside the drop never minted. It ranks as a drop grid and is never marked.
- A **member run** is one member's back-to-back A collections in equal slots (`fitMemberRun`). Neither grid is sticky: a rediscovery that no longer fits falls back to discovered ranges, and `shiftedSerials` warns whenever a write moves serials already set.
- Anchors outrank grids.
- `collection.grid_fitted_at` is set only for a fit that is **start-pinned** (the token before the drop is another collection's mint) and **roster-complete**; marking the rest would vouch for ranges they don't hold yet. Those gates apply to the mark and the open-drop step, never to `fitDropGrid`.
- A fitted drop or run with no known serial is only as sure as the fit (Cream02 348A fits, yet HaYeon's slot starts 6 tokens before the grid's). Review grids with `script/drop-grid.ts`.

## Writes and the verifier

- Every path that rewrites a collection shares `fitRanges`, `storeRanges` and `rewriteSerials` in `job/serial-batches.ts`.
- The 15-minute drift pass matches recent mints against stored ranges in memory (`driftCandidates`), since a SQL join took 98 s. Its window covers mint times because the held-transfer replay inserts objekts late with their original mint time.
- Probing edge tokens through the Cosmo API is manual only (`PROBES=recent|all`): a dry run on 2026-11-08 made 14,465 calls and found nothing the indexer missed.
