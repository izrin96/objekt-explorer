# Design

## Context

`fitDrop` (`job/serial-grids.ts`) loads a drop and calls the pure `fitDropGrid` (`lib/drop-grid.ts`), which takes the number of minted members as the number of slots. Its result reaches production in two ways: `applyGrids` on every range write, and `settleDrop` in the populate job, which writes every member of an open drop but only once it is roster-complete. See proposal.md (Why) for the replay.

## Goals / Non-Goals

**Goals:**

- A drop that fits today keeps exactly the fit it has.
- A written partial fit is stable: the next run reads it back and finds the same grid.

**Non-Goals:**

- No new column. "Partial" is worked out on each run and never stored.

## Decisions

### A fallback, not a replacement

`fitDrop` tries `fitPartialGrid` only when `fitDropGrid` returns no grid, the drop is start-pinned, and it has fewer minted members than the roster. In the replay, trying the partial fit first gave the same counts, and the fallback cannot change a drop that fits now.

### The member count is a range, the slot size must be unique

`fitPartialGrid(region, roster)` tries each slot size from 1 to `MAX_SLOT`. It places every minted member in one slot of its own, in token order with gaps allowed, then asks whether any count from the last used slot up to the roster ends right before a foreign mint. Several counts may pass for one size (322A passes for 21 to 24 members at size 100). That is fine, since a member's range depends only on the size and its slot index. Two sizes passing is no fit.

It returns the `DropGrid` shape with one range list per minted member, and an `end` at the end of the last used slot, so `mergeGridRanges`, `planGridWrites` and `insideDrop` work unchanged. `gridOf` takes the slot indexes; the full fit passes 0 to n-1.

### The roster is the largest sibling drop

`loadDrop` already reads the sizes of the season's other A drops for `rosterComplete`. It returns their maximum as well. With no sibling there is no roster, and no partial fit.

### The first minted member must hold the first slot

A drop's start is read from its first member's stored range. If that member sat in slot 3, writing its slot would move the start there, the token before it would be unminted, and the next run would find no pinned start. Requiring slot 1 keeps the start where it was. In the replay it cost one snapshot and no known serial.

### The open-drop step writes without marking

`settleDrop` accepts a fit that is complete, or partial. Only a complete one passes the members' ids to be marked. A partial fit is recomputed on every run, so it is logged only when it writes something.

## Risks / Trade-offs

- [A wrong partial fit renumbers a whole drop] → The four gates, the single slot size, and anchors that outrank the grid. `shiftedSerials` already warns on every write that moves shown serials.
- [The replay knew more than the worker will: it used today's drop sizes as the roster, and counted the drop's own final size too] → The roster here comes from other drops only, so a drop larger than any before it gets no partial fit past that size. The dry run uses the real code.
- [Shown serials can move while a drop is minting] → They move once, to the slot; today they stay wrong.
- [A later mint can make a second size fit, and the drop falls back to discovered ranges at its next rediscovery] → Accepted, as for full fits today. The open-drop step writes nothing for a drop that does not fit, so it never undoes one.
- [A partial fit holds its members back from the member grid, as a full fit does] → The dry run lists any member run that changes to held.

## Migration Plan

1. Run `script/drop-grid.ts` dry for every season from `main` and from the branch, read-only on production with the worker's `COSMO_OBJEKT_WRITES`, and compare.
2. Share the list of moves with the owner, then deploy the worker. The next populate run writes the open drops.

Rollback: revert the worker. Ranges already written stay until a rediscovery; restore one collection with `script/renumber-serials.ts`.
