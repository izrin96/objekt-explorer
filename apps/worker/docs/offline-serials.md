# Offline serials

Part of `apps/worker/AGENTS.md`, which points here.

## The model

- Modhaus reserves token-id ranges per **batch**. A collection has many non-contiguous batches; the serial runs continuously across them, and an unminted token inside a reserved range still consumes a serial, unless it was reserved for another collection (Confirmed serials).
- From Atom02 on, batches are whole **100-token blocks** separated by one to three foreign tokens. Earlier seasons are in `preBlockSeasons` (`@repo/lib/serial`); Atom01 is scattered and outside the model.
- Discovery sees only minted tokens, so `refineBatches` fills reserved gaps from the indexer and snaps lengths to whole blocks. Rediscovery still uses the Cosmo API: the indexer lacks token ids Cosmo assigned to another collection but never minted on chain, and an indexer-only rerun merged Atom02 batches across them.
- v1 serials are ground truth: an objekt minted before `V1_CUTOFF_MS` anchors its batch exactly. A batch with no anchor (all of Summer26) is an estimate.
- Manual anchors (`collection.serial_anchors`) number their batch like v1 serials, which win on the same token, unless two Cosmo reads outvote them (Confirmed serials). `computeOfflineSerials` / `computeOfflineSerialUpdates` take anchors as a required argument; only the holdout measurements pass `[]`.
- A stored entry with `own: true` holds for its own objekt only (`serial-anchor.ts only`): nothing counts from it, and a Cosmo read of that token anchors nothing either, or the holder connecting would number the neighbours after all. It is for an objekt that is out of order in its range. `withConfirmed` splits it from the anchors, `Numbering` makes every write take it, and `ManualAnchor` refuses it by type. Its serial may repeat another objekt's.

## Confirmed serials

- `objektNo` from the authenticated Cosmo API is visible only to the holder, so it is trusted only through a connected account's own session, never read for another account's objekt.
- With `anchors` in `COSMO_OBJEKT_WRITES`, eligible `cosmo_objekt` reads pin batches like manual anchors. Cosmo's word alone never makes a read eligible: the chain must confirm the holder. An operator excludes one with `serial_eligible = false`, which later reads keep.
- `mergeAnchors` decides per batch. Its v1 serials, manual anchors and reads all anchor it when they **fit**: in token order, serial minus token id never rises, each drop is at most 15 and fits in the tokens between that the collection has not minted (two v1 serials are never tested against each other), and no token drops below serial 1. Both a manual anchor and lower reads can be right: Cream02 HaYeon 348A holds #38 on token 29519351 and reads from 29521735 up at 6 less, since 6 tokens in between take no serial. Never drop one to "fix" the other. (The other reading of that case is that only 29519351 is out of order, which an `own` entry stores: openspec `one-objekt-serial`.)
- When they do not fit, two reads that fit each other and the v1 serials outvote a manual anchor: each manual anchor that does not fit them is **set aside**, unused but still stored, and warned about on every run until `script/serial-anchor.ts` removes it or a read is excluded. One read never outvotes an anchor, and nothing outvotes a v1 serial.
- Between two anchors of different counts the drop falls first on tokens another collection minted, then on tokens nobody has minted, nearest halfway first in each (`computeOfflineSerials`), so no serial repeats. Where other collections' tokens explain the whole drop the serials between are exact (296,696 production mints on 2026-12-24); the rest of a drop is a guess until a closer read arrives. `mergeConfirmed` reads those tokens from the indexer and returns them with the anchors, and every write takes both (`Numbering`): anchors alone placed a drop one token off beside a foreign one. A token another collection mints later counts at the collection's next renumbering.
- A read used at another serial than the batch's v1 serials and manual anchors give is a **shift**, logged when the run writes that collection; a read left out is a **conflict**. A mistyped manual anchor beside a single read shows up as either; the owner settles it with `script/serial-anchor.ts` or an exclusion.
- In parts of Atom01 serials count down as token ids go up. Between two neighbouring anchors that fit a count-down exactly, `computeOfflineSerials` counts down as well; no other season has such a stretch with room for a token (2026-12-24). At the edge of a run, where one side only counts down, the serial is still the nearest anchor's guess and can repeat another. A Cosmo read there is left out as a conflict, so a manual anchor settles it, unless two reads in the same range outvote it.
- Every serial path takes the merged anchors from `loadConfirmedSerials`. A failed load fails the run with no fallback to manual anchors only, since alternating rewrites would move the same serials back and forth.
- The switch is read per process: run the serial scripts with the worker's `COSMO_OBJEKT_WRITES`, or a script drops the confirmed pins from what it rewrites. A change other than a new read (an exclusion, `anchors` toggled) reaches a collection at its next rewrite, so apply it with `refine-serial-batches.ts` under `APPLY=1`.
- `anchoredSerialIds` (`packages/api/src/services/objekt/serial-anchored.ts`) re-derives which ranges are pinned, so a change to what pins a range in `computeOfflineSerials` changes that query too. `pinnedByConfirmed` deliberately still asks for one count: in a range with reads alone at two counts the serials between them are a guess, so they keep "~".

## Anchor gaps

An anchored batch that starts at another serial than the batches before it add up to is an **anchor gap**: the measured error of those ranges. `script/anchor-gaps.ts` lists them. `closeAnchorGaps` closes a gap only when it is whole blocks and exactly one place explains it, which is why `fitRanges` takes the collection's rows and anchors. A collection closed this way has a non-blind holdout score, since its ranges used the anchors.

- A gap is closed when ranges are fitted (a rediscovery, `script/refine-serial-batches.ts`) and on every renumbering from stored ranges (`closeStoredGaps`): the populate job numbering a new mint, the first use of a confirmed serial and `script/serial-anchor.ts`. The step only closes gaps, so nothing else moves ranges, and it makes no Cosmo call. It leaves a collection alone while a grid sets its ranges (cutting a drop's first member would move the drop's start and lose the fit) or a token lies outside them. A collection with no new mint or read keeps its gap; `refine-serial-batches.ts` with its slug applies it.
- A renumbering writes the corrected ranges and their serials in one transaction: `confirmSlug` settles its read after the write, so ranges stored alone would leave the old serials until the next mint.
- Removing or excluding an anchor does not put a range back, since the ranges no longer record what they were. The `anchor gap closed` log line holds the old range, and a mint in the removed tokens causes a rediscovery.

## Grids

- An "A" drop of a block season gives each member an equal **slot**. `fitDropGrid` fits the slot size from the whole drop and refuses a fit with another A drop of the same season and artist inside it (`DropRegion.siblings`): without that, a drop reserved member by member fits a too-wide slot by skipping its neighbours (Winter26 207A fitted 514 against a real 200).
- A drop with no grid, start-pinned and short of its roster (the largest other A drop of the season and artist), can take a **partial fit** (`fitPartialGrid`): members still to mint leave empty slots, the first minted member holds the first slot (else the start would move and the next run find it unpinned), another collection has minted 16 to 101 tokens before the start (else a separator inside that member's own slot would pass for the start; discovery stops there too), at least 5 members and half the roster have minted, and one slot size works for some count up to the roster, with no member's token in another of those slots. That size must be a multiple of 10: an odd one mostly means a separator beside the drop never minted. It ranks as a drop grid and is never marked.
- A **member run** is one member's back-to-back A collections in equal slots (`fitMemberRun`). Neither grid is sticky: a rediscovery that no longer fits falls back to discovered ranges, and `shiftedSerials` warns whenever a write moves serials already set.
- Anchors outrank grids.
- `collection.grid_fitted_at` is set only for a fit that is **start-pinned** (the token before the drop is another collection's mint) and **roster-complete**; marking the rest would vouch for ranges they don't hold yet. Those gates apply to the mark and the open-drop step, never to `fitDropGrid`.
- A fitted drop or run with no known serial is only as sure as the fit (Cream02 348A fits, yet counting from #38 HaYeon's slot starts 6 tokens before the grid's). Review grids with `script/drop-grid.ts`.

## Writes and the verifier

- Every path that rewrites a collection shares `fitRanges`, `storeRanges` and `rewriteSerials` in `job/serial-batches.ts`.
- The 15-minute drift pass matches recent mints against stored ranges in memory (`driftCandidates`), since a SQL join took 98 s. Its window covers mint times because the held-transfer replay inserts objekts late with their original mint time.
- Probing edge tokens through the Cosmo API is manual only (`PROBES=recent|all`): a dry run on 2026-11-08 made 14,465 calls and found nothing the indexer missed.

## Serial check

`job/check-serials.ts` reads the shown serials once a day and after each start, and never writes. It logs an `error` for what it finds, since the serial jobs have already had their chance and a `warn` is lost with the container; a clean run logs one line, so that silence means it stopped running. What each finding points to:

- **Still at #0**: the collection's job skips it or takes it for numbered. Read what that job logs at `WORKER_LOG_LEVEL=debug`; most of its lines name the collection by id, not slug. `pre-assigned, skipping` means a new collection that belongs in `preAssignedCollections` (`lib/serial-constants.ts`).
- **A Cosmo read disagrees**: the job refused the read or it conflicts with another one, which its `confirmed serials` lines say at `debug`. Compare it with the other known serials of the collection before adding an anchor.
- **A calculated repeat**: dry-run `script/renumber-serials.ts` on the collection. If nothing moves, the count ran into a known serial and only a closer one can settle it.

`KNOWN_REPEATS` (`lib/serial-check.ts`) leaves out repeats nobody can settle yet. Delete a row once the real number is known.
